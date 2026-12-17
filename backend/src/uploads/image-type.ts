// ─────────────────────────────────────────────────────────────────────────
// Image type detection from the file's own bytes ("magic numbers").
//
// The multipart Content-Type is chosen by the client and proves nothing. Now
// that uploads are served from OUR domain, the stored bytes must really be an
// image: a file that is secretly HTML/SVG served from menus.am would be a
// stored-XSS vector. So the type (and the file extension nginx serves it by)
// comes from the bytes, never from the client.
//
// Pure + dependency-free so it is unit-tested directly (test/image-type.test.ts).
// ─────────────────────────────────────────────────────────────────────────

export type ImageMime = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif'
export type ImageExt = 'jpg' | 'png' | 'webp' | 'gif'
export interface ImageType {
  mime: ImageMime
  ext: ImageExt
}

const startsWith = (buf: Uint8Array, sig: readonly number[], offset = 0): boolean => {
  if (buf.length < offset + sig.length) return false
  for (let i = 0; i < sig.length; i++) if (buf[offset + i] !== sig[i]) return false
  return true
}

const ascii = (s: string): number[] => [...s].map((c) => c.charCodeAt(0))

/** Detect JPEG / PNG / WebP / GIF from the leading bytes; null for anything else. */
export function sniffImageType(buf: Uint8Array | null | undefined): ImageType | null {
  if (!buf || buf.length < 12) return null

  // JPEG: FF D8 FF
  if (startsWith(buf, [0xff, 0xd8, 0xff])) return { mime: 'image/jpeg', ext: 'jpg' }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (startsWith(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { mime: 'image/png', ext: 'png' }
  }

  // WebP: "RIFF" <4-byte size> "WEBP"
  if (startsWith(buf, ascii('RIFF')) && startsWith(buf, ascii('WEBP'), 8)) {
    return { mime: 'image/webp', ext: 'webp' }
  }

  // GIF: "GIF87a" | "GIF89a"
  if (startsWith(buf, ascii('GIF87a')) || startsWith(buf, ascii('GIF89a'))) {
    return { mime: 'image/gif', ext: 'gif' }
  }

  return null
}
