// ─────────────────────────────────────────────────────────────────────────
// Rewriting legacy Supabase image URLs in admin write payloads.
//
// Why: services decide "was this image replaced?" by comparing the incoming
// URL string with the stored one (e.g. `prev !== next` → delete prev). After
// the migration the DB holds https://menus.am/uploads/…, but an admin tab that
// was opened BEFORE the migration still holds https://…supabase.co/…/menu-images/…
// for the very same file. Without this rewrite, saving that form would look
// like a replacement and DELETE the (identical) local file.
//
// The rewrite is applied to JSON bodies of write requests, and only for files
// that already exist locally — a legacy URL whose file was not migrated yet
// stays as is (it still works on Supabase).
//
// Pure + dependency-free; unit-tested in test/legacy-urls.test.ts.
// ─────────────────────────────────────────────────────────────────────────

const MAX_DEPTH = 32

/** Collect every string in `value` (objects/arrays, bounded depth) starting with `prefix`. */
export function collectPrefixedStrings(value: unknown, prefix: string): Set<string> {
  const out = new Set<string>()
  if (!prefix) return out
  const walk = (v: unknown, depth: number): void => {
    if (depth > MAX_DEPTH || v === null || v === undefined) return
    if (typeof v === 'string') {
      if (v.startsWith(prefix)) out.add(v)
      return
    }
    if (Array.isArray(v)) {
      for (const item of v) walk(item, depth + 1)
      return
    }
    if (typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) {
      for (const item of Object.values(v as Record<string, unknown>)) walk(item, depth + 1)
    }
  }
  walk(value, 0)
  return out
}

/**
 * Return a copy of `value` with every string that is a key of `map` replaced by
 * its mapped value. Plain objects and arrays only; anything else is kept as is.
 */
export function replaceStrings<T>(value: T, map: ReadonlyMap<string, string>): { value: T; count: number } {
  let count = 0
  if (map.size === 0) return { value, count }
  const walk = (v: unknown, depth: number): unknown => {
    if (depth > MAX_DEPTH || v === null || v === undefined) return v
    if (typeof v === 'string') {
      const next = map.get(v)
      if (next !== undefined) {
        count++
        return next
      }
      return v
    }
    if (Array.isArray(v)) return v.map((item) => walk(item, depth + 1))
    if (typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) {
      const out: Record<string, unknown> = {}
      for (const [k, item] of Object.entries(v as Record<string, unknown>)) out[k] = walk(item, depth + 1)
      return out
    }
    return v
  }
  const result = walk(value, 0) as T
  return { value: result, count }
}
