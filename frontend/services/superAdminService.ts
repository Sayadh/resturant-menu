import { useApiClient } from './http'
import type { PlanKey } from '~/models/types'

// Platform-level (SUPER_ADMIN) API. Not tenant-scoped.
export interface AdminRestaurantRow {
  id: string
  slug: string
  name: string
  themeKey: string | null
  planKey: PlanKey
  isActive: boolean
  address: string | null
  phone: string | null
  ownerEmail: string | null
  sections: number
  categories: number
  products: number
  /** The payment whose period runs longest, or null when none was recorded. */
  payment: RestaurantPayment | null
  /** Self-signup free trial end (ISO instant); null = not a trial tenant. */
  trialEndsAt: string | null
  createdAt: string
}

/** A subscription payment. Days are 'YYYY-MM-DD' (calendar days). */
export interface RestaurantPayment {
  id: string
  paidAt: string
  months: 1 | 3 | 6 | 12
  paidUntil: string
  createdAt: string
}

export interface CreateRestaurantInput {
  slug: string
  name: string
  themeKey?: string
  defaultLang?: string
  ownerEmail?: string
  ownerPassword?: string
}

export interface CreateRestaurantResult {
  restaurant: { id: string; slug: string; name: string }
  owner: { email: string; password: string }
}

export interface UpdateRestaurantInput {
  name?: string
  themeKey?: string
  defaultLang?: string
  isActive?: boolean
  planKey?: PlanKey
  /** Trial end day 'YYYY-MM-DD' (runs through that day); null = no trial. */
  trialEndsAt?: string | null
  address?: string
  phone?: string
  ownerEmail?: string
  ownerPassword?: string
}

export const superAdminService = {
  // GET /api/v1/super-admin/restaurants
  list(): Promise<AdminRestaurantRow[]> {
    return useApiClient().get<AdminRestaurantRow[]>('/super-admin/restaurants')
  },

  // POST /api/v1/super-admin/restaurants
  create(input: CreateRestaurantInput): Promise<CreateRestaurantResult> {
    return useApiClient().post<CreateRestaurantResult>('/super-admin/restaurants', input)
  },

  // PATCH /api/v1/super-admin/restaurants/:id
  update(id: string, input: UpdateRestaurantInput): Promise<{ ok: boolean }> {
    return useApiClient().patch<{ ok: boolean }>(`/super-admin/restaurants/${id}`, input)
  },

  // DELETE /api/v1/super-admin/restaurants/:id
  remove(id: string): Promise<{ ok: boolean }> {
    return useApiClient().del<{ ok: boolean }>(`/super-admin/restaurants/${id}`)
  },

  // GET /api/v1/super-admin/restaurants/:id/payments — newest first
  listPayments(id: string): Promise<RestaurantPayment[]> {
    return useApiClient().get<RestaurantPayment[]>(`/super-admin/restaurants/${id}/payments`)
  },

  // POST /api/v1/super-admin/restaurants/:id/payments
  addPayment(id: string, input: { paidAt: string; months: 1 | 3 | 6 | 12 }): Promise<RestaurantPayment> {
    return useApiClient().post<RestaurantPayment>(`/super-admin/restaurants/${id}/payments`, input)
  },

  // DELETE /api/v1/super-admin/restaurants/:id/payments/:paymentId
  removePayment(id: string, paymentId: string): Promise<{ ok: boolean }> {
    return useApiClient().del<{ ok: boolean }>(`/super-admin/restaurants/${id}/payments/${paymentId}`)
  },
}
