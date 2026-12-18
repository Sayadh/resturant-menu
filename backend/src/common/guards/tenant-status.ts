// ─────────────────────────────────────────────────────────────────────────
// Tenant usability rule (MED-5).
//
// Suspending a restaurant (isActive = false) or soft-deleting it only hid the
// PUBLIC menu — its owner kept full admin API access, so a suspended or
// non-paying tenant could carry on editing products, uploading images and
// spending AI quota.
//
// Pure + dependency-free so the rule is unit-testable and applied in exactly
// one place (RestaurantScopeGuard).
// ─────────────────────────────────────────────────────────────────────────

export interface TenantStatus {
  isActive: boolean
  deletedAt: Date | null
  /** Self-signup trial end (null = not a trial tenant). */
  trialEndsAt?: Date | null
  /** Last day covered by the latest recorded payment (DATE column). */
  paidUntil?: Date | null
}

export type TenantBlockReason = 'missing' | 'deleted' | 'suspended'

/**
 * @param status the tenant row's status, or null/undefined when it no longer
 *               exists (a JWT can outlive the restaurant it points at)
 * @returns why the tenant may not be used, or null when it is usable
 */
export function tenantBlockReason(
  status: TenantStatus | null | undefined,
): TenantBlockReason | null {
  if (!status) return 'missing'
  if (status.deletedAt) return 'deleted'
  if (!status.isActive) return 'suspended'
  return null
}

/** Client-facing text. Deliberately identical for deleted/missing so a
 *  suspended tenant can be told something useful without revealing whether
 *  another restaurant exists. */
export function tenantBlockMessage(reason: TenantBlockReason): string {
  return reason === 'suspended'
    ? 'This restaurant is suspended. Please contact support.'
    : 'This restaurant is no longer available.'
}

// ─────────────────────────────────────────────────────────────────────────
// Free-trial lock. A self-registered restaurant gets the full Professional
// plan until trialEndsAt. After that its PUBLIC MENU keeps working (guests
// are never punished), but the owner's admin turns read-only until a recorded
// payment covers today. Tenants with no trial (NULL) are never locked.
// ─────────────────────────────────────────────────────────────────────────

/** 'YYYY-MM-DD' of an instant in UTC — DATE columns are stored as UTC days. */
const utcDay = (d: Date) => d.toISOString().slice(0, 10)

export function isTrialLocked(
  status: Pick<TenantStatus, 'trialEndsAt' | 'paidUntil'> | null | undefined,
  now: Date = new Date(),
): boolean {
  const ends = status?.trialEndsAt
  if (!ends) return false
  if (now.getTime() <= ends.getTime()) return false
  // A payment whose period still includes today unlocks the admin.
  const paid = status?.paidUntil
  if (paid && utcDay(paid) >= utcDay(now)) return false
  return true
}

/** Length of the self-signup free trial (full Professional). */
export const TRIAL_DAYS = 30

/** Machine-readable error the admin turns into its "trial ended" screen. */
export const TRIAL_EXPIRED = 'TRIAL_EXPIRED'
