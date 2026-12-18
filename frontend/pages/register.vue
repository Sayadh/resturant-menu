<script setup lang="ts">
// ─────────────────────────────────────────────────────────────────────────
// Self-signup: a restaurant creates its own menu on a 30-day free trial of
// the full Professional plan (backend: POST /admin/auth/register). On success
// the owner is signed in and lands in the admin.
// ─────────────────────────────────────────────────────────────────────────
import { signupService } from '~/services'
import { slugify, isSlugFormatOk, SLUG_MAX } from '~/utils/slugify'
import { TRIAL_DAYS } from '~/utils/billing'

definePageMeta({ alias: ['/ru/register', '/en/register'] })

const { L, lang } = useLandingI18n()
const { toLocale } = useLocale()
const auth = useAuthStore()
const S = computed(() => L.value.signup)

useI18nSeo({
  base: '/register',
  title: {
    hy: `Գրանցում — QR մենյու ${TRIAL_DAYS} օր անվճար | menus.am`,
    ru: `Регистрация — QR-меню ${TRIAL_DAYS} дней бесплатно | menus.am`,
    en: `Sign up — QR menu free for ${TRIAL_DAYS} days | menus.am`,
  },
  description: {
    hy: `Ստեղծեք ձեր ռեստորանի QR մենյուն րոպեների ընթացքում։ ${TRIAL_DAYS} օր անվճար՝ Professional փաթեթի բոլոր հնարավորություններով, առանց բանկային քարտի։`,
    ru: `Создайте QR-меню ресторана за несколько минут. ${TRIAL_DAYS} дней бесплатно со всеми возможностями Professional, без банковской карты.`,
    en: `Create your restaurant's QR menu in minutes. ${TRIAL_DAYS} days free with everything in Professional, no credit card needed.`,
  },
})
useHead({ meta: [{ name: 'theme-color', content: '#0B1020' }] })

const form = reactive({ restaurantName: '', slug: '', email: '', phone: '', password: '', website: '' })
const showPassword = ref(false)
const busy = ref(false)
const formError = ref('')
const fieldError = reactive<Record<'restaurantName' | 'slug' | 'email' | 'phone' | 'password', string>>({
  restaurantName: '', slug: '', email: '', phone: '', password: '',
})

// The address follows the name until the owner edits it by hand.
const slugTouched = ref(false)
watch(() => form.restaurantName, (name) => {
  if (!slugTouched.value) form.slug = slugify(name)
})
const onSlugInput = (e: Event) => {
  slugTouched.value = true
  form.slug = (e.target as HTMLInputElement).value.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, SLUG_MAX)
}

// Live availability (debounced; stale answers ignored).
type Avail = 'idle' | 'checking' | 'ok' | 'taken' | 'reserved' | 'format'
const avail = ref<Avail>('idle')
let seq = 0
let timer: ReturnType<typeof setTimeout> | undefined
watch(() => form.slug, (slug) => {
  clearTimeout(timer)
  fieldError.slug = ''
  if (!slug) return void (avail.value = 'idle')
  if (!isSlugFormatOk(slug)) return void (avail.value = 'format')
  avail.value = 'checking'
  const mine = ++seq
  timer = setTimeout(async () => {
    try {
      const r = await signupService.slugAvailable(slug)
      if (mine !== seq) return
      avail.value = r.available ? 'ok' : r.reason
    } catch {
      if (mine === seq) avail.value = 'idle' // re-checked on submit anyway
    }
  }, 350)
})
onBeforeUnmount(() => clearTimeout(timer))

const availText = computed(() => (avail.value === 'idle' ? '' : S.value.avail[avail.value]))
const availTone = computed(() =>
  avail.value === 'ok' ? 'text-emerald-600' : avail.value === 'checking' || avail.value === 'idle' ? 'text-slate-400' : 'text-rose-600',
)

const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[a-z]{2,}$/i
// Armenian numbers only: "+374" is a fixed, non-editable prefix in the UI and
// `form.phone` holds just the 8-digit national part, formatted "XX XXX XXX".
const PHONE_PREFIX = '+374'
const PHONE_DIGITS = 8

