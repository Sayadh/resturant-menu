// ─────────────────────────────────────────────────────────────────────────
// Core of the one-off "Supabase Storage → our disk" image migration.
//
// Pure orchestration with every side effect injected (DB, HTTP, disk), so the
// whole flow is unit-tested with fakes (test/image-migration.test.ts) and the
// CLI (prisma/migrate-images-to-local.ts) only wires real implementations.
//
// Properties the rest of the plan relies on:
//   • Idempotent — files already on disk (non-empty) are never re-downloaded,
//     and URL rewrites are exact old→new pairs, so re-running is always safe.
//   • Verified — a download counts only if it is HTTP 200, the size matches
//     Content-Length, and the bytes really are an image.
//   • Never rewrites a URL whose file isn't on disk — such rows keep their
//     Supabase URL (still served while the project exists) and are reported.
// ─────────────────────────────────────────────────────────────────────────

/** Every DB column that stores an uploaded-image URL. */
export const IMAGE_URL_COLUMNS: readonly { table: string; column: string }[] = [
  { table: 'restaurants', column: 'logoUrl' },
  { table: 'restaurants', column: 'coverImageUrl' },
  { table: 'sections', column: 'imageUrl' },
  { table: 'categories', column: 'iconUrl' },
  { table: 'categories', column: 'imageUrl' },
  { table: 'categories', column: 'imageHiResUrl' },
  { table: 'categories', column: 'imageOriginalUrl' },
  { table: 'categories', column: 'mobileImageUrl' },
  { table: 'categories', column: 'mobileImageHiResUrl' },
  { table: 'categories', column: 'mobileImageOriginalUrl' },
  { table: 'product_images', column: 'url' },
  { table: 'product_images', column: 'hiResUrl' },
  { table: 'product_images', column: 'originalUrl' },
]

export interface DownloadResult {
  status: number
  body?: Uint8Array
  contentLength?: number | null
}

export interface CopyDeps {
  /** legacy URL → storage key, or null if it isn't a valid tenant key. */
  keyFor(url: string): string | null
  /** Size of the local copy, or null if absent. */
  localSize(key: string): Promise<number | null>
  download(url: string): Promise<DownloadResult>
  isImage(body: Uint8Array): boolean
  write(key: string, body: Uint8Array): Promise<void>
  sleep?(ms: number): Promise<void>
  log?(msg: string): void
}

export interface CopyOptions {
  /** Only check what is present/missing; never download or write. */
  dryRun?: boolean
  concurrency?: number
  retries?: number
}

export interface CopyReport {
  total: number
  /** URLs whose file is on disk after this run (present before + copied now). */
  ready: { url: string; key: string }[]
  alreadyPresent: number
  copied: number
  /** Would be downloaded (dry run only). */
  toCopy: string[]
  /** Supabase answered 400/404 — the object no longer exists; can't be recovered. */
  missing: { url: string; status: number }[]
  /** Network/5xx/verification failures after all retries — re-run to retry. */
  failed: { url: string; error: string }[]
  /** Not a tenant key (foreign/garbled URL) — left untouched. */
  invalid: string[]
}

const RETRYABLE = (status: number): boolean => status === 408 || status === 429 || status >= 500

export async function mapLimit<T>(items: readonly T[], limit: number, fn: (item: T) => Promise<void>): Promise<void> {
  let next = 0
  const workers = Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, async () => {
    while (next < items.length) {
      const item = items[next++]
      await fn(item)
    }
  })
  await Promise.all(workers)
}

export async function copyLegacyImages(
  urls: readonly string[],
  deps: CopyDeps,
  opts: CopyOptions = {},
): Promise<CopyReport> {
  const concurrency = opts.concurrency ?? 6
  const retries = opts.retries ?? 3
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)))
  const log = deps.log ?? (() => undefined)

  const unique = [...new Set(urls)]
  const report: CopyReport = {
    total: unique.length,
    ready: [],
    alreadyPresent: 0,
    copied: 0,
    toCopy: [],
    missing: [],
    failed: [],
    invalid: [],
  }

  await mapLimit(unique, concurrency, async (url) => {
    const key = deps.keyFor(url)
    if (!key) {
      report.invalid.push(url)
      return
    }

    const size = await deps.localSize(key)
    if (size !== null && size > 0) {
      report.alreadyPresent++
      report.ready.push({ url, key })
      return
    }

    if (opts.dryRun) {
      report.toCopy.push(url)
      return
    }

    let lastError = 'unknown error'
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const res = await deps.download(url)
        if (res.status === 404 || res.status === 400) {
          report.missing.push({ url, status: res.status })
          log(`missing (${res.status}): ${key}`)
          return
        }
        if (res.status !== 200 || !res.body) {
          lastError = `HTTP ${res.status}`
          if (!RETRYABLE(res.status)) break
        } else if (res.contentLength != null && res.contentLength !== res.body.length) {
          lastError = `truncated (${res.body.length}/${res.contentLength} bytes)`
        } else if (res.body.length === 0 || !deps.isImage(res.body)) {
          lastError = 'downloaded bytes are not an image'
          break
        } else {
          await deps.write(key, res.body)
          report.copied++
          report.ready.push({ url, key })
          log(`copied: ${key} (${res.body.length} bytes)`)
          return
        }
      } catch (e) {
        lastError = (e as Error).message || String(e)
      }
      if (attempt < retries) await sleep(500 * 2 ** (attempt - 1))
    }
    report.failed.push({ url, error: lastError })
    log(`FAILED: ${url} — ${lastError}`)
  })

  return report
}

/** Exact old→new URL pairs for the DB rewrite (only files that are on disk). */
export function buildRewriteMap(
  ready: readonly { url: string; key: string }[],
  urlFor: (key: string) => string,
): Map<string, string> {
  const map = new Map<string, string>()
  for (const { url, key } of ready) {
    const next = urlFor(key)
    if (next !== url) map.set(url, next)
  }
  return map
}

/** Reverse map for a rollback: local URL → legacy URL. */
export function buildRollbackMap(
  localUrls: readonly string[],
  keyFor: (url: string) => string | null,
  legacyPrefix: string,
): Map<string, string> {
  const map = new Map<string, string>()
  for (const url of localUrls) {
    const key = keyFor(url)
    if (key) map.set(url, legacyPrefix + key)
  }
  return map
}
