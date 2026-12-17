import type { StorageDriver } from './storage-driver'
import { supabasePublicPrefix } from '../storage-key'

/**
 * Legacy driver: Supabase Storage via its REST API using plain fetch.
 *
 * Kept so the switch to local disk is a config flip (STORAGE_DRIVER) that can
 * be rolled back instantly. We deliberately avoid @supabase/supabase-js: its
 * createClient() spins up a Realtime (WebSocket) client that throws on
 * Node < 22. The service (secret) key lives only server-side.
 */
export class SupabaseStorage implements StorageDriver {
  readonly name = 'supabase' as const
  readonly publicPrefix: string
  private readonly url: string
  private readonly key: string
  private readonly bucket: string

  constructor(url: string, key: string, bucket: string) {
    this.url = url.replace(/\/$/, '')
    this.key = key
    this.bucket = bucket
    const prefix = supabasePublicPrefix(this.url, bucket)
    if (!this.url || !this.key || !prefix) throw new Error('Supabase storage is not configured')
    this.publicPrefix = prefix
  }

  private headers(): Record<string, string> {
    return { Authorization: `Bearer ${this.key}`, apikey: this.key }
  }

  async put(key: string, data: Uint8Array, contentType: string): Promise<void> {
    const res = await fetch(`${this.url}/storage/v1/object/${this.bucket}/${key}`, {
      method: 'POST',
      headers: {
        ...this.headers(),
        'Content-Type': contentType,
        'cache-control': 'public, max-age=31536000, immutable',
        'x-upsert': 'false',
      },
      body: data as unknown as BodyInit,
    })
    if (!res.ok) {
      const detail = await res.text().catch(() => '')
      throw new Error(`Supabase upload failed (${res.status}): ${detail}`)
    }
  }

  async remove(key: string): Promise<'deleted' | 'absent'> {
    const res = await fetch(`${this.url}/storage/v1/object/${this.bucket}/${key}`, {
      method: 'DELETE',
      headers: this.headers(),
    })
    if (res.ok) return 'deleted'
    // Already gone (Supabase returns 400/404 "not_found") — treat as success.
    if (res.status === 404 || res.status === 400) return 'absent'
    const detail = await res.text().catch(() => '')
    throw new Error(`Supabase delete failed (${res.status}): ${detail}`)
  }

  urlFor(key: string): string {
    return `${this.publicPrefix}${key}`
  }
}