/** Digits → national part. Drops a pasted/autofilled 374 country code and the
 *  domestic trunk "0" (091 234 567). `dropped` = leading digits removed. */
const normalizePhone = (digits: string) => {
  let d = digits
  let dropped = 0
  if (d.length >= 3 + PHONE_DIGITS && d.startsWith('374')) { d = d.slice(3); dropped += 3 }
  if (d.startsWith('0')) { d = d.slice(1); dropped += 1 }
  d = d.slice(0, PHONE_DIGITS)
  return { text: [d.slice(0, 2), d.slice(2, 5), d.slice(5, 8)].filter(Boolean).join(' '), dropped }
}

const onPhoneInput = (ev: Event) => {
  const el = ev.target as HTMLInputElement
  const caret = el.selectionStart ?? el.value.length
  const digitsBefore = el.value.slice(0, caret).replace(/\D/g, '').length
  const { text, dropped } = normalizePhone(el.value.replace(/\D/g, ''))
  form.phone = text
  el.value = text
  // keep the caret after the same digit it was after before reformatting
  let n = Math.max(0, digitsBefore - dropped)
  let pos = 0
  while (n > 0 && pos < text.length) { if (/\d/.test(text[pos]!)) n--; pos++ }
  el.setSelectionRange(pos, pos)
}

// Backspace right after a formatting space deletes the digit before it
// (otherwise the space is re-added at once and the key appears to do nothing).
const onPhoneKeydown = (ev: KeyboardEvent) => {
  const el = ev.target as HTMLInputElement
  const at = el.selectionStart ?? 0
  if (ev.key !== 'Backspace' || at !== el.selectionEnd || el.value[at - 1] !== ' ') return
  el.setSelectionRange(at - 1, at - 1)
}

// ── Live validation ──────────────────────────────────────────────────────
// A valid value turns the field green at once; an invalid one is reported
// after a short pause in typing (no red on the first keystroke) or on blur.
// Once a field shows an error it re-checks on every keystroke, so the error
// disappears the moment it is fixed. The slug has its own live check above.
type Field = 'restaurantName' | 'email' | 'phone' | 'password'
const FIELDS: Field[] = ['restaurantName', 'email', 'phone', 'password']
const LIVE_DELAY = 600

const rules: Record<Field, () => string> = {
  restaurantName: () => (form.restaurantName.trim().length >= 2 ? '' : S.value.errors.nameRequired),
  email: () => (EMAIL_RE.test(form.email.trim()) ? '' : S.value.errors.invalidEmail),
  phone: () => (form.phone.replace(/\D/g, '').length === PHONE_DIGITS ? '' : S.value.errors.invalidPhone),
  password: () => (form.password.length >= 8 ? '' : S.value.errors.shortPassword),
}
const fieldOk = reactive<Record<Field, boolean>>({ restaurantName: false, email: false, phone: false, password: false })
const liveTimers: Partial<Record<Field, ReturnType<typeof setTimeout>>> = {}

const runRule = (f: Field) => {
  clearTimeout(liveTimers[f])
  fieldError[f] = rules[f]()
  fieldOk[f] = !fieldError[f]
}

for (const f of FIELDS) {
  watch(() => form[f], (value) => {
    clearTimeout(liveTimers[f])
    if (!value) { fieldError[f] = ''; fieldOk[f] = false; return }
    const msg = rules[f]()
    fieldOk[f] = !msg
    if (!msg || fieldError[f]) fieldError[f] = msg
    else liveTimers[f] = setTimeout(() => runRule(f), LIVE_DELAY)
  })
}
const onBlur = (f: Field) => { if (form[f]) runRule(f) }
onBeforeUnmount(() => FIELDS.forEach((f) => clearTimeout(liveTimers[f])))

const validate = () => {
  const e = S.value.errors
  FIELDS.forEach(runRule)
  fieldError.slug = isSlugFormatOk(form.slug) ? (avail.value === 'taken' ? e.slugTaken : avail.value === 'reserved' ? e.slugReserved : '') : e.slugInvalid
  return !Object.values(fieldError).some(Boolean)
}

