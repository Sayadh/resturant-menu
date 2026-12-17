import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleInit,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { randomUUID } from 'node:crypto'
import { isSafeKey, keyFromPrefixedUrl, resolveOwnedKeyFromPrefixes, supabasePublicPrefix, TENANT_PREFIX } from './storage-key'
import { sniffImageType } from './image-type'
import { collectPrefixedStrings, replaceStrings } from './legacy-urls'
import type { StorageDriver } from './storage/storage-driver'
import { LocalDiskStorage } from './storage/local-disk.storage'
import { SupabaseStorage } from './storage/supabase.storage'

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024 // 5 MB

const isErrno = (e: unknown, code: string): boolean =>
  typeof e === 'object' && e !== null && (e as { code?: unknown }).code === code

/**
 * Image uploads for every tenant.
 *
 * Storage backend is chosen by STORAGE_DRIVER:
 *   • local    — files on our own server (UPLOAD_DIR), served by nginx at
 *                PUBLIC_UPLOAD_BASE. The target setup.
 *   • supabase — legacy Supabase Storage bucket. Kept so the switch is a config
 *                flip that can be rolled back instantly.
 *
 * Keys are identical in both (`restaurants/<restaurantId>/<uuid>.<ext>`), which
 * is what makes the migration a pure prefix swap. Every delete goes through
 * resolveOwnedKeyFromPrefixes (tenant ownership, traversal, prefix confusion).
 */
@Injectable()
export class UploadsService implements OnModuleInit {
  private readonly logger = new Logger(UploadsService.name)
  private readonly driver: StorageDriver | null
  private readonly configError: string | null
  /** Legacy Supabase public prefix — still recognised for ownership + rewrites while old URLs exist. */
  private readonly legacyPrefix: string | null

  constructor(config: ConfigService) {
    const driverName = config.get<string>('storage.driver') || 'supabase'
    const supaUrl = (config.get<string>('supabase.url') || '').replace(/\/$/, '')
    const supaKey = config.get<string>('supabase.secretKey') || ''
    const bucket = config.get<string>('supabase.bucket') || 'menu-images'

    let driver: StorageDriver | null = null
    let error: string | null = null
    try {
      driver =
        driverName === 'local'
          ? new LocalDiskStorage(
              config.get<string>('storage.uploadDir') || '',
              config.get<string>('storage.publicBase') || '',
            )
          : new SupabaseStorage(supaUrl, supaKey, bucket)
    } catch (e) {
      error = (e as Error).message
    }
    this.driver = driver
    this.configError = error
    this.legacyPrefix = driverName === 'local' ? supabasePublicPrefix(supaUrl, bucket) : null
  }

  async onModuleInit(): Promise<void> {
    if (!this.driver) {
      // Don't take the whole API (and every guest menu) down for this — only
      // uploads fail, with a clear message.
      this.logger.error(`Image storage is NOT configured: ${this.configError}`)
      return
    }
    if (this.driver instanceof LocalDiskStorage) {
      try {
        await this.driver.checkWritable()
        this.logger.log(`Image storage: local disk ${this.driver.root} → ${this.driver.publicPrefix}`)
      } catch (e) {
        this.logger.error(`UPLOAD_DIR ${this.driver.root} is not writable: ${(e as Error).message}`)
      }
    } else {
      this.logger.log(`Image storage: ${this.driver.name} → ${this.driver.publicPrefix}`)
    }
  }

  /** Public URL prefixes whose keys belong to us (current driver first). */
  private ownedPrefixes(): string[] {
    return [this.driver?.publicPrefix, this.legacyPrefix].filter((p): p is string => Boolean(p))
  }

  private requireDriver(): StorageDriver {
    if (!this.driver) throw new InternalServerErrorException('Image storage is not configured')
    return this.driver
  }

  async uploadImage(
    restaurantId: string | null | undefined,
    file: Express.Multer.File | undefined,
  ): Promise<{ url: string; storageKey: string }> {
    const driver = this.requireDriver()
    if (!restaurantId) throw new BadRequestException('No restaurant context')
    if (!file || !file.buffer?.length) throw new BadRequestException('No file provided')
    if (file.size > MAX_UPLOAD_BYTES || file.buffer.length > MAX_UPLOAD_BYTES) {
      throw new BadRequestException('Image too large (max 5MB)')
    }

    // The bytes decide the type — never the client's Content-Type.
    const type = sniffImageType(file.buffer)
    if (!type) throw new BadRequestException('Unsupported image type (use JPG, PNG, WebP or GIF)')

    const storageKey = `${TENANT_PREFIX}/${restaurantId}/${randomUUID()}.${type.ext}`
    try {
      await driver.put(storageKey, file.buffer, type.mime)
    } catch (e) {
      if (isErrno(e, 'ENOSPC')) {
        this.logger.error('Upload failed: disk is full (ENOSPC)')
        throw new InternalServerErrorException('Image storage is full')
      }
      this.logger.error(`Upload failed for ${storageKey}: ${(e as Error).message}`)
      throw new InternalServerErrorException('Upload failed')
    }

    return { url: driver.urlFor(storageKey), storageKey }
  }

