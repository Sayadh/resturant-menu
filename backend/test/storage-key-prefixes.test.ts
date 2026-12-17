// Ownership rules with BOTH URL prefixes active: our own /uploads/ and (while
// migrating) the legacy Supabase bucket. Every cross-tenant / confusion case
// from storage-key.test.ts must hold for the local prefix too.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { keyFromPrefixedUrl, resolveOwnedKeyFromPrefixes, supabasePublicPrefix } from '../src/uploads/storage-key.ts'

const LOCAL = 'https://menus.am/uploads/'
const LEGACY = supabasePublicPrefix('https://proj.supabase.co', 'menu-images') as string
const P = [LOCAL, LEGACY]
const A = '11111111-1111-4111-8111-111111111111'
const B = '22222222-2222-4222-8222-222222222222'
const own = `restaurants/${A}/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.webp`

describe('supabasePublicPrefix', () => {
  it('builds the bucket prefix from base URL + bucket', () => {
    assert.equal(LEGACY, 'https://proj.supabase.co/storage/v1/object/public/menu-images/')
    assert.equal(supabasePublicPrefix('https://proj.supabase.co/', 'b'), 'https://proj.supabase.co/storage/v1/object/public/b/')
  })
  it('returns null when misconfigured', () => {
    assert.equal(supabasePublicPrefix('', 'b'), null)
    assert.equal(supabasePublicPrefix('https://x.co', ''), null)
    assert.equal(supabasePublicPrefix('not a url', 'b'), null)
  })
})

describe('keyFromPrefixedUrl', () => {
  it('extracts the same key from a local and a legacy URL', () => {
    assert.equal(keyFromPrefixedUrl(P, LOCAL + own), own)
    assert.equal(keyFromPrefixedUrl(P, LEGACY + own), own)
  })
  it('ignores query strings and fragments', () => {
    assert.equal(keyFromPrefixedUrl(P, `${LOCAL}${own}?v=2#x`), own)
  })
  it('does not match a look-alike path ("/uploadsX/", "/upload/")', () => {
    assert.equal(keyFromPrefixedUrl(P, `https://menus.am/uploadsX/${own}`), null)
    assert.equal(keyFromPrefixedUrl(P, `https://menus.am/upload/${own}`), null)
  })
  it('does not match another host, subdomain, scheme or port', () => {
    for (const u of [
      `https://evil.com/uploads/${own}`,
      `https://staging.menus.am/uploads/${own}`,
      `http://menus.am/uploads/${own}`,
      `https://menus.am:8443/uploads/${own}`,
      `https://menus.am.evil.com/uploads/${own}`,
    ]) assert.equal(keyFromPrefixedUrl(P, u), null, u)
  })
  it('a "/uploads/../" path is normalised away and does not match', () => {
    assert.equal(keyFromPrefixedUrl([LOCAL], `https://menus.am/uploads/../api/v1/${own}`), null)
  })
  it('ignores empty/invalid prefixes and bad input', () => {
    assert.equal(keyFromPrefixedUrl([null, undefined, '', 'nope'], LOCAL + own), null)
    assert.equal(keyFromPrefixedUrl(P, ''), null)
    assert.equal(keyFromPrefixedUrl(P, null), null)
    assert.equal(keyFromPrefixedUrl(P, 'garbage'), null)
    assert.equal(keyFromPrefixedUrl(P, LOCAL), null) // prefix only, no key
  })
})

describe('resolveOwnedKeyFromPrefixes — via the LOCAL prefix', () => {
  it('lets a tenant delete its own file', () => {
    assert.deepEqual(resolveOwnedKeyFromPrefixes(P, A, LOCAL + own), { ok: true, key: own, restaurantId: A })
  })
  it('and the same file through its legacy URL', () => {
    assert.deepEqual(resolveOwnedKeyFromPrefixes(P, A, LEGACY + own), { ok: true, key: own, restaurantId: A })
  })
  it("BLOCKS tenant A deleting tenant B's file", () => {
    const r = resolveOwnedKeyFromPrefixes(P, A, `${LOCAL}restaurants/${B}/x.webp`)
    assert.deepEqual(r, { ok: false, reason: 'foreign-tenant' })
  })
  it('BLOCKS encoded tenant-prefix bypass', () => {
    const r = resolveOwnedKeyFromPrefixes(P, A, `${LOCAL}restaurants%2F${B}%2Fx.webp`)
    assert.equal(r.ok, false)
  })
  it('BLOCKS encoded traversal (%2e%2e)', () => {
    const r = resolveOwnedKeyFromPrefixes(P, A, `${LOCAL}restaurants/${A}/%2e%2e/${B}/x.webp`)
    assert.equal(r.ok, false)
  })
  it('BLOCKS prefix confusion', () => {
    const r = resolveOwnedKeyFromPrefixes(P, A, `${LOCAL}restaurants/${A}-evil/x.webp`)
    assert.deepEqual(r, { ok: false, reason: 'foreign-tenant' })
  })
  it('BLOCKS files outside restaurants/ (e.g. shared assets)', () => {
    assert.deepEqual(resolveOwnedKeyFromPrefixes(P, A, `${LOCAL}shared/logo.png`), { ok: false, reason: 'not-tenant-scoped' })
    assert.deepEqual(resolveOwnedKeyFromPrefixes(P, A, `${LOCAL}restaurants/${A}`), { ok: false, reason: 'not-tenant-scoped' })
  })
  it('BLOCKS foreign URLs and missing tenant context', () => {
    assert.deepEqual(resolveOwnedKeyFromPrefixes(P, A, `https://evil.com/uploads/${own}`), { ok: false, reason: 'not-our-storage' })
    assert.deepEqual(resolveOwnedKeyFromPrefixes(P, null, LOCAL + own), { ok: false, reason: 'not-tenant-scoped' })
  })
})