const submit = async () => {
  formError.value = ''
  if (busy.value || !validate()) return
  busy.value = true
  try {
    await auth.register({
      restaurantName: form.restaurantName.trim(),
      slug: form.slug,
      email: form.email.trim(),
      phone: `${PHONE_PREFIX} ${form.phone}`,
      password: form.password,
      lang: lang.value,
      website: form.website,
    })
    await navigateTo('/admin')
  } catch (err) {
    const e = err as Error & { status?: number; errors?: { code?: string }[] }
    const code = e.errors?.[0]?.code
    const t = S.value.errors
    if (code === 'EMAIL_TAKEN') { fieldError.email = t.emailTaken; fieldOk.email = false }
    else if (code === 'SLUG_TAKEN') { fieldError.slug = t.slugTaken; avail.value = 'taken' }
    else if (code === 'SLUG_RESERVED') { fieldError.slug = t.slugReserved; avail.value = 'reserved' }
    else if (code === 'SLUG_INVALID') fieldError.slug = t.slugInvalid
    else if (e.status === 429) formError.value = t.tooMany
    else formError.value = t.failed
  } finally {
    busy.value = false
  }
}

const inputCls = (bad: string, ok = false) =>
  [
    'mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-[15px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4',
    bad
      ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100'
      : ok
        ? 'border-emerald-300 focus:border-emerald-400 focus:ring-emerald-100'
        : 'border-slate-200 focus:border-indigo-400 focus:ring-indigo-100',
  ]
</script>

