// ─────────────────────────────────────────────────────────────────────────
// Images on our own server's disk, served by nginx at PUBLIC_UPLOAD_BASE.
//
//   UPLOAD_DIR/restaurants/<restaurantId>/<uuid>.webp
//   ⇄ https://menus.am/uploads/restaurants/<restaurantId>/<uuid>.webp
//
// Guarantees:
//   • Atomic writes — a file is written to a temp name, fsync'ed, then renamed,
//     so nginx never serves a half-written image and a crash leaves no torn file.
//   • Never escapes UPLOAD_DIR — every key is checked segment by segment AND the
//     resolved absolute path must stay inside the root (defence in depth).
//   • World-readable files (0644) / dirs (0755) so nginx (www-data) can read
//     what the API (root under pm2) wrote, whatever the process umask is.
//
// Self-contained (node:* imports only) so it is unit-tested directly.
// ─────────────────────────────────────────────────────────────────────────
import { randomUUID } from 'node:crypto'
import { chmod, mkdir, open, rename, stat, unlink } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'

const FILE_MODE = 0o644
const DIR_MODE = 0o755

const isErrno = (e: unknown, code: string): boolean =>
  typeof e === 'object' && e !== null && (e as { code?: unknown }).code === code

export class LocalDiskStorage {
  readonly name = 'local' as const
  readonly root: string
  readonly publicPrefix: string

  constructor(root: string, publicBase: string) {
    if (!root || !isAbsolute(root)) throw new Error(`UPLOAD_DIR must be an absolute path (got "${root}")`)
    let base: URL
    try {
      base = new URL(publicBase)
    } catch {
      throw new Error(`PUBLIC_UPLOAD_BASE must be an absolute URL (got "${publicBase}")`)
    }
    if (base.protocol !== 'https:' && base.protocol !== 'http:') {
      throw new Error('PUBLIC_UPLOAD_BASE must be http(s)')
    }
    this.root = resolve(root)
    this.publicPrefix = publicBase.endsWith('/') ? publicBase : `${publicBase}/`
  }

  /** Absolute path for a key; throws if the key could escape the root. */
  pathFor(key: string): string {
    if (!key || key.length > 512 || key.startsWith('/')) throw new Error('Unsafe storage key')
    for (const ch of key) {
      const code = ch.codePointAt(0) ?? 0
      if (code < 0x20 || code === 0x7f || ch === '\\') throw new Error('Unsafe storage key')
    }
    const segments = key.split('/')
    if (!segments.every((s) => s.length > 0 && s !== '.' && s !== '..')) {
      throw new Error('Unsafe storage key')
    }
    const full = resolve(this.root, ...segments)
    const rel = relative(this.root, full)
    if (!rel || rel.startsWith('..') || isAbsolute(rel) || !full.startsWith(this.root + sep)) {
      throw new Error('Unsafe storage key')
    }
    return full
  }

  urlFor(key: string): string {
    this.pathFor(key) // same validation as writes: never mint a URL for a bad key
    return this.publicPrefix + key.split('/').map(encodeURIComponent).join('/')
  }

  /** Size in bytes if the object exists as a regular file, else null. */
  async sizeOf(key: string): Promise<number | null> {
    try {
      const st = await stat(this.pathFor(key))
      return st.isFile() ? st.size : null
    } catch (e) {
      if (isErrno(e, 'ENOENT') || isErrno(e, 'ENOTDIR')) return null
      throw e
    }
  }

  async put(key: string, data: Uint8Array, _contentType?: string): Promise<void> {
    const dest = this.pathFor(key)
    const dir = dirname(dest)
    await this.ensureDir(dir)

    const tmp = join(dir, `.${basename(dest)}.${randomUUID()}.tmp`)
    const fh = await open(tmp, 'wx', FILE_MODE)
    try {
      await fh.writeFile(data)
      await fh.sync()
    } catch (e) {
      await fh.close().catch(() => undefined)
      await unlink(tmp).catch(() => undefined)
      throw e
    }
    await fh.close()
    try {
      await chmod(tmp, FILE_MODE) // beat a restrictive umask
      await rename(tmp, dest)
    } catch (e) {
      await unlink(tmp).catch(() => undefined)
      throw e
    }
  }

  async remove(key: string): Promise<'deleted' | 'absent'> {
    try {
      await unlink(this.pathFor(key))
      return 'deleted'
    } catch (e) {
      if (isErrno(e, 'ENOENT') || isErrno(e, 'ENOTDIR')) return 'absent'
      throw e
    }
  }

  /** Create the root if needed and prove we can write into it. */
  async checkWritable(): Promise<void> {
    await this.ensureDir(this.root)
    const probe = join(this.root, `.write-probe-${randomUUID()}`)
    const fh = await open(probe, 'wx', FILE_MODE)
    await fh.close()
    await unlink(probe)
  }

  /** mkdir -p, then force 0755 on every directory from `dir` up to the root. */
  private async ensureDir(dir: string): Promise<void> {
    await mkdir(dir, { recursive: true, mode: DIR_MODE })
    let d = dir
    while (d === this.root || d.startsWith(this.root + sep)) {
      await chmod(d, DIR_MODE).catch(() => undefined)
      if (d === this.root) break
      d = dirname(d)
    }
  }
}
