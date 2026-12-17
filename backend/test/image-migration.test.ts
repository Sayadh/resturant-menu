// The Supabase → disk image migration, end to end against a real HTTP server
// (standing in for Supabase) and a real temp directory (standing in for
// UPLOAD_DIR). The DB part is exercised through buildRewriteMap/buildRollbackMap.
import { after, before, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createServer, type Server } from 'node:http'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { AddressInfo } from 'node:net'

import { buildRewriteMap, buildRollbackMap, copyLegacyImages, IMAGE_URL_COLUMNS, type CopyDeps } from '../src/uploads/migration/image-migration.ts'
import { LocalDiskStorage } from '../src/uploads/storage/local-disk.storage.ts'
import { sniffImageType } from '../src/uploads/image-type.ts'
import { isSafeKey, keyFromPrefixedUrl } from '../src/uploads/storage-key.ts'

const A = '11111111-1111-4111-8111-111111111111'
const webp = (n: number) => Uint8Array.from([...'RIFF'].map((c) => c.charCodeAt(0)).concat([n, 0, 0, 0], [...'WEBPVP8 '].map((c) => c.charCodeAt(0)), new Array(50).fill(n)))

let server: Server
let base: string // http://127.0.0.1:<port>/storage/v1/object/public/menu-images/
let dir: string
let storage: LocalDiskStorage
const hits = new Map<string, number>()
let flakyFailures = 2

before(async () => {
  server = createServer((req, res) => {
    const path = (req.url ?? '').split('?')[0]
    hits.set(path, (hits.get(path) ?? 0) + 1)
    const name = path.split('/').pop() ?? ''
    if (name.startsWith('ok-')) {
      const body = webp(Number(name.match(/\d+/)?.[0] ?? 1))
      res.writeHead(200, { 'content-type': 'image/webp', 'content-length': body.length })
      return res.end(body)
    }
    if (name.startsWith('flaky-')) {
      if (flakyFailures-- > 0) {
        res.writeHead(503)
        return res.end()
      }
      const body = webp(7)
      res.writeHead(200, { 'content-length': body.length })
      return res.end(body)
    }
    if (name.startsWith('html-')) {
      const body = Buffer.from('<!DOCTYPE html><script>alert(1)</script>....')
      res.writeHead(200, { 'content-type': 'image/webp', 'content-length': body.length })
      return res.end(body)
    }
    if (name.startsWith('dead-')) {
      res.writeHead(500)
      return res.end()
    }
    res.writeHead(404, { 'content-type': 'application/json' })
    res.end('{"statusCode":"404","error":"not_found"}')
  })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  const port = (server.address() as AddressInfo).port
  base = `http://127.0.0.1:${port}/storage/v1/object/public/menu-images/`
  dir = await mkdtemp(join(tmpdir(), 'img-migrate-'))
  storage = new LocalDiskStorage(join(dir, 'uploads'), 'https://menus.am/uploads')
})
after(async () => {
  server.close()
  await rm(dir, { recursive: true, force: true })
})

const deps = (): CopyDeps => ({
  keyFor: (url) => {
    const key = keyFromPrefixedUrl([base], url)
    return key && isSafeKey(key) && key.startsWith('restaurants/') && key.split('/').length >= 3 ? key : null
  },
  localSize: (key) => storage.sizeOf(key),
  download: async (url) => {
    const res = await fetch(url.split('?')[0])
    if (res.status !== 200) return { status: res.status }
    const body = new Uint8Array(await res.arrayBuffer())
    const len = res.headers.get('content-length')
    return { status: 200, body, contentLength: len ? Number(len) : null }
  },
  isImage: (b) => sniffImageType(b) !== null,
  write: (key, body) => storage.put(key, body),
  sleep: async () => undefined,
})

const u = (name: string) => `${base}restaurants/${A}/${name}`

