import { useApiClient } from './http'

/** Self-signup (free trial). Tokens are stored by the auth store's `register`. */
export interface SignupInput {
  restaurantName: string
  slug: string
  email: string
  phone: string
  password: string
  lang?: 'hy' | 'ru' | 'en'
  website?: string // honeypot — must stay empty
}

export type SlugCheck = { available: true } | { available: false; reason: 'format' | 'reserved' | 'taken' }

export const signupService = {
  // GET /api/v1/admin/auth/slug-available?slug=
  slugAvailable(slug: string): Promise<SlugCheck> {
    return useApiClient().get<SlugCheck>('/admin/auth/slug-available', { slug })
  },
}
