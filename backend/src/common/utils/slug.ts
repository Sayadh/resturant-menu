// ─────────────────────────────────────────────────────────────────────────
// Restaurant slugs — the public address menus.am/<slug>.
//
// A slug shares the URL space with the site's own pages (the landing, blog,
// admin, SEO pages and their /ru /en aliases, static files). Self-signup
// makes this user-chosen, so names that would shadow or impersonate a site
// route are refused. Pure and dependency-free (unit-tested).
// ─────────────────────────────────────────────────────────────────────────

export const SLUG_MIN = 3
export const SLUG_MAX = 40

/** Lowercase letters, digits and single dashes; no dash at either end. */
const SLUG_RE = /^[a-z0-9](?:[a-z0-9]|-(?!-))*[a-z0-9]$/

export const RESERVED_SLUGS: ReadonlySet<string> = new Set([
  // site pages (pages/*.vue) and locale prefixes
  'admin', 'demo', 'blog', 'register', 'login', 'signup', 'logout',
  'qr-menu', 'qr-menu-armenia', 'online-menu', 'restaurant-menu', 'smart-menu',
  'hy', 'ru', 'en',
  // infrastructure / static
  'api', 'uploads', 'images', 'brand', 'static', 'assets', '_nuxt', 'health',
  'sitemap', 'sitemap-xml', 'robots', 'robots-txt', 'llms', 'llms-txt', 'favicon',
  // names that would look official
  'menus', 'menu', 'www', 'app', 'support', 'help', 'about', 'pricing', 'contact',
  'terms', 'privacy', 'super-admin', 'superadmin', 'dashboard', 'settings', 'account',
  'billing', 'payment', 'payments', 'checkout', 'official', 'test', 'null', 'undefined',
])

export type SlugProblem = 'format' | 'reserved'

/** Why a slug can't be used, or null when it can (uniqueness is the DB's job). */
export function slugProblem(slug: string): SlugProblem | null {
  if (slug.length < SLUG_MIN || slug.length > SLUG_MAX || !SLUG_RE.test(slug)) return 'format'
  if (RESERVED_SLUGS.has(slug)) return 'reserved'
  return null
}
