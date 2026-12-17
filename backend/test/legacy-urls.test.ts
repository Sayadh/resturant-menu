// Legacy Supabase URLs in admin payloads are mapped to local ones, so a form
// opened before the migration can't make the backend delete an identical file.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { collectPrefixedStrings, replaceStrings } from '../src/uploads/legacy-urls.ts'

const OLD = 'https://proj.supabase.co/storage/v1/object/public/menu-images/'
const NEW = 'https://menus.am/uploads/'
const k = (n: number) => `restaurants/a/${n}.webp`

describe('collectPrefixedStrings', () => {
  it('finds legacy URLs anywhere in a nested body (objects + arrays)', () => {
    const body = {
      logoUrl: OLD + k(1),
      name: 'Cafe',
      images: [{ url: OLD + k(2), hiResUrl: OLD + k(3), originalUrl: null }, { url: 'https://other.cdn/x.jpg' }],
      nested: { deep: { deeper: [OLD + k(4)] } },
    }
    assert.deepEqual([...collectPrefixedStrings(body, OLD)].sort(), [OLD + k(1), OLD + k(2), OLD + k(3), OLD + k(4)].sort())
  })
  it('returns nothing for an empty prefix or non-object input', () => {
    assert.equal(collectPrefixedStrings({ a: OLD + k(1) }, '').size, 0)
    assert.equal(collectPrefixedStrings(null, OLD).size, 0)
    assert.equal(collectPrefixedStrings(42, OLD).size, 0)
  })
  it('is bounded on pathological nesting', () => {
    let deep: unknown = OLD + k(9)
    for (let i = 0; i < 1000; i++) deep = { x: deep }
    assert.equal(collectPrefixedStrings(deep, OLD).size, 0) // beyond max depth → ignored, no stack overflow
  })
})

describe('replaceStrings', () => {
  it('replaces exactly the mapped strings and counts them', () => {
    const body = { logoUrl: OLD + k(1), images: [{ url: OLD + k(2) }, { url: OLD + k(3) }], name: 'Cafe', n: 3, on: true }
    const map = new Map([
      [OLD + k(1), NEW + k(1)],
      [OLD + k(2), NEW + k(2)],
    ])
    const { value, count } = replaceStrings(body, map)
    assert.equal(count, 2)
    assert.deepEqual(value, { logoUrl: NEW + k(1), images: [{ url: NEW + k(2) }, { url: OLD + k(3) }], name: 'Cafe', n: 3, on: true })
  })
  it('does not mutate the input', () => {
    const body = { logoUrl: OLD + k(1) }
    replaceStrings(body, new Map([[OLD + k(1), NEW + k(1)]]))
    assert.equal(body.logoUrl, OLD + k(1))
  })
  it('only replaces whole strings, never substrings', () => {
    const { value, count } = replaceStrings({ d: `see ${OLD + k(1)}` }, new Map([[OLD + k(1), NEW + k(1)]]))
    assert.equal(count, 0)
    assert.deepEqual(value, { d: `see ${OLD + k(1)}` })
  })
  it('is a no-op with an empty map', () => {
    const body = { a: OLD + k(1) }
    const r = replaceStrings(body, new Map())
    assert.equal(r.value, body)
    assert.equal(r.count, 0)
  })
})
