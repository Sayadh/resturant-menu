/**
 * Where uploaded images physically live. Keys are always
 * `restaurants/<restaurantId>/<uuid>.<ext>` (see UploadsService) and map 1:1
 * onto a public URL via `urlFor`, so switching drivers never changes keys.
 */
export interface StorageDriver {
  readonly name: 'local' | 'supabase'
  /** Public URL prefix that `urlFor` produces (always ends with "/"). */
  readonly publicPrefix: string
  put(key: string, data: Uint8Array, contentType: string): Promise<void>
  /** 'absent' when there was nothing to delete — callers treat it as success. */
  remove(key: string): Promise<'deleted' | 'absent'>
  urlFor(key: string): string
}
