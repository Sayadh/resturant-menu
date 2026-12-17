/* ───────────────────────────────────────────────────────────────────────────
 * One-off migration: images from Supabase Storage → our own disk (UPLOAD_DIR),
 * and image URLs in the database → PUBLIC_UPLOAD_BASE.
 *
 *   npm run images:migrate -- --dry-run     # default: report only, changes nothing
 *   npm run images:migrate -- --copy        # download missing files, DB untouched
 *   npm run images:migrate -- --apply       # download + rewrite DB URLs (one transaction)
 *   npm run images:migrate -- --rollback --yes   # DB URLs back to Supabase (files stay)
 *
 * Reads backend/.env (DATABASE_URL, SUPABASE_URL, SUPABASE_BUCKET, UPLOAD_DIR,
 * PUBLIC_UPLOAD_BASE). Safe to re-run at any time: it only downloads what is
 * not on disk yet and only rewrites URLs whose file is on disk. A JSON report
 * of every run is written to backend/migration-reports/.
 * See DEPLOY-IMAGES.md for the full procedure.
 * ─────────────────────────────────────────────────────────────────────────── */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PrismaClient } from '@prisma/client'
import { isSafeKey, keyFromPrefixedUrl, supabasePublicPrefix, TENANT_PREFIX } from '../src/uploads/storage-key'
import { sniffImageType } from '../src/uploads/image-type'
import { LocalDiskStorage } from '../src/uploads/storage/local-disk.storage'
import {
  buildRewriteMap,
  buildRollbackMap,
  copyLegacyImages,
  IMAGE_URL_COLUMNS,
  mapLimit,
} from '../src/uploads/migration/image-migration'

// ── env ─────────────────────────────────────────────────────────────────────
function loadDotEnv(file: string): void {
  if (!existsSync(file)) return
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
    if (!m || process.env[m[1]] !== undefined) continue
    let v = m[2]
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1)
    process.env[m[1]] = v
  }
}
loadDotEnv(join(__dirname, '..', '.env'))

const args = new Set(process.argv.slice(2))
const mode = args.has('--rollback') ? 'rollback' : args.has('--apply') ? 'apply' : args.has('--copy') ? 'copy' : 'dry-run'

function need(name: string): string {
  const v = process.env[name]
  if (!v) {
    console.error(`✗ ${name} is not set (backend/.env)`)
    process.exit(1)
  }
  return v
}

const legacyPrefix = supabasePublicPrefix(need('SUPABASE_URL').replace(/\/$/, ''), process.env.SUPABASE_BUCKET || 'menu-images')
if (!legacyPrefix) {
  console.error('✗ SUPABASE_URL is not a valid URL')
  process.exit(1)
}
const storage = new LocalDiskStorage(need('UPLOAD_DIR'), need('PUBLIC_UPLOAD_BASE'))
const prisma = new PrismaClient()

const tenantKey = (prefixes: string[]) => (url: string): string | null => {
  const key = keyFromPrefixedUrl(prefixes, url)
  return key && isSafeKey(key) && key.split('/')[0] === TENANT_PREFIX && key.split('/').length >= 3 ? key : null
}

// ── DB helpers (identifiers come only from IMAGE_URL_COLUMNS) ───────────────
async function listUrls(prefix: string): Promise<{ urls: string[]; perColumn: Record<string, number> }> {
  const all = new Set<string>()
  const perColumn: Record<string, number> = {}
  for (const { table, column } of IMAGE_URL_COLUMNS) {
    const rows = await prisma.$queryRawUnsafe<{ url: string }[]>(
      `SELECT DISTINCT "${column}" AS url FROM "${table}" WHERE "${column}" IS NOT NULL AND starts_with("${column}", $1)`,
      prefix,
    )
    perColumn[`${table}.${column}`] = rows.length
    rows.forEach((r) => all.add(r.url))
  }
  return { urls: [...all], perColumn }
}

async function rewrite(map: Map<string, string>): Promise<Record<string, number>> {
  const olds = [...map.keys()]
  const news = olds.map((o) => map.get(o) as string)
  const statements = IMAGE_URL_COLUMNS.map(({ table, column }) =>
    prisma.$executeRawUnsafe(
      `UPDATE "${table}" AS x SET "${column}" = m.new_url
         FROM unnest($1::text[], $2::text[]) AS m(old_url, new_url)
        WHERE x."${column}" = m.old_url`,
      olds,
      news,
    ),
  )
  const counts = await prisma.$transaction(statements)
  const out: Record<string, number> = {}
  IMAGE_URL_COLUMNS.forEach(({ table, column }, i) => (out[`${table}.${column}`] = counts[i]))
  return out
}

