// Local disk storage: atomic writes, permissions, and that no key can ever
// escape UPLOAD_DIR.
import { after, before, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readdir, readFile, rm, stat, writeFile, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { LocalDiskStorage } from '../src/uploads/storage/local-disk.storage.ts'

const A = '11111111-1111-4111-8111-111111111111'
let root: string
let parent: string
let storage: LocalDiskStorage

before(async () => {
  parent = await mkdtemp(join(tmpdir(), 'uploads-test-'))
  root = join(parent, 'uploads')
  storage = new LocalDiskStorage(root, 'https://menus.am/uploads')
  await storage.checkWritable()
})
after(async () => rm(parent, { recursive: true, force: true }))

describe('LocalDiskStorage — config', () => {
  it('requires an absolute UPLOAD_DIR', () => {
    assert.throws(() => new LocalDiskStorage('uploads', 'https://menus.am/uploads'), /absolute/)
    assert.throws(() => new LocalDiskStorage('', 'https://menus.am/uploads'), /absolute/)
  })
  it('requires an http(s) PUBLIC_UPLOAD_BASE', () => {
    assert.throws(() => new LocalDiskStorage('/x', 'menus.am/uploads'), /absolute URL/)
    assert.throws(() => new LocalDiskStorage('/x', 'ftp://menus.am/uploads'), /http/)
  })
  it('normalises the public prefix to end with "/"', () => {
    assert.equal(new LocalDiskStorage('/x', 'https://menus.am/uploads').publicPrefix, 'https://menus.am/uploads/')
    assert.equal(new LocalDiskStorage('/x', 'https://menus.am/uploads/').publicPrefix, 'https://menus.am/uploads/')
  })
})

describe('LocalDiskStorage — put / sizeOf / remove', () => {
  const key = `restaurants/${A}/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.webp`

  it('writes the exact bytes, world-readable, with no temp files left behind', async () => {
    const data = Uint8Array.from([1, 2, 3, 4, 5])
    await storage.put(key, data)
    const p = storage.pathFor(key)
    assert.deepEqual(new Uint8Array(await readFile(p)), data)
    assert.equal((await stat(p)).mode & 0o777, 0o644)
    assert.equal((await stat(join(root, 'restaurants', A))).mode & 0o777, 0o755)
    const left = await readdir(join(root, 'restaurants', A))
    assert.deepEqual(left, ['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.webp'])
  })

  it('reports size for existing files and null for missing ones', async () => {
    assert.equal(await storage.sizeOf(key), 5)
    assert.equal(await storage.sizeOf(`restaurants/${A}/nope.webp`), null)
    assert.equal(await storage.sizeOf(`restaurants/${A}/x.webp/deeper`), null) // ENOTDIR-safe
  })

  it('does not count a directory as an object', async () => {
    await mkdir(join(root, 'restaurants', A, 'dir.webp'), { recursive: true })
    assert.equal(await storage.sizeOf(`restaurants/${A}/dir.webp`), null)
  })

  it('removes a file and treats a second remove as "absent" (idempotent)', async () => {
    assert.equal(await storage.remove(key), 'deleted')
    assert.equal(await storage.remove(key), 'absent')
    assert.equal(await storage.sizeOf(key), null)
  })

  it('handles many concurrent writes into the same tenant folder', async () => {
    const keys = Array.from({ length: 40 }, (_, i) => `restaurants/${A}/c-${i}.webp`)
    await Promise.all(keys.map((k, i) => storage.put(k, Uint8Array.from([i]))))
    for (const [i, k] of keys.entries()) assert.deepEqual(new Uint8Array(await readFile(storage.pathFor(k))), Uint8Array.from([i]))
  })
})

describe('LocalDiskStorage — keys can never escape UPLOAD_DIR', () => {
  const bad = [
    '../outside.webp',
    `restaurants/${A}/../../../../etc/passwd`,
    `restaurants/${A}/..`,
    '/etc/passwd',
    `restaurants//${A}/x.webp`,
    `restaurants/${A}/./x.webp`,
    `restaurants\\${A}\\x.webp`,
    `restaurants/${A}/x\u0000.webp`,
    `restaurants/${A}/x\n.webp`,
    '',
    'a'.repeat(600),
  ]
  for (const k of bad) {
    it(`rejects ${JSON.stringify(k.length > 40 ? k.slice(0, 40) + '…' : k)}`, async () => {
      assert.throws(() => storage.pathFor(k), /Unsafe/)
      assert.throws(() => storage.urlFor(k), /Unsafe/)
      await assert.rejects(storage.put(k, Uint8Array.from([1])), /Unsafe/)
      await assert.rejects(storage.remove(k), /Unsafe/)
    })
  }

  it('never deletes a file outside the root', async () => {
    const outside = join(parent, 'keep.txt')
    await writeFile(outside, 'keep')
    await assert.rejects(storage.remove('../keep.txt'), /Unsafe/)
    assert.equal(await readFile(outside, 'utf8'), 'keep')
  })
})

describe('LocalDiskStorage — urlFor', () => {
  it('maps a key 1:1 onto the public prefix', () => {
    assert.equal(
      storage.urlFor(`restaurants/${A}/b.webp`),
      `https://menus.am/uploads/restaurants/${A}/b.webp`,
    )
  })
  it('percent-encodes odd characters per segment (never "/")', () => {
    assert.equal(storage.urlFor('restaurants/x/a b#?.webp'), 'https://menus.am/uploads/restaurants/x/a%20b%23%3F.webp')
  })
})