describe('copyLegacyImages (real HTTP + real disk)', () => {
  it('dry run touches nothing and lists what would be copied', async () => {
    const r = await copyLegacyImages([u('ok-1.webp'), u('ok-2.webp')], deps(), { dryRun: true })
    assert.equal(r.toCopy.length, 2)
    assert.equal(r.copied, 0)
    assert.equal(await storage.sizeOf(`restaurants/${A}/ok-1.webp`), null)
    assert.equal(hits.size, 0, 'no HTTP requests in a dry run')
  })

  it('copies good files, reports 404s, retries 5xx, refuses non-images, skips junk URLs', async () => {
    const urls = [
      u('ok-1.webp'),
      u('ok-2.webp'),
      u('ok-2.webp'), // duplicate across columns
      `${u('ok-3.webp')}?v=9`, // query string on the stored URL
      u('gone.webp'),
      u('flaky-1.webp'),
      u('html-1.webp'),
      u('dead-1.webp'),
      `${base}shared/logo.png`, // not a tenant key
      'https://elsewhere.example/restaurants/x/y.webp',
    ]
    const r = await copyLegacyImages(urls, deps(), { retries: 3 })

    assert.equal(r.total, 9)
    assert.equal(r.copied, 4) // ok-1, ok-2, ok-3, flaky-1 (after 2 retries)
    assert.deepEqual(r.missing.map((m) => [m.url, m.status]), [[u('gone.webp'), 404]])
    assert.deepEqual(r.failed.map((f) => f.url).sort(), [u('dead-1.webp'), u('html-1.webp')].sort())
    assert.match(r.failed.find((f) => f.url === u('html-1.webp'))!.error, /not an image/)
    assert.deepEqual(r.invalid.sort(), [`${base}shared/logo.png`, 'https://elsewhere.example/restaurants/x/y.webp'].sort())

    // bytes on disk are exactly what the "Supabase" served
    assert.deepEqual(new Uint8Array(await readFile(storage.pathFor(`restaurants/${A}/ok-2.webp`))), webp(2))
    // non-images never reach the disk
    assert.equal(await storage.sizeOf(`restaurants/${A}/html-1.webp`), null)
    // the flaky file took 3 attempts, a 404 is not retried, a 500 is retried 3x
    assert.equal(hits.get(`/storage/v1/object/public/menu-images/restaurants/${A}/flaky-1.webp`), 3)
    assert.equal(hits.get(`/storage/v1/object/public/menu-images/restaurants/${A}/gone.webp`), 1)
    assert.equal(hits.get(`/storage/v1/object/public/menu-images/restaurants/${A}/dead-1.webp`), 3)
  })

  it('is idempotent: a re-run downloads nothing that is already on disk', async () => {
    const before = hits.get(`/storage/v1/object/public/menu-images/restaurants/${A}/ok-1.webp`)
    const r = await copyLegacyImages([u('ok-1.webp'), u('ok-2.webp')], deps())
    assert.equal(r.alreadyPresent, 2)
    assert.equal(r.copied, 0)
    assert.equal(hits.get(`/storage/v1/object/public/menu-images/restaurants/${A}/ok-1.webp`), before)
    assert.equal(r.ready.length, 2)
  })

  it('rejects a truncated download (Content-Length mismatch)', async () => {
    const d = deps()
    d.download = async () => ({ status: 200, body: webp(1).slice(0, 20), contentLength: 999 })
    const r = await copyLegacyImages([u('ok-9.webp')], d, { retries: 2 })
    assert.equal(r.failed.length, 1)
    assert.match(r.failed[0].error, /truncated/)
    assert.equal(await storage.sizeOf(`restaurants/${A}/ok-9.webp`), null)
  })

  it('survives network errors (thrown) and reports them as failed', async () => {
    const d = deps()
    d.download = async () => {
      throw new Error('ECONNRESET')
    }
    const r = await copyLegacyImages([u('ok-8.webp')], d, { retries: 2 })
    assert.deepEqual(r.failed, [{ url: u('ok-8.webp'), error: 'ECONNRESET' }])
  })
})

describe('DB rewrite planning', () => {
  it('maps every ready legacy URL to its exact local URL (query strings dropped)', () => {
    const map = buildRewriteMap(
      [
        { url: u('ok-1.webp'), key: `restaurants/${A}/ok-1.webp` },
        { url: `${u('ok-3.webp')}?v=9`, key: `restaurants/${A}/ok-3.webp` },
      ],
      (k) => storage.urlFor(k),
    )
    assert.deepEqual([...map], [
      [u('ok-1.webp'), `https://menus.am/uploads/restaurants/${A}/ok-1.webp`],
      [`${u('ok-3.webp')}?v=9`, `https://menus.am/uploads/restaurants/${A}/ok-3.webp`],
    ])
  })

  it('rollback maps local URLs back to the legacy bucket', () => {
    const local = `https://menus.am/uploads/restaurants/${A}/ok-1.webp`
    const map = buildRollbackMap([local, 'https://other/x.webp'], (url) => keyFromPrefixedUrl([storage.publicPrefix], url), base)
    assert.deepEqual([...map], [[local, u('ok-1.webp')]])
  })

  it('covers every image URL column in the Prisma schema', async () => {
    const schema = await readFile(join(process.cwd(), 'prisma', 'schema.prisma'), 'utf8')
    const tableOf: Record<string, string> = {}
    let model = ''
    const fields: { model: string; field: string }[] = []
    for (const line of schema.split('\n')) {
      const m = line.match(/^model (\w+)/)
      if (m) model = m[1]
      const map = line.match(/@@map\("(\w+)"\)/)
      if (map) tableOf[model] = map[1]
      const f = line.match(/^\s+(\w*(?:Url|url))\s+String/)
      if (f && model) fields.push({ model, field: f[1] })
    }
    const listed = new Set(IMAGE_URL_COLUMNS.map((c) => `${c.table}.${c.column}`))
    const inSchema = fields.map((f) => `${tableOf[f.model]}.${f.field}`)
    for (const col of inSchema) assert.ok(listed.has(col), `IMAGE_URL_COLUMNS is missing ${col}`)
    for (const col of listed) assert.ok(inSchema.includes(col), `IMAGE_URL_COLUMNS lists unknown column ${col}`)
  })
})
