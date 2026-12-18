// ─────────────────────────────────────────────────────────────────────────
// Restaurant name → public address (menus.am/<slug>) suggestion.
// Armenian and Russian names are transliterated so "Սուրճ Ժամ" becomes
// "surch-zham". The backend re-validates (format + reserved names).
// ─────────────────────────────────────────────────────────────────────────

const HY: Record<string, string> = {
  ա: 'a', բ: 'b', գ: 'g', դ: 'd', ե: 'e', զ: 'z', է: 'e', ը: 'y', թ: 't', ժ: 'zh', ի: 'i', լ: 'l', խ: 'kh',
  ծ: 'ts', կ: 'k', հ: 'h', ձ: 'dz', ղ: 'gh', ճ: 'ch', մ: 'm', յ: 'y', ն: 'n', շ: 'sh', ո: 'o', չ: 'ch',
  պ: 'p', ջ: 'j', ռ: 'r', ս: 's', վ: 'v', տ: 't', ր: 'r', ց: 'ts', ւ: 'v', փ: 'p', ք: 'q', օ: 'o', ֆ: 'f',
  և: 'ev',
}
const RU: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l',
  м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh',
  щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
}

export const SLUG_MAX = 40

export function slugify(name: string): string {
  const lower = name.toLowerCase().replace(/ու/g, 'u') // Armenian "ու" is one sound
  let out = ''
  for (const ch of lower) out += HY[ch] ?? RU[ch] ?? ch
  return out
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '') // é → e
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, SLUG_MAX)
    .replace(/-+$/g, '')
}

/** Same rule as the backend (format only; reserved names come back from the API). */
export const isSlugFormatOk = (s: string) => /^[a-z0-9](?:[a-z0-9]|-(?!-))*[a-z0-9]$/.test(s) && s.length >= 3 && s.length <= SLUG_MAX