function saveReport(data: unknown): string {
  const dir = join(__dirname, '..', 'migration-reports')
  mkdirSync(dir, { recursive: true })
  const file = join(dir, `images-${mode}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`)
  writeFileSync(file, JSON.stringify(data, null, 2))
  return file
}

// ── main ────────────────────────────────────────────────────────────────────
async function main(): Promise<void> {
  console.log(`Mode: ${mode}`)
  console.log(`From: ${legacyPrefix}`)
  console.log(`To:   ${storage.publicPrefix}  (disk: ${storage.root})\n`)

  if (mode === 'rollback') {
    if (!args.has('--yes')) {
      console.error('✗ Rollback rewrites DB URLs back to Supabase. Re-run with --rollback --yes')
      process.exit(1)
    }
    const { urls } = await listUrls(storage.publicPrefix)
    const candidates = buildRollbackMap(urls, tenantKey([storage.publicPrefix]), legacyPrefix as string)
    // Images uploaded AFTER the switch exist only on our disk — pointing them
    // back to Supabase would break them, so only URLs Supabase still serves
    // are rolled back; the rest keep their local URL (nginx keeps serving it).
    const map = new Map<string, string>()
    const localOnly: string[] = []
    await mapLimit([...candidates], 6, async ([local, legacy]) => {
      const res = await fetch(legacy, { method: 'HEAD', signal: AbortSignal.timeout(30_000) }).catch(() => null)
      if (res?.status === 200) map.set(local, legacy)
      else localOnly.push(local)
    })
    const counts = await rewrite(map)
    const file = saveReport({ mode, counts, pairs: [...map], localOnly })
    console.log('Rows updated:', counts)
    if (localOnly.length) console.log(`Kept local (not on Supabase — uploaded after the switch): ${localOnly.length}`)
    console.log(`\n✓ Rolled back ${map.size} URL(s). Report: ${file}`)
    console.log('Now set STORAGE_DRIVER=supabase and restart the API (pm2 restart api --update-env).')
    return
  }

  await storage.checkWritable()

  const { urls, perColumn } = await listUrls(legacyPrefix as string)
  console.log(`Legacy URLs in DB: ${urls.length}`)
  for (const [col, n] of Object.entries(perColumn)) if (n) console.log(`  ${col}: ${n}`)

  const report = await copyLegacyImages(
    urls,
    {
      keyFor: tenantKey([legacyPrefix as string]),
      localSize: (key) => storage.sizeOf(key),
      download: async (url) => {
        const res = await fetch(url.split('?')[0], { signal: AbortSignal.timeout(60_000) })
        if (res.status !== 200) return { status: res.status }
        const body = new Uint8Array(await res.arrayBuffer())
        const len = res.headers.get('content-length')
        return { status: 200, body, contentLength: len ? Number(len) : null }
      },
      isImage: (b) => sniffImageType(b) !== null,
      write: (key, body) => storage.put(key, body),
      log: args.has('--verbose') ? (m) => console.log('  ' + m) : undefined,
    },
    { dryRun: mode === 'dry-run', concurrency: 6, retries: 3 },
  )

  console.log(`\nAlready on disk: ${report.alreadyPresent}`)
  if (mode === 'dry-run') console.log(`Would download:  ${report.toCopy.length}`)
  else console.log(`Downloaded now:  ${report.copied}`)
  console.log(`Missing on Supabase (404 — must be re-uploaded): ${report.missing.length}`)
  report.missing.forEach((m) => console.log(`  ✗ ${m.url}`))
  console.log(`Failed (re-run to retry): ${report.failed.length}`)
  report.failed.forEach((f) => console.log(`  ✗ ${f.url} — ${f.error}`))
  if (report.invalid.length) {
    console.log(`Skipped (not a tenant key): ${report.invalid.length}`)
    report.invalid.forEach((u) => console.log(`  - ${u}`))
  }

  let counts: Record<string, number> | null = null
  const map = buildRewriteMap(report.ready, (k) => storage.urlFor(k))
  if (mode === 'apply') {
    if (report.failed.length) {
      console.error('\n✗ Some downloads failed — DB NOT changed. Re-run --apply (only the rest is retried).')
      saveReport({ mode, report })
      process.exitCode = 2
      return
    }
    counts = await rewrite(map)
    console.log('\nDB rows updated:', counts)
  } else {
    console.log(`\nDB: ${map.size} URL(s) would be rewritten by --apply (nothing changed now).`)
  }

  const file = saveReport({ mode, report, counts })
  console.log(`\nReport: ${file}`)
  if (mode === 'apply') console.log('✓ Done. Restart the API so cached menus pick up the new URLs: pm2 restart api')
}

main()
  .catch((e) => {
    console.error('✗ Migration failed:', e)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
