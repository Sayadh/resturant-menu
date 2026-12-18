-- Self-signup free trial. A restaurant that registers itself gets the full
-- Professional plan until "trialEndsAt". Afterwards its PUBLIC MENU keeps
-- working, but the owner's admin becomes read-only until a recorded payment
-- covers today (enforced in RestaurantScopeGuard via isTrialLocked()).
--
-- NULL = not a trial restaurant (every existing tenant) — nothing changes for
-- them. Additive and idempotent.

ALTER TABLE "restaurants" ADD COLUMN IF NOT EXISTS "trialEndsAt" TIMESTAMP(3);