<template>
  <div class="landing min-h-screen overflow-x-clip bg-[#0B1020] font-sans text-white">
    <div class="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      <div class="absolute -left-32 top-0 h-96 w-96 rounded-full bg-indigo-600/30 blur-3xl" />
      <div class="absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-fuchsia-600/20 blur-3xl" />
    </div>

    <div class="relative mx-auto grid min-h-screen max-w-6xl items-center gap-8 px-4 py-8 sm:gap-10 sm:px-8 sm:py-10 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
      <!-- pitch -->
      <div>
        <NuxtLink :to="toLocale('/', lang)" class="inline-flex items-center gap-2 text-sm font-medium text-indigo-200 hover:text-white">
          <span aria-hidden="true">←</span> {{ S.backHome }}
        </NuxtLink>
        <p class="mt-6 flex w-fit items-center gap-2 rounded-full bg-emerald-400/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
          <span class="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
          {{ S.badge }}
        </p>
        <h1 class="mt-5 text-balance text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">{{ S.title }}</h1>
        <p class="mt-4 max-w-md text-base leading-relaxed text-slate-300">{{ S.subtitle }}</p>
        <ul class="mt-7 hidden space-y-3 sm:block">
          <li v-for="p in S.perks" :key="p" class="flex items-center gap-3 text-sm text-slate-200">
            <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-500/20 text-indigo-300" aria-hidden="true">
              <svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 12l5 5L20 6" stroke-linecap="round" stroke-linejoin="round" /></svg>
            </span>
            {{ p }}
          </li>
        </ul>
      </div>

      <!-- form -->
      <form class="min-w-0 rounded-3xl bg-white p-5 text-slate-900 shadow-2xl shadow-indigo-950/40 sm:p-8" novalidate @submit.prevent="submit">
        <label class="block">
          <span class="text-sm font-semibold text-slate-700">{{ S.name }}</span>
          <input v-model="form.restaurantName" type="text" autocomplete="organization" maxlength="120" :placeholder="S.namePh" :class="inputCls(fieldError.restaurantName, fieldOk.restaurantName)" @blur="onBlur('restaurantName')" />
          <span v-if="fieldError.restaurantName" class="mt-1 block text-xs font-medium text-rose-600">{{ fieldError.restaurantName }}</span>
        </label>

        <label class="mt-4 block">
          <span class="text-sm font-semibold text-slate-700">{{ S.address }}</span>
          <span
            class="mt-1.5 flex items-center overflow-hidden rounded-xl border bg-white transition focus-within:ring-4"
            :class="fieldError.slug || ['taken', 'reserved', 'format'].includes(avail) ? 'border-rose-300 focus-within:ring-rose-100' : 'border-slate-200 focus-within:border-indigo-400 focus-within:ring-indigo-100'"
          >
            <span class="select-none border-r border-slate-100 bg-slate-50 px-3 py-2.5 text-[15px] text-slate-500">menus.am/</span>
            <input
              :value="form.slug"
              type="text"
              inputmode="url"
              autocapitalize="off"
              autocomplete="off"
              spellcheck="false"
              :maxlength="SLUG_MAX"
              class="min-w-0 flex-1 px-2.5 py-2.5 text-[15px] text-slate-900 outline-none"
              @input="onSlugInput"
            />
          </span>
          <span class="mt-1 block text-xs font-medium" :class="fieldError.slug ? 'text-rose-600' : availTone">
            {{ fieldError.slug || availText || S.addressHint }}
          </span>
        </label>

        <div class="mt-4 grid gap-4 sm:grid-cols-2">
          <label class="block">
            <span class="text-sm font-semibold text-slate-700">{{ S.email }}</span>
            <input v-model="form.email" type="email" autocomplete="email" inputmode="email" maxlength="120" placeholder="you@cafe.am" :class="inputCls(fieldError.email, fieldOk.email)" @blur="onBlur('email')" />
            <span v-if="fieldError.email" class="mt-1 block text-xs font-medium text-rose-600">{{ fieldError.email }}</span>
          </label>
          <label class="block">
            <span class="text-sm font-semibold text-slate-700">{{ S.phone }}</span>
            <span class="relative mt-1.5 block">
              <span class="pointer-events-none absolute inset-y-0 left-0 flex items-center gap-2.5 pl-3.5 text-[15px] font-semibold text-slate-700" aria-hidden="true">
                {{ PHONE_PREFIX }}<span class="h-5 w-px bg-slate-200" />
              </span>
              <input :value="form.phone" type="tel" autocomplete="tel" inputmode="numeric" :placeholder="S.phonePh" :class="[inputCls(fieldError.phone, fieldOk.phone), '!mt-0 !pl-[4.6rem]']" @input="onPhoneInput" @blur="onBlur('phone')" @keydown="onPhoneKeydown" />
            </span>
            <span class="mt-1 block text-xs font-medium" :class="fieldError.phone ? 'text-rose-600' : 'text-slate-400'">{{ fieldError.phone || S.phoneHint }}</span>
          </label>
        </div>

        <label class="mt-4 block">
          <span class="text-sm font-semibold text-slate-700">{{ S.password }}</span>
          <span class="relative block">
            <input v-model="form.password" :type="showPassword ? 'text' : 'password'" autocomplete="new-password" maxlength="72" :class="inputCls(fieldError.password, fieldOk.password)" class="pr-24" @blur="onBlur('password')" />
            <button type="button" class="absolute right-2 top-1/2 mt-[3px] -translate-y-1/2 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100" @click="showPassword = !showPassword">
              {{ showPassword ? S.hide : S.show }}
            </button>
          </span>
          <span class="mt-1 block text-xs font-medium" :class="fieldError.password ? 'text-rose-600' : 'text-slate-400'">{{ fieldError.password || S.passwordHint }}</span>
        </label>

        <!-- Honeypot: hidden from people, tempting for bots -->
        <input v-model="form.website" type="text" name="website" tabindex="-1" autocomplete="off" class="absolute -left-[9999px] h-0 w-0 opacity-0" aria-hidden="true" />

        <p v-if="formError" class="mt-4 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700" role="alert">{{ formError }}</p>

        <button
          type="submit"
          :disabled="busy"
          class="mt-6 w-full rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 py-3.5 text-[15px] font-bold text-white shadow-lg shadow-indigo-600/30 transition hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-60"
        >{{ busy ? S.submitting : S.submit }}</button>

        <p class="mt-3 text-center text-xs leading-relaxed text-slate-400">{{ S.afterTrial }}</p>
        <p class="mt-5 border-t border-slate-100 pt-4 text-center text-sm text-slate-500">
          {{ S.haveAccount }}
          <NuxtLink to="/admin" class="font-semibold text-indigo-600 hover:underline">{{ S.login }}</NuxtLink>
        </p>
      </form>
    </div>
  </div>
</template>
