// Self-signup trial: the admin lock rule and the public-address (slug) rules.
//
// Run: npm test   (Node's built-in runner + type stripping — no extra deps)
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { isTrialLocked } from '../src/common/guards/tenant-status.ts'
import { slugProblem, RESERVED_SLUGS } from '../src/common/utils/slug.ts'

const now = new Date('2026-12-17T10:00:00.000Z')
const day = (d: string) => new Date(`${d}T00:00:00.000Z`) // DATE column shape

describe('isTrialLocked', () => {
  it('never locks a tenant without a trial (all existing restaurants)', () => {
    assert.equal(isTrialLocked({ trialEndsAt: null, paidUntil: null }, now), false)
    assert.equal(isTrialLocked(null, now), false)
  })

  it('stays open while the trial runs, up to its last instant', () => {
    assert.equal(isTrialLocked({ trialEndsAt: new Date('2026-12-20T00:00:00Z') }, now), false)
    assert.equal(isTrialLocked({ trialEndsAt: now }, now), false)
  })

  it('locks once the trial is over and nothing is paid', () => {
    assert.equal(isTrialLocked({ trialEndsAt: new Date('2026-12-17T09:59:59Z') }, now), true)
  })

  it('a payment covering today unlocks — including its last day', () => {
    const ended = { trialEndsAt: new Date('2026-12-01T00:00:00Z') }
    assert.equal(isTrialLocked({ ...ended, paidUntil: day('2027-01-17') }, now), false)
    assert.equal(isTrialLocked({ ...ended, paidUntil: day('2026-12-17') }, now), false)
  })

  it('an expired payment does not unlock', () => {
    assert.equal(
      isTrialLocked({ trialEndsAt: new Date('2026-11-01T00:00:00Z'), paidUntil: day('2026-12-16') }, now),
      true,
    )
  })
})

describe('slugProblem', () => {
  it('accepts normal addresses', () => {
    for (const s of ['pane', 'cafe-21', 'tun-lahmajo', 'abc']) assert.equal(slugProblem(s), null, s)
  })

  it('rejects bad formats (2-letter locale prefixes ru/en/hy are already too short)', () => {
    for (const s of ['ab', 'ru', 'Pane', '-pane', 'pane-', 'pa--ne', 'caf é', 'a'.repeat(41), 'кафе', 'pane_1'])
      assert.equal(slugProblem(s), 'format', s)
  })

  it('rejects addresses that shadow site pages or look official', () => {
    for (const s of ['admin', 'blog', 'register', 'qr-menu', 'uploads', 'support', 'menus'])
      assert.equal(slugProblem(s), 'reserved', s)
  })

  it('every reserved name is itself well-formed (so the list has no dead entries)', () => {
    for (const s of RESERVED_SLUGS) {
      if (s === '_nuxt' || s.length < 3) continue // shorter than any valid slug anyway
      assert.notEqual(slugProblem(s), 'format', s)
    }
  })
})
