// ─────────────────────────────────────────────────────────────────────────
// Universal QR-Menu platform — backend-ready domain model.
//
// These interfaces describe the data exactly as a real API would return it.
// Today they are served by the mock service layer (services/*), tomorrow by a
// REST/GraphQL backend — the shape stays identical so nothing downstream needs
// to change. The admin panel and every public theme consume THIS model.
// ─────────────────────────────────────────────────────────────────────────

/** Supported interface / content languages. */
export type LangCode = 'hy' | 'en' | 'ru'

/** A translatable string. Always carries all supported languages. */
export interface Translation {
  hy: string
  en: string
  ru: string
}

/** Product highlight badges. */
// The badge catalogue (keys, icons, labels) lives in `~/data/badges` — one
// source of truth shared by the admin picker, the themes and the backend seed.
import type { BadgeKey } from '~/data/badges'

export type Badge = BadgeKey

/** Available public theme identifiers. */
export type ThemeId = 'aria' | 'atelier' | 'maison' | 'heritage' | 'noir' | 'opaline'

// ── Menu ────────────────────────────────────────────────────────────────
/** A dynamic, per-restaurant top-level section (Food, Drinks, …). */
export interface Section {
  id: string
  restaurantId: string
  name: Translation
  icon: string
  /** Uploaded section image (optional). */
  image: string
  sortOrder: number
  active: boolean
}

export interface Category {
  id: string
  restaurantId: string
  sectionId: string
  name: Translation
  description: Translation
  icon: string
  /** Small category icon image (uploaded). */
  iconImage: string
  /** Desktop banner image. */
  image: string
  /** High-resolution (1200×900) version of the card image. */
  imageHiRes: string
  /** The upload itself, kept so the crop can be redone. */
  imageOriginal: string
  /** Crop-editor state, so reopening a photo restores its framing. */
  imageCrop?: { offsetX: number; offsetY: number; zoom: number }
  /** Mobile banner image, 800×600 (falls back to `image`). */
  mobileImage: string
  /** Mobile banner 1200×900 — retina phones. */
  mobileImageHiRes: string
  /** Mobile banner upload itself, kept so the crop can be redone. */
  mobileImageOriginal: string
  /** Crop-editor state of the mobile banner. */
  mobileImageCrop?: { offsetX: number; offsetY: number; zoom: number }
  /** Banner title colour over the image: 'light' (white) or 'dark'. */
  bannerTextColor: 'light' | 'dark'
  /** Focal-point X (0–100, default 50). Controls object-position. */
  imageFocalX: number
  /** Focal-point Y (0–100, default 50). Controls object-position. */
  imageFocalY: number
  sortOrder: number
  active: boolean
}

export interface Product {
  id: string
  restaurantId: string
  categoryId: string
  /** Resolved from the product's category (read-only convenience). */
  sectionId: string
  name: Translation
  description: Translation
  /** Price in minor-less AMD (whole drams). */
  price: number
  image: string
  /** High-resolution (1200×900) version of the product image. */
  imageHiRes: string
  /** The upload itself, kept so the crop can be redone. */
  imageOriginal: string
  /** Crop-editor state, so reopening a photo restores its framing. */
  imageCrop?: { offsetX: number; offsetY: number; zoom: number }
  /** Show a picture for this dish on the public menu. Off = no image at all. */
  showImage: boolean
  /** Focal-point X (0–100, default 50). Controls object-position. */
  imageFocalX: number
  /** Focal-point Y (0–100, default 50). Controls object-position. */
  imageFocalY: number
  badges: Badge[]
  active: boolean
  available: boolean
  sortOrder: number
}

// ── Order (client-side, no payment) ───────────────────────────────────────
export interface OrderItem {
  productId: string
  qty: number
}

// ── Theme ──────────────────────────────────────────────────────────────
export interface Theme {
  id: ThemeId
  name: string
  description: string
  bestFor: string
  /** Screenshot/preview asset (placeholder until real screenshots exist). */
  screenshot: string
  accent: string
  /** Whether the theme is implemented and selectable. */
  available: boolean
}

/** Controlled, theme-safe customization applied on top of any theme. */
export interface ThemeSettings {
  themeId: ThemeId
  primaryColor: string
  secondaryColor: string
  backgroundColor: string
  accentColor: string
  fontStyle: 'classic' | 'modern' | 'editorial'
  logo: string
  coverImage: string
  cardRadius: number
  showRating: boolean
  showOrderBasket: boolean
  showFavorites: boolean
  showProductDescriptions: boolean
}

// ── Restaurant ──────────────────────────────────────────────────────────
export interface RestaurantSettings {
  active: boolean
  subdomain: string
  customDomain: string
  seoTitle: Translation
  seoDescription: Translation
  currency: string
  /** Optional service/tax percentage (0 = none). */
  servicePercent: number
}

export interface Restaurant {
  id: string
  name: string
  slug: string
  /** The public theme this restaurant renders with. */
  themeId: ThemeId
  logo: string
  coverImage: string
  tagline: Translation
  /** Simple free-text address (v1; no maps/coordinates). */
  address: string
  workingHours: string
  rating: number
  /** Guest Wi-Fi, shown on the public menu (all plans). Empty = hidden. */
  wifiName: string
  wifiPassword: string
  /** Public language switcher: letters (AM/EN/RU) or country flags. */
  languageDisplay?: 'text' | 'flag'
  defaultLanguage: LangCode
  activeLanguages: LangCode[]
  /** Subscription tier (set by super-admin). Gates paid features like AI. */
  planKey?: PlanKey
  /** Current paid period (days 'YYYY-MM-DD'), recorded by the super-admin. */
  subscription?: { paidAt: string; months: number; paidUntil: string } | null
  /** Self-signup free trial end (ISO instant); null = not a trial tenant. */
  trialEndsAt?: string | null
  /** Plan limits (null = unlimited). Mirrored from the backend plan. */
  maxProducts?: number | null
  maxCategories?: number | null
  /** Ordering/cart enabled (paid plans only). Public feature flag. */
  ordering?: boolean
  /** Cart display settings (paid plans). */
  showCartTotal?: boolean
  serviceChargeEnabled?: boolean
  serviceChargeMode?: 'percent' | 'text'
  serviceChargePercent?: number
}

export type PlanKey = 'free' | 'pro' | 'business'

// ── Service result envelope (mirrors a typical API response) ──────────────
export interface ApiList<T> {
  data: T[]
  total: number
}