  /**
   * Low-level delete. PRIVATE on purpose: every caller must go through
   * `removeOwnByUrl` / `removeManyOwnByUrl`, which enforce tenant ownership.
   * Bypassing this would re-open the cross-tenant deletion hole.
   */
  private async remove(storageKey: string): Promise<void> {
    if (!this.driver) {
      this.logger.warn(`Storage delete skipped (storage not configured): key=${storageKey}`)
      return
    }
    try {
      const r = await this.driver.remove(storageKey)
      this.logger.log(r === 'deleted' ? `Storage delete OK: ${storageKey}` : `Storage object already absent: ${storageKey}`)
    } catch (e) {
      this.logger.error(`Storage delete error for ${storageKey}: ${(e as Error).message}`)
    }
  }

  /**
   * Delete by public URL, but ONLY when the object provably belongs to
   * `restaurantId` (key is exactly `restaurants/<restaurantId>/...`).
   *
   * Accepts both our current public prefix and (while migrating) the legacy
   * Supabase prefix; either way the object is removed from the CURRENT driver,
   * because after migration both URLs name the same local file.
   *
   * `restaurantId` MUST come from the authenticated request context
   * (JWT → RestaurantScopeGuard → req.restaurantId) — never from a DTO,
   * query param or anything else the client controls.
   *
   * Returns whether a delete was actually attempted, so explicit user-facing
   * endpoints can surface an authorization failure while best-effort cleanup
   * paths can simply carry on (a missing/foreign old file must never break a
   * DB update that already succeeded).
   */
  async removeOwnByUrl(
    restaurantId: string | null | undefined,
    url: string | null | undefined,
  ): Promise<boolean> {
    const result = resolveOwnedKeyFromPrefixes(this.ownedPrefixes(), restaurantId, url)
    if (!result.ok) {
      // Deliberately terse: never echo another tenant's key/URL back to a caller.
      this.logger.warn(`Storage delete rejected (${result.reason}) rid=${restaurantId ?? 'none'}`)
      return false
    }
    await this.remove(result.key)
    return true
  }

  /** Best-effort, tenant-scoped bulk cleanup (e.g. replaced product images). */
  async removeManyOwnByUrl(
    restaurantId: string | null | undefined,
    urls: (string | null | undefined)[],
  ): Promise<void> {
    await Promise.all(urls.map((u) => this.removeOwnByUrl(restaurantId, u)))
  }

  /**
   * Explicit, user-initiated delete (admin "remove image" button). Unlike the
   * best-effort cleanup paths this reports an authorization failure instead of
   * silently succeeding — with a generic message that leaks nothing about the
   * owning tenant.
   */
  async removeOwnByUrlOrFail(restaurantId: string | null | undefined, url: string | null | undefined): Promise<void> {
    const deleted = await this.removeOwnByUrl(restaurantId, url)
    if (!deleted) throw new ForbiddenException('This image cannot be deleted')
  }

  /**
   * Rewrite legacy Supabase URLs in a request body to their local URL — only
   * for files that already exist on disk. See legacy-urls.ts for why.
   * No-op unless the local driver is active and a legacy prefix is configured.
   */
  async rewriteLegacyUrls<T>(body: T): Promise<{ value: T; count: number }> {
    const driver = this.driver
    if (!(driver instanceof LocalDiskStorage) || !this.legacyPrefix) return { value: body, count: 0 }

    const found = collectPrefixedStrings(body, this.legacyPrefix)
    if (found.size === 0) return { value: body, count: 0 }

    const map = new Map<string, string>()
    for (const url of found) {
      const key = keyFromPrefixedUrl([this.legacyPrefix], url)
      if (!key || !isSafeKey(key)) continue
      try {
        if ((await driver.sizeOf(key)) !== null) map.set(url, driver.urlFor(key))
      } catch {
        /* unreadable → leave the legacy URL untouched */
      }
    }
    return replaceStrings(body, map)
  }
}
