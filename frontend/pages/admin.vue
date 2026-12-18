<script setup lang="ts">
// ─────────────────────────────────────────────────────────────────────────
// Universal Admin Panel — ONE panel for every restaurant and every theme.
// All data flows through the service layer (~/services). The public themes
// consume the same normalized data, so nothing here is theme-specific.
// ─────────────────────────────────────────────────────────────────────────
import {
  categoryService,
  productService,
  sectionService,
  uploadService,
  aiService,
  menuService,
  restaurantService,
  type CategoryDraft,
  type ProductDraft,
  type SectionDraft,
} from '~/services'
import type { ThemeId } from '~/models/types'
import { superAdminService, type AdminRestaurantRow } from '~/services/superAdminService'
import { daysBetween, displayDay, paymentState, todayDay, trialState, TRIAL_DAYS } from '~/utils/billing'
import { CONTACT_PHONE, CONTACT_PHONE_TEL, CONTACT_TELEGRAM_URL } from '~/data/contact'
import { leadService } from '~/services/leadService'

// The admin manages exactly one restaurant — the signed-in owner's tenant.
// The id/slug are NEVER hardcoded; they come from the loaded restaurant
// (API mode → JWT tenant, mock mode → seed).
const menuStore = useMenuStore()
import type { Category, Product, Section, Badge, LangCode } from '~/models/types'
import type { LocalizedText } from '~/data/menu'
import type { AdminLang } from '~/composables/useAdminI18n'
import { BADGES, BADGE_GROUPS } from '~/data/badges'
import type { CropPreset, CropState } from '~/utils/image'

// ── auth ────────────────────────────────────────────────────────
const auth = useAuthStore()
const needsLogin = ref(false)
const login = reactive({ email: '', password: '' })
// Let the person read what they typed — a wrong password is the most
// common reason a login fails on a phone keyboard.
const showPassword = ref(false)
const loginError = ref('')
const loggingIn = ref(false)

useHead({ title: 'Admin · QR Menu' })

const rs = useRestaurantStore()
const { restaurant, themes } = storeToRefs(rs)

// ── admin UI language (i18n) ────────────────────────────────────
const { t, lang: adminLang, setLang: setAdminLang, langs: adminLangs } = useAdminI18n()

// ── navigation ─────────────────────────────────────────────────
const NAV = [
  { id: 'dashboard', key: 'dashboard', icon: '▦' },
  { id: 'restaurant', key: 'restaurantInfo', icon: '🏠' },
  { id: 'menu', key: 'menuBuilder', icon: '🗂' },
  { id: 'products', key: 'products', icon: '🍽' },
  { id: 'design', key: 'design', icon: '🎨' },
  { id: 'languages', key: 'languages', icon: '🌐' },
  { id: 'qr', key: 'qrCode', icon: '▣' },
] as const
// SUPER_ADMIN is a platform role with no tenant — it gets its own single tab
// (Restaurants) instead of the per-restaurant panel.
const isSuperAdmin = computed(() => auth.user?.role === 'SUPER_ADMIN')
const SUPER_NAV = [{ id: 'restaurants', key: 'restaurants', icon: '🏢' }] as const
const navItems = computed<readonly { id: string; key: string; icon: string }[]>(() =>
  isSuperAdmin.value ? SUPER_NAV : NAV,
)

const active = ref<string>('dashboard')
const sidebarOpen = ref(false)

// ── data (loaded via services) ─────────────────────────────────
const sections = ref<Section[]>([])
const categories = ref<Category[]>([])
const products = ref<Product[]>([])
const busy = ref(false)
// Gates the whole admin shell: nothing renders until the real tenant is loaded,
// so a stale/seed restaurant is never flashed on refresh.
const pageReady = ref(false)
const toast = ref('')
// Set when the API refuses a change because the free trial is over.
const trialLockedByApi = ref(false)
let toastTimer: ReturnType<typeof setTimeout> | undefined
const flash = (m: string) => {
  // The trial ran out while the admin was open: show the lock screen instead
  // of a cryptic code in a toast.
  if (m === 'TRIAL_EXPIRED') {
    trialLockedByApi.value = true
    return
  }
  toast.value = m
  clearTimeout(toastTimer) // a newer message gets its full 2 s
  toastTimer = setTimeout(() => (toast.value = ''), 2000)
}

const refresh = async () => {
  ;[sections.value, categories.value, products.value] = await Promise.all([
    sectionService.getSections(),
    categoryService.getCategories(),
    productService.getProducts(),
  ])
  // Keep the active section valid (e.g. after delete or first load).
  if (!sections.value.some((s) => s.id === menuSection.value)) {
    menuSection.value = sections.value[0]?.id ?? ''
  }
}

// ── plan limits (Starter caps products/categories; Pro/Business unlimited) ──
// Backend is the source of truth; this drives the proactive UI + upgrade dialog.
const productLimit = computed(() => restaurant.value.maxProducts ?? null)
const categoryLimit = computed(() => restaurant.value.maxCategories ?? null)
const atProductLimit = computed(() => productLimit.value != null && products.value.length >= productLimit.value)
const atCategoryLimit = computed(() => categoryLimit.value != null && categories.value.length >= categoryLimit.value)

// Human-readable plan name for the dashboard badge.
const PLAN_NAMES: Record<string, string> = { free: 'Starter', pro: 'Professional', business: 'Business' }
const planName = computed(() => PLAN_NAMES[restaurant.value.planKey ?? 'free'] ?? 'Starter')
const isPaidPlan = computed(() => (restaurant.value.planKey ?? 'free') !== 'free')

// ── the owner's subscription (recorded by the super-admin) ─────────────
const SUB_TONE = {
  active: { pill: 'bg-emerald-100 text-emerald-700', bar: 'bg-emerald-500', text: 'text-emerald-700' },
  soon: { pill: 'bg-amber-100 text-amber-800', bar: 'bg-amber-500', text: 'text-amber-700' },
  expired: { pill: 'bg-rose-100 text-rose-700', bar: 'bg-rose-500', text: 'text-rose-700' },
} as const
const sub = computed(() => {
  const s = restaurant.value.subscription
  if (!s) return null
  const today = todayDay()
  const { state, daysLeft, upcoming } = paymentState(s, today)
  const total = Math.max(1, daysBetween(s.paidAt, s.paidUntil))
  const elapsed = Math.min(total, Math.max(0, daysBetween(s.paidAt, today)))
  const st = state === 'none' ? 'active' : state
  return {
    ...s,
    state: st,
    tone: SUB_TONE[st],
    daysLeft,
    upcoming,
    /** Share of the period already used, 0–100. */
    progress: Math.round((elapsed / total) * 100),
    label: upcoming
      ? t('subStatusUpcoming').replace('{date}', displayDay(s.paidAt))
      : st === 'expired'
        ? t('subStatusExpired')
        : st === 'soon'
          ? t('subStatusSoon')
          : t('subStatusActive'),
    note:
      st === 'expired'
        ? ''
        : daysLeft === 0
          ? t('paymentEndsToday')
          : `${daysLeft} ${t('paymentDaysLeft')}`,
  }
})
/** Shown above every admin page (except the dashboard, which has the card) when it needs attention. */
const subBanner = computed(() => {
  const s = sub.value
  if (!s || (s.state !== 'soon' && s.state !== 'expired')) return null
  const date = displayDay(s.paidUntil)
  return {
    expired: s.state === 'expired',
    text: (s.state === 'expired' ? t('subExpiredMsg') : t('subSoonMsg')).replace('{date}', date),
  }
})

// ── self-signup free trial (backend: TRIAL_DAYS + isTrialLocked) ────────
// Null for tenants without a trial and for trial tenants who have paid.
const trial = computed(() => {
  if (isSuperAdmin.value) return null
  const st = trialState(restaurant.value.trialEndsAt, restaurant.value.subscription)
  if (!st) return null
  return {
    ...st,
    tone: SUB_TONE[st.state],
    note:
      st.state === 'expired'
        ? t('trialEnded')
        : st.daysLeft <= 1
          ? t('trialEndsToday')
          : `${st.daysLeft} ${t('paymentDaysLeft')}`,
  }
})
/** Trial over and unpaid → the admin is read-only; show the lock screen. */
const trialLocked = computed(() => !isSuperAdmin.value && (trial.value?.state === 'expired' || trialLockedByApi.value))
/** Banner on the other pages while the trial's last week runs. */
const trialBanner = computed(() =>
  trial.value?.state === 'soon' ? t('trialSoonMsg').replace('{date}', displayDay(trial.value.endsDay)) : '',
)

const upgrade = reactive({ open: false, resource: 'product' as 'product' | 'category', limit: 0 })
const openUpgrade = (resource: 'product' | 'category', limit: number) => {
  Object.assign(upgrade, { open: true, resource, limit })
}

// Plans the current tier can upgrade to (Starter → Professional/Business, etc.).
const upgradeTargets = computed(() => {
  if (trial.value) return ['Professional', 'Business', 'Starter']
  const key = restaurant.value.planKey ?? 'free'
  if (key === 'free') return ['Professional', 'Business']
  if (key === 'pro') return ['Business']
  return []
})
/** What the request upgrades FROM: the plan, or "Trial" for a trial tenant. */
const upgradeFrom = computed(() => (trial.value ? t('trialShort') : planName.value))
const planChangeLabel = computed(() => `${upgradeFrom.value} → ${upgradeReq.target}`)

// In-app plan-upgrade request → Telegram (via the shared lead endpoint).
const upgradeReq = reactive({ open: false, org: '', phone: '', target: 'Professional', busy: false })
const openUpgradeRequest = () => {
  upgrade.open = false // close the limit dialog if it was open
  Object.assign(upgradeReq, {
    open: true,
    org: restaurant.value.name || '',
    phone: '',
    target: upgradeTargets.value[0] ?? 'Professional',
    busy: false,
  })
}
const submitUpgradeRequest = async () => {
  // Error/validation alerts stay in Armenian regardless of admin UI language.
  if (!upgradeReq.phone.trim()) { flash('Հեռախոսահամարը պարտադիր է'); return }
  upgradeReq.busy = true
  try {
    await leadService.submit({
      kind: 'upgrade',
      name: upgradeReq.org.trim() || restaurant.value.name,
      phone: upgradeReq.phone.trim(),
      plan: planChangeLabel.value,
    })
    upgradeReq.open = false
    flash('Հայտն ուղարկված է ✅')
  } catch {
    flash('Չհաջողվեց ուղարկել հայտը, փորձեք կրկին')
  } finally {
    upgradeReq.busy = false
  }
}
// Safety net: if the backend rejects a create with the plan-limit code
// (e.g. stale counts / race), turn it into the same upgrade dialog.
const handleLimitError = (e: unknown, resource: 'product' | 'category', limit: number | null) => {
  if ((e as Error)?.message === 'PLAN_LIMIT_REACHED') {
    openUpgrade(resource, limit ?? 0)
    return true
  }
  return false
}

// ── undo after delete ───────────────────────────────────────────
// Deletes are soft on the backend; for UNDO_MS after one the admin can bring
// it back (with everything the delete cascaded to). After that the bar goes
// away and the delete is final (the backend refuses later restores).
const UNDO_MS = 10_000
const undoState = reactive({
  open: false,
  key: 0,
  label: '',
  busy: false,
  restore: null as null | (() => Promise<void>),
})
let undoTimer: ReturnType<typeof setTimeout> | undefined
const closeUndo = () => {
  clearTimeout(undoTimer)
  Object.assign(undoState, { open: false, busy: false, restore: null })
}
// A newer delete replaces the bar: the previous one becomes final.
const offerUndo = (name: string, restore: () => Promise<void>) => {
  clearTimeout(undoTimer)
  Object.assign(undoState, {
    open: true,
    key: undoState.key + 1,
    label: name,
    busy: false,
    restore,
  })
  undoTimer = setTimeout(closeUndo, UNDO_MS)
}
const runUndo = async () => {
  const restore = undoState.restore
  if (!restore || undoState.busy) return
  undoState.busy = true
  clearTimeout(undoTimer) // don't let the bar vanish mid-request
  try {
    await restore()
    flash(t('restored'))
    await refresh().catch(() => {})
  } catch (e) {
    const err = e as Error & { status?: number; errors?: { field?: string }[] }
    const field = err.errors?.[0]?.field
    if (field === 'product' || field === 'category') {
      handleLimitError(e, field, field === 'product' ? productLimit.value : categoryLimit.value)
    } else {
      flash(err.status === 410 ? t('restoreExpired') : err.message || t('restoreFailed'))
    }
  } finally {
    closeUndo()
  }
}
onBeforeUnmount(() => {
  clearTimeout(undoTimer)
  clearTimeout(toastTimer)
})

// ── super-admin (platform) ──────────────────────────────────────
const saRestaurants = ref<AdminRestaurantRow[]>([])
const saForm = reactive({ slug: '', name: '', themeKey: 'aria', defaultLang: 'hy', ownerEmail: '', ownerPassword: '' })
const saCreating = ref(false)
const saError = ref('')
const saResult = ref<{ email: string; password: string; slug: string } | null>(null)

const loadSuperAdmin = async () => {
  try {
    saRestaurants.value = await superAdminService.list()
  } catch (e) {
    console.error('Failed to load restaurants', e)
    flash(t('loadFailed'))
  }
}

// Edit an existing restaurant (name / theme / language / active).
const saEdit = reactive({ open: false, id: '', name: '', themeKey: 'aria', defaultLang: 'hy', isActive: true, planKey: 'free' as 'free' | 'pro' | 'business', address: '', phone: '', ownerEmail: '', ownerPassword: '', trialEnd: '', trialEndOrig: '' })
const saSaving = ref(false)
const saEditError = ref('')

const openEditRestaurant = (r: AdminRestaurantRow) => {
  saEditError.value = ''
  Object.assign(saEdit, {
    open: true,
    id: r.id,
    name: r.name,
    themeKey: r.themeKey || 'aria',
    defaultLang: 'hy',
    isActive: r.isActive,
    planKey: r.planKey || 'free',
    address: r.address || '',
    phone: r.phone || '',
    ownerEmail: r.ownerEmail || '',
    ownerPassword: '',
    // Trial end as a day in Yerevan ('YYYY-MM-DD'); '' = not a trial tenant.
    trialEnd: r.trialEndsAt ? yerevanDay(r.trialEndsAt) : '',
    trialEndOrig: r.trialEndsAt ? yerevanDay(r.trialEndsAt) : '',
  })
}
/** The Yerevan calendar day of an ISO instant (the backend stores trial ends as end-of-day +04:00). */
const yerevanDay = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Yerevan' })
/** Super-admin table: where a trial tenant stands (null = no trial / paid). */
const saTrial = (r: AdminRestaurantRow) => {
  const st = trialState(r.trialEndsAt, r.payment)
  return st ? { ...st, day: displayDay(yerevanDay(r.trialEndsAt as string)) } : null
}

const saSave = async () => {
  saEditError.value = ''
  if (!saEdit.name.trim()) return void (saEditError.value = t('nameRequired'))
  const newPassword = saEdit.ownerPassword.trim()
  if (newPassword && newPassword.length < 6) return void (saEditError.value = t('passwordTooShort'))
  saSaving.value = true
  try {
    const email = saEdit.ownerEmail.trim()
    await superAdminService.update(saEdit.id, {
      name: saEdit.name.trim(),
      themeKey: saEdit.themeKey,
      defaultLang: saEdit.defaultLang,
      isActive: saEdit.isActive,
      planKey: saEdit.planKey,
      // Only when changed: '' clears the trial, a day sets/extends it.
      ...(saEdit.trialEnd !== saEdit.trialEndOrig ? { trialEndsAt: saEdit.trialEnd || null } : {}),
      address: saEdit.address.trim(),
      phone: saEdit.phone.trim(),
      ...(email ? { ownerEmail: email } : {}),
      ...(newPassword ? { ownerPassword: newPassword } : {}),
    })
    saEdit.open = false
    await loadSuperAdmin()
    flash(t('saved'))
  } catch (e) {
    saEditError.value = (e as Error)?.message || t('createFailed')
  } finally {
    saSaving.value = false
  }
}

const removeRestaurant = (r: AdminRestaurantRow) =>
  askDelete(t('deleteRestaurant'), t('deleteRestaurantConfirm').replace('{name}', r.name), async () => {
    await superAdminService.remove(r.id)
    flash(t('deleted'))
    await loadSuperAdmin()
  })

// Activate / deactivate. Backend does the rest: an inactive restaurant's public
// endpoints answer 404 (the guest sees "menu not found"), its owner is locked
// out of the admin (RestaurantScopeGuard) and its cached menu is dropped.
const saToggling = ref<string | null>(null)
const setRestaurantActive = async (r: AdminRestaurantRow, isActive: boolean) => {
  await superAdminService.update(r.id, { isActive })
  flash(isActive ? t('restaurantActivated') : t('restaurantDeactivated'))
  await loadSuperAdmin()
}
const toggleRestaurantActive = (r: AdminRestaurantRow) => {
  if (r.isActive) {
    // Switching a live menu off is confirmed; switching it back on is not.
    askConfirm({
      title: t('deactivateTitle').replace('{name}', r.name),
      message: t('deactivateConfirm'),
      confirmLabel: t('deactivate'),
      icon: '⏸',
      tone: 'warning',
      onConfirm: () => setRestaurantActive(r, false),
    })
    return
  }
  saToggling.value = r.id
  setRestaurantActive(r, true)
    .catch((e) => flash((e as Error)?.message || t('actionFailed')))
    .finally(() => (saToggling.value = null))
}

// Subscription payments — the column shows the period that runs longest;
// clicking it opens AdminPaymentModal (calendar → 1/3/6/12 months → save).
const saPayment = ref<AdminRestaurantRow | null>(null)
const PAY_TONE = {
  none: { text: 'text-slate-500', dot: 'bg-slate-300' },
  active: { text: 'text-emerald-700', dot: 'bg-emerald-500' },
  soon: { text: 'text-amber-700', dot: 'bg-amber-500' },
  expired: { text: 'text-rose-700', dot: 'bg-rose-500' },
} as const
const paymentInfo = (r: AdminRestaurantRow) => {
  const s = paymentState(r.payment)
  const note =
    s.state === 'expired'
      ? t('paymentExpired')
      : s.upcoming && r.payment
        ? `${t('paymentFrom')} ${displayDay(r.payment.paidAt)}`
        : s.daysLeft === 0
          ? t('paymentEndsToday')
          : `${s.daysLeft} ${t('paymentDaysLeft')}`
  return { tone: PAY_TONE[s.state], note }
}
const onPaymentSaved = async () => {
  saPayment.value = null
  flash(t('paymentSaved'))
  await loadSuperAdmin()
}

const createRestaurant = async () => {
  saError.value = ''
  saResult.value = null
  const slug = saForm.slug.trim().toLowerCase()
  const name = saForm.name.trim()
  if (!/^[a-z0-9-]{2,40}$/.test(slug)) return void (saError.value = t('slugInvalid'))
  if (!name) return void (saError.value = t('nameRequired'))
  saCreating.value = true
  try {
    const res = await superAdminService.create({
      slug,
      name,
      themeKey: saForm.themeKey || undefined,
      defaultLang: saForm.defaultLang || undefined,
      ownerEmail: saForm.ownerEmail.trim() || undefined,
      ownerPassword: saForm.ownerPassword.trim() || undefined,
    })
    saResult.value = { email: res.owner.email, password: res.owner.password, slug: res.restaurant.slug }
    saForm.slug = ''
    saForm.name = ''
    saForm.ownerEmail = ''
    saForm.ownerPassword = ''
    await loadSuperAdmin()
    flash(t('restaurantCreated'))
  } catch (e) {
    saError.value = (e as Error)?.message || t('createFailed')
  } finally {
    saCreating.value = false
  }
}

const loadAll = async () => {
  busy.value = true
  // SUPER_ADMIN has no tenant — skip the per-restaurant loads entirely and
  // load the platform restaurants list instead.
  if (isSuperAdmin.value) {
    active.value = 'restaurants'
    try {
      await loadSuperAdmin()
    } finally {
      pageReady.value = true
      busy.value = false
    }
    return
  }
  // 1) Resolve the tenant identity — REQUIRED to render the shell. If this
  //    fails (bad/expired token), fall back to the login gate, never a loader.
  try {
    await rs.load()
  } catch (e) {
    busy.value = false
    console.error('Failed to load restaurant', e)
    needsLogin.value = true
    return
  }
  // 2) Best-effort data loads — failures show a toast but must NOT block the UI.
  try {
    const rid = restaurant.value.id
    const slug = restaurant.value.slug
    try {
      const m = await menuService.getMenu(slug || rid)
      if (m) menuStore.setTenant(rid, m)
    } catch {
      /* menu preview is non-critical */
    }
    try {
      await refresh()
    } catch (e) {
      console.error('Failed to load menu data', e)
      flash('Չհաջողվեց բեռնել մենյուն')
    }
  } finally {
    pageReady.value = true // always reveal the shell once identity is known
    busy.value = false
  }
}

const doLogin = async () => {
  loginError.value = ''
  loggingIn.value = true
  try {
    await auth.login(login.email.trim(), login.password)
    needsLogin.value = false
    await loadAll()
  } catch (e) {
    loginError.value = (e as Error)?.message || 'Մուտքը ձախողվեց'
  } finally {
    loggingIn.value = false
  }
}

const doLogout = async () => {
  await auth.logout()
  pageReady.value = false
  needsLogin.value = true
  categories.value = []
  products.value = []
}

onMounted(async () => {
  await auth.init()
  if (!auth.isAuthenticated) {
    needsLogin.value = true
    return
  }
  await loadAll()
})

// ── derived ────────────────────────────────────────────────────
const trLabel = (tr: { hy: string; en: string; ru: string }) => tr.hy || tr.en || tr.ru || '—'
const sectionName = (id: string) => {
  const s = sections.value.find((x) => x.id === id)
  return s ? trLabel(s.name) : '—'
}
const stats = computed(() => ({
  products: products.value.length,
  categories: categories.value.length,
  active: products.value.filter((p) => p.available).length,
}))
const categoryName = (id: string) => {
  const c = categories.value.find((x) => x.id === id)
  return c ? trLabel(c.name) : '—'
}
const publicUrl = computed(() => `https://menus.am/${restaurant.value.slug}`)

// ── filters ────────────────────────────────────────────────────
const menuSection = ref<string>('') // active section id
const prodSection = ref<string>('all') // section id or 'all'
const prodSearch = ref('')
const visibleCategories = computed(() =>
  categories.value.filter((c) => c.sectionId === menuSection.value),
)
const visibleProducts = computed(() => {
  const q = prodSearch.value.trim().toLowerCase()
  return products.value.filter(
    (p) =>
      (prodSection.value === 'all' || p.sectionId === prodSection.value) &&
      (!q || [p.name.hy, p.name.en, p.name.ru].join(' ').toLowerCase().includes(q)),
  )
})

// ── modals + drafts ────────────────────────────────────────────
const blankTr = () => ({ hy: '', en: '', ru: '' })
// Badge picker — the shared catalogue (~/data/badges), grouped so the marks
// stay scannable. Labels follow the ADMIN panel's language, not the menu's.
const ADMIN_LANG_TO_LT: Record<AdminLang, keyof LocalizedText> = { hy: 'AM', ru: 'RU', en: 'EN' }
const badgeText = (text: LocalizedText) => text[ADMIN_LANG_TO_LT[adminLang.value]]
const badgeGroups = computed(() =>
  BADGE_GROUPS.map((g) => ({
    id: g.id,
    title: badgeText(g.title),
    items: BADGES.filter((b) => b.group === g.id),
  })),
)

const catModal = reactive({ open: false, mode: 'add' as 'add' | 'edit', id: '' })
const catDraft = reactive<CategoryDraft>({
  sectionId: '',
  name: blankTr(),
  description: blankTr(),
  icon: '🍽',
  iconImage: '',
  image: '',
  imageHiRes: '',
  imageOriginal: '',
  imageCrop: undefined,
  imageFocalX: 50,
  imageFocalY: 50,
  mobileImage: '',
  mobileImageHiRes: '',
  mobileImageOriginal: '',
  mobileImageCrop: undefined,
  bannerTextColor: 'light',
  sortOrder: 0,
  active: true,
})
const openAddCategory = () => {
  if (!menuSection.value) {
    flash('Նախ ստեղծիր բաժին')
    return
  }
  if (atCategoryLimit.value) {
    openUpgrade('category', categoryLimit.value!)
    return
  }
  Object.assign(catDraft, {
    sectionId: menuSection.value,
    name: blankTr(),
    description: blankTr(),
    icon: '🍽',
    iconImage: '',
    image: '',
    imageHiRes: '',
    imageOriginal: '',
    imageCrop: undefined,
    imageFocalX: 50,
    imageFocalY: 50,
    mobileImage: '',
    mobileImageHiRes: '',
    mobileImageOriginal: '',
    mobileImageCrop: undefined,
    bannerTextColor: 'light',
    sortOrder: visibleCategories.value.length,
    active: true,
  })
  resetPending()
  Object.assign(catModal, { open: true, mode: 'add', id: '' })
}
const openEditCategory = (c: Category) => {
  Object.assign(catDraft, {
    sectionId: c.sectionId,
    name: { ...c.name },
    description: { ...c.description },
    icon: c.icon,
    iconImage: c.iconImage,
    image: c.image,
    imageHiRes: c.imageHiRes,
    imageOriginal: c.imageOriginal,
    imageCrop: c.imageCrop ? { ...c.imageCrop } : undefined,
    imageFocalX: c.imageFocalX,
    imageFocalY: c.imageFocalY,
    mobileImage: c.mobileImage,
    mobileImageHiRes: c.mobileImageHiRes,
    mobileImageOriginal: c.mobileImageOriginal,
    mobileImageCrop: c.mobileImageCrop ? { ...c.mobileImageCrop } : undefined,
    bannerTextColor: c.bannerTextColor,
    sortOrder: c.sortOrder,
    active: c.active,
  })
  resetPending()
  Object.assign(catModal, { open: true, mode: 'edit', id: c.id })
}
const hasName = (tr: { hy: string; en: string; ru: string }) =>
  !!(tr.hy.trim() || tr.en.trim() || tr.ru.trim())

const submitCategory = async () => {
  if (!hasName(catDraft.name)) {
    flash('Անվանումը պարտադիր է (գոնե մեկ լեզվով)')
    return
  }
  busy.value = true
  try {
    if (catModal.mode === 'add') await categoryService.createCategory({ ...catDraft })
    else await categoryService.updateCategory(catModal.id, { ...catDraft })
    // Show the section the category belongs to, so it's always visible in the list.
    menuSection.value = catDraft.sectionId
    resetPending() // saved → keep uploaded images
    catModal.open = false
    flash(t('saved'))
    await refresh().catch(() => {}) // a refresh hiccup must not hide a successful save
  } catch (e) {
    if (handleLimitError(e, 'category', categoryLimit.value)) { closeCatModal(); return }
    flash((e as Error)?.message || 'Չհաջողվեց պահպանել կատեգորիան')
  } finally {
    busy.value = false
  }
}
// ── delete confirmation (custom modal, not window.confirm) ──────
const confirmState = reactive({
  open: false,
  title: '',
  message: '',
  busy: false,
  onConfirm: null as null | (() => Promise<void>),
  /** Deleting is the default look; reversible actions (suspend) use 'warning'. */
  tone: 'danger' as 'danger' | 'warning',
  icon: '🗑',
  confirmLabel: '',
  busyLabel: '',
})
const askDelete = (title: string, message: string, onConfirm: () => Promise<void>) => {
  Object.assign(confirmState, {
    open: true,
    title,
    message,
    busy: false,
    onConfirm,
    tone: 'danger',
    icon: '🗑',
    confirmLabel: t('delete'),
    busyLabel: t('deleting'),
  })
}
const askConfirm = (opts: {
  title: string
  message: string
  confirmLabel: string
  icon: string
  tone: 'danger' | 'warning'
  onConfirm: () => Promise<void>
}) => {
  Object.assign(confirmState, { open: true, busy: false, busyLabel: t('saving'), ...opts })
}
const runConfirm = async () => {
  if (!confirmState.onConfirm) return
  confirmState.busy = true
  try {
    await confirmState.onConfirm()
    confirmState.open = false
  } catch (e) {
    flash((e as Error)?.message || t('actionFailed'))
  } finally {
    confirmState.busy = false
  }
}

const removeCategory = (c: Category) =>
  askDelete('Ջնջե՞լ կատեգորիան', `«${c.name.hy || c.name.en || c.name.ru}» կատեգորիան և դրա բոլոր ապրանքները կջնջվեն։`, async () => {
    await categoryService.deleteCategory(c.id)
    offerUndo(trLabel(c.name), () => categoryService.restoreCategory(c.id))
    await refresh().catch(() => {})
  })

// ── sections (dynamic top-level tabs) ───────────────────────────
const secModal = reactive({ open: false, mode: 'add' as 'add' | 'edit', id: '' })
const secDraft = reactive<SectionDraft>({ name: blankTr(), icon: '🍽', image: '', sortOrder: 0, active: true })
const openAddSection = () => {
  Object.assign(secDraft, { name: blankTr(), icon: '🍽', image: '', sortOrder: sections.value.length, active: true })
  resetPending()
  Object.assign(secModal, { open: true, mode: 'add', id: '' })
}
const openEditSection = (s: Section) => {
  Object.assign(secDraft, { name: { ...s.name }, icon: s.icon, image: s.image, sortOrder: s.sortOrder, active: s.active })
  resetPending()
  Object.assign(secModal, { open: true, mode: 'edit', id: s.id })
}
const submitSection = async () => {
  if (!hasName(secDraft.name)) {
    flash('Անվանումը պարտադիր է (գոնե մեկ լեզվով)')
    return
  }
  busy.value = true
  try {
    if (secModal.mode === 'add') {
      const created = await sectionService.createSection({ ...secDraft })
      menuSection.value = created.id
    } else {
      await sectionService.updateSection(secModal.id, { ...secDraft })
    }
    resetPending()
    secModal.open = false
    flash(t('saved'))
    await refresh().catch(() => {})
  } catch (e) {
    flash((e as Error)?.message || 'Չհաջողվեց պահպանել բաժինը')
  } finally {
    busy.value = false
  }
}
const removeSection = (s: Section) =>
  askDelete('Ջնջե՞լ բաժինը', `«${trLabel(s.name)}» բաժինը և դրա բոլոր կատեգորիաներն ու ապրանքները կջնջվեն։`, async () => {
    await sectionService.deleteSection(s.id)
    offerUndo(trLabel(s.name), () => sectionService.restoreSection(s.id))
    await refresh().catch(() => {})
  })

const prodModal = reactive({ open: false, mode: 'add' as 'add' | 'edit', id: '' })
const prodDraft = reactive<ProductDraft>({
  categoryId: '',
  sectionId: '',
  name: blankTr(),
  description: blankTr(),
  price: 0,
  image: '',
  imageHiRes: '',
  imageOriginal: '',
  imageCrop: undefined,
  imageFocalX: 50,
  imageFocalY: 50,
  showImage: true,
  badges: [],
  active: true,
  available: true,
  sortOrder: 0,
})
const openAddProduct = () => {
  if (atProductLimit.value) {
    openUpgrade('product', productLimit.value!)
    return
  }
  const firstCat = categories.value[0]
  Object.assign(prodDraft, {
    categoryId: firstCat?.id ?? '',
    sectionId: firstCat?.sectionId ?? '',
    name: blankTr(),
    description: blankTr(),
    price: 0,
    image: '',
    imageHiRes: '',
    imageOriginal: '',
    imageCrop: undefined,
    imageFocalX: 50,
    imageFocalY: 50,
    // A new dish starts with its picture switched on, so the menu keeps its
    // usual look unless the owner deliberately turns the image off.
    showImage: true,
    badges: [],
    active: true,
    available: true,
    sortOrder: 0,
  })
  resetPending()
  Object.assign(prodModal, { open: true, mode: 'add', id: '' })
}
const openEditProduct = (p: Product) => {
  Object.assign(prodDraft, {
    categoryId: p.categoryId,
    sectionId: p.sectionId,
    name: { ...p.name },
    description: { ...p.description },
    price: p.price,
    image: p.image,
    imageHiRes: p.imageHiRes,
    imageOriginal: p.imageOriginal,
    imageCrop: p.imageCrop ? { ...p.imageCrop } : undefined,
    imageFocalX: p.imageFocalX,
    imageFocalY: p.imageFocalY,
    showImage: p.showImage ?? true,
    badges: [...p.badges],
    active: p.active,
    available: p.available,
    sortOrder: p.sortOrder,
  })
  resetPending()
  Object.assign(prodModal, { open: true, mode: 'edit', id: p.id })
}
// Keep section in sync with the chosen category.
watch(
  () => prodDraft.categoryId,
  (id) => {
    const c = categories.value.find((x) => x.id === id)
    if (c) prodDraft.sectionId = c.sectionId
  },
)
const toggleBadge = (b: Badge) => {
  const i = prodDraft.badges.indexOf(b)
  if (i >= 0) prodDraft.badges.splice(i, 1)
  else prodDraft.badges.push(b)
}
const submitProduct = async () => {
  if (!prodDraft.categoryId) {
    flash('Ընտրիր կատեգորիա')
    return
  }
  if (!hasName(prodDraft.name)) {
    flash('Անվանումը պարտադիր է (գոնե մեկ լեզվով)')
    return
  }
  if (!(prodDraft.price > 0)) {
    flash('Գինը պետք է լինի 0-ից մեծ')
    return
  }
  busy.value = true
  try {
    if (prodModal.mode === 'add') await productService.createProduct({ ...prodDraft })
    else await productService.updateProduct(prodModal.id, { ...prodDraft })
    resetPending()
    prodModal.open = false
    flash(t('saved'))
    await refresh().catch(() => {})
  } catch (e) {
    if (handleLimitError(e, 'product', productLimit.value)) { closeProdModal(); return }
    flash((e as Error)?.message || 'Չհաջողվեց պահպանել ապրանքը')
  } finally {
    busy.value = false
  }
}
// ── AI (Professional/Business — enforced by backend) ────────────
const aiBusy = ref(false)
// Show AI controls only on paid plans (backend also enforces this).
const aiEnabled = computed(() => ['pro', 'business'].includes(restaurant.value?.planKey ?? 'free'))
const firstFilled = (tr: { hy: string; ru: string; en: string }): 'hy' | 'ru' | 'en' | null => {
  for (const l of ['hy', 'ru', 'en'] as const) if (tr[l]?.trim()) return l
  return null
}
// Only fill languages the restaurant actually uses.
const activeLangCodes = () =>
  (['hy', 'ru', 'en'] as const).filter((l) => restaurant.value.activeLanguages.includes(l))
// Generic AI helpers — work on ANY trilingual field, so products, categories
// and sections all reuse the same logic (DRY, one source of truth).
type Tr = { hy: string; ru: string; en: string }
// Translate a field from its first filled language into the other active ones.
const aiTranslateTr = async (tr: Tr) => {
  const src = firstFilled(tr)
  if (!src) {
    flash(t('aiNeedText'))
    return
  }
  const targets = activeLangCodes().filter((l) => l !== src)
  if (!targets.length) return
  aiBusy.value = true
  try {
    const out = await aiService.translate(tr[src], src, [...targets])
    for (const l of targets) if (out[l]) tr[l] = out[l]
    flash(t('aiDone'))
  } catch (e) {
    flash((e as Error)?.message || t('aiFailed'))
  } finally {
    aiBusy.value = false
  }
}
// Generate a description (all active languages) from a name field.
const aiDescribeInto = async (nameTr: Tr, descTr: Tr) => {
  const src = firstFilled(nameTr)
  if (!src) {
    flash(t('aiNeedName'))
    return
  }
  aiBusy.value = true
  try {
    const targets = activeLangCodes()
    const out = await aiService.describe(nameTr[src], [...targets])
    for (const l of targets) if (out[l]) descTr[l] = out[l]
    flash(t('aiDone'))
  } catch (e) {
    flash((e as Error)?.message || t('aiFailed'))
  } finally {
    aiBusy.value = false
  }
}
// Product wrappers (keep the product modal's existing bindings).
const aiTranslateName = () => aiTranslateTr(prodDraft.name)
const aiTranslateDesc = () => aiTranslateTr(prodDraft.description)
const aiDescribe = () => aiDescribeInto(prodDraft.name, prodDraft.description)

// ── ordering (drag-free: up/down; persists sortOrder) ───────────
const reordering = ref(false)
async function persistOrder<T extends { id: string }>(
  ordered: T[],
  persist: (items: { id: string; sortOrder: number }[]) => Promise<void>,
) {
  reordering.value = true
  try {
    await persist(ordered.map((x, i) => ({ id: x.id, sortOrder: i })))
    await refresh().catch(() => {})
  } catch (e) {
    flash((e as Error)?.message || 'Չհաջողվեց փոխել հերթականությունը')
  } finally {
    reordering.value = false
  }
}
const swapMove = <T,>(list: T[], index: number, dir: -1 | 1): T[] | null => {
  const j = index + dir
  if (j < 0 || j >= list.length) return null
  const arr = [...list]
  ;[arr[index], arr[j]] = [arr[j], arr[index]]
  return arr
}
// Sections are the horizontal tabs, so their arrows read left/right — the
// mechanics are the same swap + persisted sortOrder as everywhere else.
const moveSection = (index: number, dir: -1 | 1) => {
  if (reordering.value) return
  const arr = swapMove(sections.value, index, dir)
  if (arr) persistOrder(arr, sectionService.reorder)
}
const moveCategory = (index: number, dir: -1 | 1) => {
  if (reordering.value) return
  const arr = swapMove(visibleCategories.value, index, dir)
  if (arr) persistOrder(arr, categoryService.reorder)
}
const moveProduct = (index: number, dir: -1 | 1) => {
  if (reordering.value) return
  const arr = swapMove(visibleProducts.value, index, dir)
  if (arr) persistOrder(arr, productService.reorder)
}

const removeProduct = (p: Product) =>
  askDelete('Ջնջե՞լ ապրանքը', `«${p.name.hy || p.name.en || p.name.ru}» ապրանքը կջնջվի։`, async () => {
    await productService.deleteProduct(p.id)
    offerUndo(trLabel(p.name), () => productService.restoreProduct(p.id))
    await refresh().catch(() => {})
  })
// Per-row in-flight state so the toggle disables + shows feedback while saving.
const availBusy = reactive(new Set<string>())
const toggleAvailable = async (p: Product) => {
  if (availBusy.has(p.id)) return
  availBusy.add(p.id)
  try {
    await productService.setAvailability(p.id, !p.available)
    await refresh().catch(() => {})
  } catch (e) {
    flash((e as Error)?.message || 'Չհաջողվեց փոխել')
  } finally {
    availBusy.delete(p.id)
  }
}

// ── image lifecycle (upload / remove + storage hygiene) ─────────
// URLs uploaded during the current editing session but not yet persisted.
// Tracking them lets us delete orphans immediately when a NEW image replaces
// an unsaved one, or when a modal is cancelled — without ever touching a file
// that's already saved (those are cleaned by the backend on the next save).
const pendingUploads = reactive(new Set<string>())
const resetPending = () => pendingUploads.clear()
// Modal cancelled → drop any unsaved uploads from storage.
const cleanupPending = () => {
  for (const u of pendingUploads) uploadService.deleteImage(u)
  pendingUploads.clear()
}
// Apply a freshly uploaded URL, deleting the previous value if it was itself an
// unsaved upload (intra-session replace → no orphan left behind).
const applyUpload = (prev: string, set: (u: string) => void, url: string) => {
  if (prev && pendingUploads.has(prev)) {
    uploadService.deleteImage(prev)
    pendingUploads.delete(prev)
  }
  set(url)
  pendingUploads.add(url)
}

// Generic: upload a file and store its hosted URL into obj[key] (sections,
// category icon/banner, etc.). Used where the field isn't literally `image`.
const onUploadInto = async (e: Event, obj: Record<string, unknown>, key: string) => {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  try {
    const { url } = await uploadService.uploadImage(file)
    applyUpload(String(obj[key] ?? ''), (u) => (obj[key] = u), url)
  } catch (err) {
    flash((err as Error)?.message || 'Չհաջողվեց վերբեռնել')
  } finally {
    input.value = ''
  }
}

// ── cropped photos: product, category desktop + mobile banner ───────────
// A product photo and both category banners go through ImageCropEditor: the
// admin frames the photo in the exact shape it is shown in (CROP_PRESETS),
// then we bake + upload the two delivered sizes and keep the original so the
// crop can be redone later. Each kind is a "slot": where its four fields
// live in which draft, its frame preset, and how to save only that photo.
type CropTargetKind = 'product' | 'category' | 'categoryMobile'
interface CropBundle {
  image: string
  hiRes: string
  original: string
  crop?: CropState
}
interface CropSlot {
  preset: CropPreset
  read: () => CropBundle
  write: (b: CropBundle) => void
  /** Id of the record being edited, '' while it is still being created. */
  editingId: () => string
  /** Partial PATCH of this photo only. */
  persist: (id: string) => Promise<void>
}
const CROP_SLOTS: Record<CropTargetKind, CropSlot> = {
  product: {
    preset: 'product',
    read: () => ({ image: prodDraft.image, hiRes: prodDraft.imageHiRes, original: prodDraft.imageOriginal, crop: prodDraft.imageCrop }),
    write: (b) => Object.assign(prodDraft, {
      image: b.image, imageHiRes: b.hiRes, imageOriginal: b.original, imageCrop: b.crop, imageFocalX: 50, imageFocalY: 50,
    }),
    editingId: () => (prodModal.mode === 'edit' ? prodModal.id : ''),
    persist: (id) => productService.updateProductImage(id, prodDraft),
  },
  category: {
    preset: 'banner',
    read: () => ({ image: catDraft.image, hiRes: catDraft.imageHiRes, original: catDraft.imageOriginal, crop: catDraft.imageCrop }),
    write: (b) => Object.assign(catDraft, {
      image: b.image, imageHiRes: b.hiRes, imageOriginal: b.original, imageCrop: b.crop, imageFocalX: 50, imageFocalY: 50,
    }),
    editingId: () => (catModal.mode === 'edit' ? catModal.id : ''),
    persist: (id) => categoryService.updateCategoryImage(id, catDraft, 'desktop'),
  },
  categoryMobile: {
    preset: 'mobileBanner',
    read: () => ({ image: catDraft.mobileImage, hiRes: catDraft.mobileImageHiRes, original: catDraft.mobileImageOriginal, crop: catDraft.mobileImageCrop }),
    write: (b) => Object.assign(catDraft, {
      mobileImage: b.image, mobileImageHiRes: b.hiRes, mobileImageOriginal: b.original, mobileImageCrop: b.crop,
    }),
    editingId: () => (catModal.mode === 'edit' ? catModal.id : ''),
    persist: (id) => categoryService.updateCategoryImage(id, catDraft, 'mobile'),
  },
}
const EMPTY_BUNDLE: CropBundle = { image: '', hiRes: '', original: '', crop: undefined }
const bundleUrls = (b: CropBundle) => [b.image, b.hiRes, b.original].filter(Boolean)

const cropEditor = reactive<{ open: boolean; kind: CropTargetKind | null; file: File | null; initialCrop?: CropState }>(
  { open: false, kind: null, file: null, initialCrop: undefined },
)
const openCropEditor = (kind: CropTargetKind, file: File, initialCrop?: CropState) => {
  Object.assign(cropEditor, { open: true, kind, file, initialCrop })
}
const closeCropEditor = () => {
  Object.assign(cropEditor, { open: false, kind: null, file: null, initialCrop: undefined })
}

// File input → open the crop editor instead of uploading straight away.
// A new photo starts with a fresh framing (the old crop belongs to the old photo).
const onCropPick = (kind: CropTargetKind, e: Event) => {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = '' // allow re-selecting the same file
  if (file) openCropEditor(kind, file)
}

// Re-open the editor on an already-cropped photo — fetches the kept original
// back into a File so it can be reframed from scratch. Photos saved before
// originals were kept fall back to the delivered copy.
const cropRefetching = ref(false)
const editExistingCrop = async (kind: CropTargetKind) => {
  const current = CROP_SLOTS[kind].read()
  const sourceUrl = current.original || current.image
  if (!sourceUrl) return
  cropRefetching.value = true
  try {
    const blob = await $fetch<Blob>(sourceUrl, { responseType: 'blob' })
    openCropEditor(kind, new File([blob], 'photo.jpg', { type: blob.type || 'image/jpeg' }), current.crop)
  } catch {
    flash('Չհաջողվեց բացել բնօրինակը')
  } finally {
    cropRefetching.value = false
  }
}

// Drop uploads that were never saved; saved ones are the backend's to delete.
const discardIfPending = (urls: string[]) => {
  for (const u of urls) {
    if (pendingUploads.has(u)) {
      pendingUploads.delete(u)
      uploadService.deleteImage(u)
    }
  }
}

// Save one photo right away when its record already exists — "Apply" and
// "Remove" otherwise looked final while the menu kept the old picture until
// the form's own Save. A record still being created saves it with the form.
// The backend deletes the storage objects the PATCH replaces.
const persistSlot = async (kind: CropTargetKind, fresh: string[]) => {
  const slot = CROP_SLOTS[kind]
  const id = slot.editingId()
  if (!id) return false
  await slot.persist(id)
  for (const u of fresh) pendingUploads.delete(u) // saved → not Cancel's to delete
  refresh().catch(() => {})
  return true
}

// Crop editor confirmed → upload the baked sizes + the original into the slot.
// Focal point stays centred: the photo is already framed in its display shape.
const onCropSave = async (payload: { hiRes: Blob; stdRes: Blob; preview: string; crop: CropState }) => {
  const kind = cropEditor.kind
  const file = cropEditor.file
  if (!kind || !file) return
  const slot = CROP_SLOTS[kind]
  try {
    const { hiResUrl, stdResUrl, originalUrl } = await uploadService.uploadMenuImage(file, payload.hiRes, payload.stdRes)
    const fresh = [stdResUrl, hiResUrl, originalUrl]
    discardIfPending(bundleUrls(slot.read())) // an unsaved earlier attempt
    slot.write({ image: stdResUrl, hiRes: hiResUrl, original: originalUrl, crop: payload.crop })
    for (const u of fresh) pendingUploads.add(u)
    closeCropEditor()
    if (await persistSlot(kind, fresh)) flash(t('imageSaved'))
  } catch (err) {
    flash((err as Error)?.message || 'Չհաջողվեց վերբեռնել')
  }
}

// Restaurant logo upload (same pipeline: file → hosted URL → restaurant.logo).
const uploadingLogo = ref(false)
const onLogoUpload = async (e: Event) => {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  uploadingLogo.value = true
  try {
    const { url } = await uploadService.uploadImage(file)
    applyUpload(restaurant.value.logo, (u) => (restaurant.value.logo = u), url)
  } catch {
    flash('Չհաջողվեց վերբեռնել լոգոն')
  } finally {
    uploadingLogo.value = false
    input.value = '' // allow re-selecting the same file
  }
}

// Restaurant cover-image upload (same pipeline as the logo). Only Opaline's
// hero currently reads this field; other themes ignore it, so the control is
// shown in the template only while Opaline is the active design.
const uploadingCover = ref(false)
/** Designs whose home-screen hero shows restaurant.coverImage. */
const COVER_THEMES: readonly string[] = ['opaline', 'maison', 'noir']
const onCoverUpload = async (e: Event) => {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  uploadingCover.value = true
  try {
    const { url } = await uploadService.uploadImage(file)
    applyUpload(restaurant.value.coverImage, (u) => (restaurant.value.coverImage = u), url)
  } catch {
    flash('Չհաջողվեց վերբեռնել ֆոնը')
  } finally {
    uploadingCover.value = false
    input.value = '' // allow re-selecting the same file
  }
}

// Remove an image with a confirmation dialog. If the removed URL was an unsaved
// upload → delete it from storage now; if it was already saved → clearing the
// field + `persist` (or the modal's Save) lets the backend delete it. `persist`
// is used for logo/cover (they save immediately, outside a modal).
const removeImage = (
  get: () => string,
  set: (u: string) => void,
  persist?: () => Promise<unknown> | void,
) => {
  const url = get()
  if (!url) return
  askDelete(t('removeImageTitle'), t('removeImageMsg'), async () => {
    set('')
    pendingUploads.delete(url)
    // Delete from storage immediately (scoped backend endpoint).
    await uploadService.deleteImage(url)
    // Logo/cover live outside a modal → persist the cleared field right away.
    if (persist) await persist()
  })
}

// Remove a product/category photo produced by the crop editor: unlike
// removeImage (single field), this clears the whole bundle (std/hi-res/
// original URLs + crop + focal point) and deletes all three storage
// objects, so nothing stale gets resent to the backend on the next save.
const removeCroppedImage = (kind: CropTargetKind) => {
  const slot = CROP_SLOTS[kind]
  const urls = bundleUrls(slot.read())
  if (!urls.length) return
  askDelete(t('removeImageTitle'), t('removeImageMsg'), async () => {
    slot.write(EMPTY_BUNDLE)
    discardIfPending(urls)
    // Saved record → clear it now (the backend deletes the files). A new one
    // simply has nothing saved yet.
    if (await persistSlot(kind, [])) flash(t('imageRemoved'))
  })
}

// Modal close via CANCEL → drop unsaved uploads from storage. (On successful
// save we call resetPending() instead, so kept images survive.)
const closeCatModal = () => { cleanupPending(); catModal.open = false }
const closeSecModal = () => { cleanupPending(); secModal.open = false }
const closeProdModal = () => { cleanupPending(); prodModal.open = false }
const resolving = ref(false)
const onResolve = async (target: { image: string }) => {
  if (!target.image.trim()) return
  resolving.value = true
  try {
    const { url } = await uploadService.resolveImage(target.image)
    target.image = url
  } catch {
    flash('Չհաջողվեց բացել հղումը')
  } finally {
    resolving.value = false
  }
}

// ── theme + settings actions ───────────────────────────────────
// Starter is locked to the design the super-admin assigned; only paid plans
// can switch. (Backend enforces this too.)
const chooseTheme = async (id: string) => {
  if (!isPaidPlan.value && id !== restaurant.value.themeId) {
    openUpgradeRequest()
    return
  }
  busy.value = true
  try {
    await restaurantService.setTheme(restaurant.value.id, id as ThemeId)
    restaurant.value.themeId = id as ThemeId // reflect immediately in the admin
    flash('Թեման պահպանվեց')
  } catch (e) {
    if ((e as Error)?.message === 'PLAN_LIMIT_REACHED') { openUpgradeRequest(); return }
    flash((e as Error)?.message || 'Չհաջողվեց փոխել թեման')
  } finally {
    busy.value = false
  }
}
const fmt = (n: number) => n.toLocaleString('hy-AM')
const LANGS: { code: LangCode; label: string }[] = [
  { code: 'hy', label: 'Հայերեն' },
  { code: 'en', label: 'English' },
  { code: 'ru', label: 'Русский' },
]

// Per-language metadata for the multilingual editors. All translated inputs
// iterate `formLangs` so disabling a language in Settings removes its fields
// everywhere in the admin (tagline, sections, categories, products).
type LangPh = 'tagline' | 'secName' | 'catName' | 'catDesc' | 'prodName' | 'prodDesc'
const LANG_META: Record<LangCode, { code: LangCode; tag: string; ph: Record<LangPh, string> }> = {
  hy: {
    code: 'hy', tag: '🇦🇲 Հայ',
    ph: {
      tagline: 'Tagline (HY)',
      secName: 'Բաժնի անվանումը հայերեն',
      catName: 'Անվանումը հայերեն',
      catDesc: 'Կարճ նկարագրություն հայերեն',
      prodName: 'Ուտեստի անվանումը հայերեն',
      prodDesc: 'Բաղադրություն / նկարագրություն հայերեն',
    },
  },
  ru: {
    code: 'ru', tag: '🇷🇺 Рус',
    ph: {
      tagline: 'Tagline (RU)',
      secName: 'Название раздела по-русски',
      catName: 'Название по-русски',
      catDesc: 'Краткое описание по-русски',
      prodName: 'Название блюда по-русски',
      prodDesc: 'Состав / описание по-русски',
    },
  },
  en: {
    code: 'en', tag: '🇬🇧 Eng',
    ph: {
      tagline: 'Tagline (EN)',
      secName: 'Section name in English',
      catName: 'Name in English',
      catDesc: 'Short description in English',
      prodName: 'Dish name in English',
      prodDesc: 'Ingredients / description in English',
    },
  },
}
// Enabled languages in canonical display order (hy → ru → en).
const formLangs = computed(() =>
  (['hy', 'ru', 'en'] as LangCode[])
    .filter((c) => restaurant.value.activeLanguages.includes(c))
    .map((c) => LANG_META[c]),
)
// Language name shown inside a field label, in the admin's current language.
const LANG_KEY = { hy: 'langHy', ru: 'langRu', en: 'langEn' } as const
const langLabel = (c: LangCode) => t(LANG_KEY[c])
const toggleLang = (code: LangCode) => {
  const langs = restaurant.value.activeLanguages
  if (langs.includes(code)) {
    if (langs.length === 1) return // always keep at least one language
    restaurant.value.activeLanguages = langs.filter((l) => l !== code)
    // If we removed the default, reassign it to the first remaining language.
    if (restaurant.value.defaultLanguage === code) {
      restaurant.value.defaultLanguage = restaurant.value.activeLanguages[0]
    }
  } else {
    // Preserve canonical hy/en/ru order when re-adding.
    const order: LangCode[] = ['hy', 'en', 'ru']
    restaurant.value.activeLanguages = order.filter(
      (l) => l === code || langs.includes(l),
    )
  }
}
const copyLink = async () => {
  try {
    await navigator.clipboard.writeText(publicUrl.value)
    flash('Հղումը պատճենված է')
  } catch {
    flash('Չհաջողվեց պատճենել')
  }
}
// Wrap a save action with busy state + error surfacing.
const withBusy = async (fn: () => Promise<unknown>, ok = 'Պահպանված է') => {
  busy.value = true
  try {
    await fn()
    flash(ok)
  } catch (e) {
    flash((e as Error)?.message || 'Չհաջողվեց պահպանել')
  } finally {
    busy.value = false
  }
}
const saveRestaurant = () => withBusy(() => rs.saveRestaurant({ ...restaurant.value }))
</script>

<template>
  <!-- Login gate (real-API mode only) -->
  <div v-if="needsLogin" class="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/95 px-4">
    <form class="w-full max-w-sm rounded-2xl bg-white p-7 shadow-xl" @submit.prevent="doLogin">
      <p class="text-lg font-bold text-slate-900">Admin մուտք</p>
      <p class="mt-1 text-xs text-slate-500">Մուտք գործիր՝ ապրանքները կառավարելու համար</p>
      <label class="mt-5 block text-xs font-semibold text-slate-600">Email</label>
      <input
        v-model="login.email"
        type="email"
        autocomplete="username"
        required
        class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
        placeholder="owner@test.test"
      />
      <label class="mt-3 block text-xs font-semibold text-slate-600">Գաղտնաբառ</label>
      <div class="relative mt-1">
        <input
          v-model="login.password"
          :type="showPassword ? 'text' : 'password'"
          autocomplete="current-password"
          required
          class="w-full rounded-lg border border-slate-300 py-2 pl-3 pr-11 text-sm focus:border-slate-900 focus:outline-none"
          placeholder="••••••••"
        />
        <button
          type="button"
          class="absolute inset-y-0 right-0 grid w-11 place-items-center text-slate-400 transition hover:text-slate-700"
          :aria-label="showPassword ? 'Թաքցնել գաղտնաբառը' : 'Ցույց տալ գաղտնաբառը'"
          :aria-pressed="showPassword"
          tabindex="-1"
          @click="showPassword = !showPassword"
        >
          <svg v-if="showPassword" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 3l18 18" />
            <path d="M10.6 10.6a2 2 0 002.8 2.8" />
            <path d="M9.4 5.2A9.5 9.5 0 0112 5c5 0 9 4.5 9 7a11 11 0 01-2.4 3.5M6.5 6.6C4.2 8 2.7 10.2 2.7 12c0 2.5 4 7 9.3 7 1.3 0 2.5-.3 3.6-.7" />
          </svg>
          <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M2.7 12S6.7 5 12 5s9.3 7 9.3 7-4 7-9.3 7-9.3-7-9.3-7Z" />
            <circle cx="12" cy="12" r="2.6" />
          </svg>
        </button>
      </div>
      <p v-if="loginError" class="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">{{ loginError }}</p>
      <button
        type="submit"
        :disabled="loggingIn"
        class="mt-5 w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
      >
        {{ loggingIn ? 'Մուտք...' : 'Մուտք' }}
      </button>
    </form>
  </div>

  <!-- Loading gate: never paint a stale/seed tenant -->
  <div v-else-if="!pageReady" class="flex min-h-screen items-center justify-center bg-slate-100">
    <div class="flex flex-col items-center gap-3 text-slate-400">
      <span class="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-slate-900"></span>
      <p class="text-sm">Բեռնվում է…</p>
    </div>
  </div>

  <div v-else class="min-h-screen bg-slate-100 text-slate-800">
    <!-- Top header -->
    <header class="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
      <div class="flex items-center gap-3">
        <button class="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden" @click="sidebarOpen = !sidebarOpen">☰</button>
        <div>
          <p class="text-sm font-bold text-slate-900">{{ isSuperAdmin ? 'Menus.am' : restaurant.name }}</p>
          <p class="text-xs text-slate-500">{{ isSuperAdmin ? 'SUPER ADMIN' : t('adminSubtitle') }}</p>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <span v-if="busy" class="text-xs text-slate-400">…</span>
        <!-- Admin UI language switcher -->
        <div class="flex overflow-hidden rounded-lg ring-1 ring-slate-200">
          <button
            v-for="l in adminLangs"
            :key="l.code"
            class="px-2.5 py-1.5 text-[11px] font-bold transition"
            :class="adminLang === l.code ? 'bg-slate-900 text-white' : 'bg-white text-slate-500 hover:bg-slate-100'"
            @click="setAdminLang(l.code)"
          >{{ l.label }}</button>
        </div>
        <NuxtLink v-if="!isSuperAdmin" :to="`/${restaurant.slug}`" target="_blank" class="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700">
          {{ t('viewMenu') }} ↗
        </NuxtLink>
        <button
          v-if="auth.isAuthenticated"
          class="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
          @click="doLogout"
        >
          {{ t('logout') }}
        </button>
      </div>
    </header>

    <div class="mx-auto flex max-w-7xl">
      <!-- Sidebar -->
      <aside
        class="fixed inset-y-0 left-0 z-40 w-60 transform border-r border-slate-200 bg-white pt-16 transition-transform lg:static lg:translate-x-0 lg:pt-0"
        :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full'"
      >
        <nav class="flex flex-col gap-0.5 p-3">
          <button
            v-for="n in navItems"
            :key="n.id"
            class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition"
            :class="active === n.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'"
            @click="active = n.id; sidebarOpen = false"
          >
            <span class="w-5 text-center" aria-hidden="true">{{ n.icon }}</span>
            {{ t(n.key) }}
          </button>
        </nav>
      </aside>
      <div v-if="sidebarOpen" class="fixed inset-0 z-30 bg-black/30 lg:hidden" @click="sidebarOpen = false" />

      <!-- Main -->
      <main class="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <!-- Subscription needs attention — on every page except the dashboard (it has the card) -->
        <div
          v-if="!isSuperAdmin && subBanner && active !== 'dashboard'"
          class="mb-5 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium"
          :class="subBanner.expired ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-amber-200 bg-amber-50 text-amber-900'"
          role="status"
        >
          <span aria-hidden="true">{{ subBanner.expired ? '⛔' : '⏳' }}</span>
          <span>{{ subBanner.text }}</span>
        </div>
        <!-- Free trial's last week — on every page except the dashboard (it has the card) -->
        <div
          v-if="trialBanner && !trialLocked && active !== 'dashboard'"
          class="mb-5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
          role="status"
        >
          <span aria-hidden="true">⏳</span>
          <span class="flex-1">{{ trialBanner }}</span>
          <button type="button" class="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700" @click="openUpgradeRequest()">{{ t('trialChoosePlan') }}</button>
        </div>

        <!-- Free trial over and unpaid: the admin is read-only (the public menu keeps working) -->
        <section v-if="trialLocked" class="mx-auto max-w-xl py-6 sm:py-12" aria-labelledby="trial-lock-title">
          <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div class="bg-gradient-to-br from-indigo-600 to-violet-600 px-6 py-7 text-white">
              <p class="text-3xl" aria-hidden="true">⏳</p>
              <h1 id="trial-lock-title" class="mt-3 text-xl font-bold">{{ t('trialLockTitle') }}</h1>
              <p class="mt-1.5 text-sm text-indigo-100">{{ t('trialLockSub').replace('{days}', String(TRIAL_DAYS)) }}</p>
            </div>
            <div class="space-y-4 px-6 py-6">
              <p class="flex items-start gap-2.5 rounded-xl bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800">
                <span aria-hidden="true">✅</span>
                <span>{{ t('trialLockMenuLive') }}</span>
              </p>
              <p class="text-sm leading-relaxed text-slate-600">{{ t('trialLockBody') }}</p>
              <div class="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  class="flex-1 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
                  @click="openUpgradeRequest()"
                >{{ t('trialChoosePlan') }}</button>
                <a :href="`tel:${CONTACT_PHONE_TEL}`" class="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-center text-sm font-semibold text-slate-800 transition hover:bg-slate-50">📞 {{ CONTACT_PHONE }}</a>
              </div>
              <a :href="CONTACT_TELEGRAM_URL" target="_blank" rel="noopener" class="block text-center text-xs font-semibold text-indigo-600 hover:underline">Telegram</a>
            </div>
          </div>
        </section>

        <template v-if="!trialLocked">
        <!-- SUPER_ADMIN · RESTAURANTS -->
        <section v-if="active === 'restaurants'" class="space-y-6">
          <div>
            <h1 class="text-xl font-bold text-slate-900">{{ t('restaurants') }}</h1>
            <p class="mt-1 text-sm text-slate-500">{{ t('restaurantsHint') }}</p>
          </div>

          <!-- Create form -->
          <div class="max-w-2xl rounded-xl border border-slate-200 bg-white p-5">
            <h2 class="text-sm font-semibold text-slate-900">{{ t('addRestaurant') }}</h2>
            <div class="mt-4 grid gap-4 sm:grid-cols-2">
              <label class="block">
                <span class="text-xs font-medium text-slate-600">{{ t('name') }}</span>
                <input v-model="saForm.name" type="text" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" :placeholder="t('namePlaceholder')" />
              </label>
              <label class="block">
                <span class="text-xs font-medium text-slate-600">{{ t('slug') }}</span>
                <input v-model="saForm.slug" type="text" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="my-cafe" />
              </label>
              <label class="block">
                <span class="text-xs font-medium text-slate-600">{{ t('theme') }}</span>
                <select v-model="saForm.themeKey" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                  <option v-for="th in themes" :key="th.id" :value="th.id">{{ th.name }}</option>
                </select>
              </label>
              <label class="block">
                <span class="text-xs font-medium text-slate-600">{{ t('defaultLang') }}</span>
                <select v-model="saForm.defaultLang" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                  <option value="hy">Հայերեն</option>
                  <option value="ru">Русский</option>
                  <option value="en">English</option>
                </select>
              </label>
              <label class="block">
                <span class="text-xs font-medium text-slate-600">{{ t('ownerEmail') }} <span class="text-slate-400">({{ t('optional') }})</span></span>
                <input v-model="saForm.ownerEmail" type="email" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="owner@my-cafe.test" />
              </label>
              <label class="block">
                <span class="text-xs font-medium text-slate-600">{{ t('ownerPassword') }} <span class="text-slate-400">({{ t('optional') }})</span></span>
                <input v-model="saForm.ownerPassword" type="text" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="password123" />
              </label>
            </div>
            <p v-if="saError" class="mt-3 text-sm text-rose-600">{{ saError }}</p>
            <button
              class="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
              :disabled="saCreating"
              @click="createRestaurant"
            >
              <span v-if="saCreating" class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              {{ saCreating ? t('creating') : t('addRestaurant') }}
            </button>

            <div v-if="saResult" class="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm">
              <p class="font-semibold text-emerald-800">{{ t('restaurantCreated') }}</p>
              <p class="mt-1 text-emerald-700">{{ t('publicUrl') }}: <code>/{{ saResult.slug }}</code></p>
              <p class="text-emerald-700">{{ t('ownerLogin') }}: <code>{{ saResult.email }}</code> / <code>{{ saResult.password }}</code></p>
            </div>
          </div>

          <!-- List -->
          <div class="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table class="w-full min-w-[1320px] text-left text-sm">
              <thead class="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th class="px-4 py-3">{{ t('name') }}</th>
                  <th class="px-4 py-3">{{ t('slug') }}</th>
                  <th class="px-4 py-3">{{ t('theme') }}</th>
                  <th class="px-4 py-3">{{ t('plan') }}</th>
                  <th class="px-4 py-3">{{ t('payment') }}</th>
                  <th class="px-4 py-3">{{ t('addressLabel') }}</th>
                  <th class="px-4 py-3">{{ t('phone') }}</th>
                  <th class="px-4 py-3">{{ t('ownerLogin') }}</th>
                  <th class="px-4 py-3 text-center">{{ t('sectionsCount') }}</th>
                  <th class="px-4 py-3 text-center">{{ t('categoriesCount') }}</th>
                  <th class="px-4 py-3 text-center">{{ t('productsCount') }}</th>
                  <th class="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr v-for="r in saRestaurants" :key="r.id" :class="{ 'bg-amber-50/50': !r.isActive }">
                  <td class="px-4 py-3 font-medium text-slate-900">
                    <span :class="{ 'text-slate-500': !r.isActive }">{{ r.name }}</span>
                    <span
                      v-if="!r.isActive"
                      class="mt-1 flex w-fit items-center gap-1 whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800"
                    >⏸ {{ t('inactiveBadge') }}</span>
                  </td>
                  <td class="px-4 py-3 text-slate-500"><code>{{ r.slug }}</code></td>
                  <td class="px-4 py-3 capitalize text-slate-600">{{ r.themeKey || '—' }}</td>
                  <td class="px-4 py-3">
                    <span
                      class="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold"
                      :class="r.planKey === 'business' ? 'bg-amber-100 text-amber-700' : r.planKey === 'pro' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'"
                    >{{ r.planKey === 'pro' ? 'Professional' : r.planKey === 'business' ? 'Business' : 'Starter' }}</span>
                    <span
                      v-if="saTrial(r)"
                      class="mt-1 flex w-fit items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold"
                      :class="saTrial(r)!.state === 'expired' ? 'bg-rose-100 text-rose-700' : saTrial(r)!.state === 'soon' ? 'bg-amber-100 text-amber-800' : 'bg-sky-100 text-sky-700'"
                    >{{ saTrial(r)!.state === 'expired' ? t('trialSaExpired') : t('trialSaUntil') }} {{ saTrial(r)!.day }}</span>
                  </td>
                  <td class="px-4 py-3">
                    <button
                      type="button"
                      class="group -mx-2 -my-1 inline-flex flex-col items-start rounded-lg px-2 py-1 text-left transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500"
                      :title="t('paymentMark')"
                      @click="saPayment = r"
                    >
                      <template v-if="r.payment">
                        <span class="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium" :class="paymentInfo(r).tone.text">
                          <span class="h-2 w-2 shrink-0 rounded-full" :class="paymentInfo(r).tone.dot" aria-hidden="true" />
                          {{ t('paymentUntil') }} {{ displayDay(r.payment.paidUntil) }}
                        </span>
                        <span class="whitespace-nowrap pl-3.5 text-xs" :class="paymentInfo(r).tone === PAY_TONE.expired ? 'text-rose-500' : 'text-slate-400'">{{ paymentInfo(r).note }}</span>
                      </template>
                      <span
                        v-else
                        class="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-dashed border-slate-300 px-2.5 py-0.5 text-xs font-medium text-slate-500 transition group-hover:border-slate-500 group-hover:text-slate-800"
                      >+ {{ t('paymentMark') }}</span>
                    </button>
                  </td>
                  <td class="px-4 py-3 max-w-[14rem] truncate text-slate-600" :title="r.address || ''">{{ r.address || '—' }}</td>
                  <td class="px-4 py-3 whitespace-nowrap text-slate-600">{{ r.phone || '—' }}</td>
                  <td class="px-4 py-3 whitespace-nowrap text-slate-600">{{ r.ownerEmail || '—' }}</td>
                  <td class="px-4 py-3 text-center text-slate-600">{{ r.sections }}</td>
                  <td class="px-4 py-3 text-center text-slate-600">{{ r.categories }}</td>
                  <td class="px-4 py-3 text-center text-slate-600">{{ r.products }}</td>
                  <td class="px-4 py-3 text-right">
                    <div class="flex items-center justify-end gap-3">
                      <a :href="`/${r.slug}`" target="_blank" class="whitespace-nowrap text-sm font-medium text-slate-500 hover:text-slate-900 hover:underline">{{ t('view') }} ↗</a>
                      <button
                        v-if="r.isActive"
                        type="button"
                        class="whitespace-nowrap text-sm font-medium text-amber-600 hover:text-amber-700"
                        @click="toggleRestaurantActive(r)"
                      >{{ t('deactivate') }}</button>
                      <button
                        v-else
                        type="button"
                        class="whitespace-nowrap rounded-md bg-emerald-600 px-2.5 py-1 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        :disabled="saToggling === r.id"
                        @click="toggleRestaurantActive(r)"
                      >{{ t('activate') }}</button>
                      <button class="text-sm font-medium text-slate-600 hover:text-slate-900" @click="openEditRestaurant(r)">{{ t('edit') }}</button>
                      <button class="text-sm font-medium text-rose-600 hover:text-rose-700" @click="removeRestaurant(r)">{{ t('delete') }}</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!saRestaurants.length">
                  <td colspan="12" class="px-4 py-8 text-center text-slate-400">{{ t('noRestaurants') }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- DASHBOARD -->
        <section v-if="active === 'dashboard'" class="space-y-6">
          <h1 class="text-xl font-bold text-slate-900">{{ t('dashboard') }}</h1>
          <!-- Current plan + usage -->
          <div class="rounded-xl border border-slate-200 bg-white p-5">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-center gap-3">
                <p class="text-xs text-slate-500">{{ t('plan') }}</p>
                <span
                  class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold"
                  :class="isPaidPlan ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white' : 'bg-slate-100 text-slate-700'"
                >
                  <span v-if="isPaidPlan">★</span>{{ planName }}
                </span>
                <span v-if="sub" class="rounded-full px-2.5 py-1 text-xs font-semibold" :class="sub.tone.pill">{{ sub.label }}</span>
                <span v-if="trial" class="rounded-full px-2.5 py-1 text-xs font-semibold" :class="trial.tone.pill">{{ t('trialBadge') }}</span>
              </div>
              <button
                v-if="trial"
                type="button"
                class="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700"
                @click="openUpgradeRequest()"
              >{{ t('trialChoosePlan') }}</button>
              <button
                v-else-if="!isPaidPlan"
                type="button"
                class="text-sm font-semibold text-indigo-600 hover:underline"
                @click="openUpgradeRequest()"
              >{{ t('limitUpgradeCta') }}</button>
            </div>

            <!-- Subscription period -->
            <div v-if="sub" class="mt-4 border-t border-slate-100 pt-4">
              <div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
                <p class="text-sm text-slate-500">
                  {{ t('subPaidUntil') }}
                  <span class="ml-1 text-xl font-bold tabular-nums" :class="sub.tone.text">{{ displayDay(sub.paidUntil) }}</span>
                </p>
                <p v-if="sub.note" class="text-sm font-semibold" :class="sub.tone.text">{{ sub.note }}</p>
              </div>
              <div
                class="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                :aria-valuenow="sub.progress"
                aria-valuemin="0"
                aria-valuemax="100"
              >
                <div class="h-full rounded-full transition-all" :class="sub.tone.bar" :style="{ width: sub.progress + '%' }" />
              </div>
              <div class="mt-1.5 flex justify-between text-xs tabular-nums text-slate-400">
                <span>{{ displayDay(sub.paidAt) }}</span>
                <span>{{ displayDay(sub.paidUntil) }}</span>
              </div>
              <p
                v-if="subBanner"
                class="mt-3 rounded-lg px-3 py-2 text-sm font-medium"
                :class="subBanner.expired ? 'bg-rose-50 text-rose-800' : 'bg-amber-50 text-amber-900'"
              >{{ subBanner.text }}</p>
            </div>
            <!-- Free trial period -->
            <div v-else-if="trial" class="mt-4 border-t border-slate-100 pt-4">
              <div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
                <p class="text-sm text-slate-500">
                  {{ t('trialUntil') }}
                  <span class="ml-1 text-xl font-bold tabular-nums" :class="trial.tone.text">{{ displayDay(trial.endsDay) }}</span>
                </p>
                <p class="text-sm font-semibold" :class="trial.tone.text">{{ trial.note }}</p>
              </div>
              <div
                class="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                :aria-valuenow="trial.progress"
                aria-valuemin="0"
                aria-valuemax="100"
              >
                <div class="h-full rounded-full transition-all" :class="trial.tone.bar" :style="{ width: trial.progress + '%' }" />
              </div>
              <div class="mt-1.5 flex justify-between text-xs tabular-nums text-slate-400">
                <span>{{ displayDay(trial.startDay) }}</span>
                <span>{{ displayDay(trial.endsDay) }}</span>
              </div>
              <p class="mt-3 rounded-lg px-3 py-2 text-sm" :class="trial.state === 'soon' ? 'bg-amber-50 font-medium text-amber-900' : 'bg-indigo-50 text-indigo-900'">
                {{ trial.state === 'soon' ? trialBanner : t('trialInfo').replace('{days}', String(TRIAL_DAYS)) }}
              </p>
            </div>
            <p v-else-if="isPaidPlan" class="mt-3 text-sm text-slate-400">{{ t('subNoPayment') }}</p>

            <!-- Usage bars only where the plan caps apply (Starter). -->
            <div v-if="productLimit != null || categoryLimit != null" class="mt-4 grid gap-4 sm:grid-cols-2">
              <div v-if="productLimit != null">
                <div class="flex justify-between text-xs font-medium text-slate-500">
                  <span>{{ t('products') }}</span>
                  <span :class="atProductLimit ? 'text-amber-600' : ''">{{ products.length }} / {{ productLimit }}</span>
                </div>
                <div class="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div class="h-full rounded-full transition-all" :class="atProductLimit ? 'bg-amber-500' : 'bg-indigo-500'" :style="{ width: Math.min(100, (products.length / productLimit) * 100) + '%' }" />
                </div>
              </div>
              <div v-if="categoryLimit != null">
                <div class="flex justify-between text-xs font-medium text-slate-500">
                  <span>{{ t('categoriesCount') }}</span>
                  <span :class="atCategoryLimit ? 'text-amber-600' : ''">{{ categories.length }} / {{ categoryLimit }}</span>
                </div>
                <div class="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div class="h-full rounded-full transition-all" :class="atCategoryLimit ? 'bg-amber-500' : 'bg-indigo-500'" :style="{ width: Math.min(100, (categories.length / categoryLimit) * 100) + '%' }" />
                </div>
              </div>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div class="rounded-xl border border-slate-200 bg-white p-4">
              <p class="text-xs text-slate-500">{{ t('totalProducts') }}</p>
              <p class="mt-1 text-2xl font-bold text-slate-900">
                {{ stats.products }}<span v-if="productLimit != null" class="text-base font-semibold" :class="atProductLimit ? 'text-amber-600' : 'text-slate-400'"> / {{ productLimit }}</span>
              </p>
            </div>
            <div class="rounded-xl border border-slate-200 bg-white p-4">
              <p class="text-xs text-slate-500">{{ t('categoriesCount') }}</p>
              <p class="mt-1 text-2xl font-bold text-slate-900">
                {{ stats.categories }}<span v-if="categoryLimit != null" class="text-base font-semibold" :class="atCategoryLimit ? 'text-amber-600' : 'text-slate-400'"> / {{ categoryLimit }}</span>
              </p>
            </div>
            <div class="rounded-xl border border-slate-200 bg-white p-4">
              <p class="text-xs text-slate-500">{{ t('available') }}</p>
              <p class="mt-1 text-2xl font-bold text-emerald-600">{{ stats.active }}</p>
            </div>
            <div class="rounded-xl border border-slate-200 bg-white p-4">
              <p class="text-xs text-slate-500">{{ t('activeTheme') }}</p>
              <p class="mt-1 text-2xl font-bold capitalize text-slate-900">{{ restaurant.themeId }}</p>
            </div>
          </div>

          <div class="rounded-xl border border-slate-200 bg-white p-4">
            <p class="text-xs text-slate-500">{{ t('qrMenuLink') }}</p>
            <div class="mt-1 flex items-center gap-3">
              <code class="truncate text-sm text-slate-800">{{ publicUrl }}</code>
              <button class="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold hover:bg-slate-200" @click="copyLink">{{ t('copy') }}</button>
            </div>
          </div>
          <div>
            <p class="mb-2 text-sm font-semibold text-slate-700">{{ t('quickActions') }}</p>
            <div class="flex flex-wrap gap-2">
              <button class="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700" @click="active = 'products'; openAddProduct()">{{ t('addProduct') }}</button>
              <button class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-50" @click="active = 'menu'; openAddCategory()">{{ t('addCategory') }}</button>
              <button class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-50" @click="active = 'design'">{{ t('changeTheme') }}</button>
            </div>
          </div>
        </section>

        <!-- RESTAURANT INFO -->
        <section v-else-if="active === 'restaurant'" class="max-w-2xl space-y-5">
          <h1 class="text-xl font-bold text-slate-900">{{ t('restaurantInfo') }}</h1>
          <div class="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
            <!-- Logo -->
            <div>
              <span class="lbl">Լոգո</span>
              <div class="mt-1.5 flex items-start gap-4">
                <div class="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                  <img v-if="restaurant.logo" :src="restaurant.logo" alt="logo" class="h-full w-full object-cover" />
                  <span v-else class="text-xl font-bold text-slate-300">{{ (restaurant.name || '?').charAt(0) }}</span>
                </div>
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <label class="cursor-pointer rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50" :class="uploadingLogo && 'pointer-events-none opacity-60'">
                      {{ uploadingLogo ? t('saving') : (restaurant.logo ? 'Փոխել լոգոն' : 'Վերբեռնել լոգո') }}
                      <input type="file" accept="image/*" class="hidden" @change="onLogoUpload" />
                    </label>
                    <button v-if="restaurant.logo" type="button" class="rounded-lg px-2.5 py-2 text-xs font-medium text-rose-600 transition hover:bg-rose-50" @click="removeImage(() => restaurant.logo, (u) => (restaurant.logo = u), saveRestaurant)">Հեռացնել</button>
                  </div>
                  <p class="mt-2 text-[11px] leading-relaxed text-slate-400">Ձեր հաստատության լոգոն՝ երևում է մենյուի վերևում։ Լավագույն արդյունքի համար՝ քառակուսի PNG կամ JPG, առնվազն 200×200։</p>
                </div>
              </div>
            </div>

            <!-- The cover photo is read by the heroes in COVER_THEMES (useBrand().cover):
                 Opaline puts it behind the name, Maison and Noir beside it (and
                 fall back to the first dish photo when it's empty). Other
                 designs ignore it, so the control is offered only for these. -->
            <div v-if="COVER_THEMES.includes(restaurant.themeId)">
              <span class="lbl">{{ t('coverImage') }}</span>
              <div class="mt-1.5 flex items-start gap-4">
                <div class="grid h-16 w-28 shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                  <img v-if="restaurant.coverImage" :src="restaurant.coverImage" alt="cover" class="h-full w-full object-cover" />
                  <span v-else class="text-xl text-slate-300">🖼️</span>
                </div>
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <label class="cursor-pointer rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50" :class="uploadingCover && 'pointer-events-none opacity-60'">
                      {{ uploadingCover ? t('saving') : (restaurant.coverImage ? t('changeCoverImage') : t('uploadCoverImage')) }}
                      <input type="file" accept="image/*" class="hidden" @change="onCoverUpload" />
                    </label>
                    <button v-if="restaurant.coverImage" type="button" class="rounded-lg px-2.5 py-2 text-xs font-medium text-rose-600 transition hover:bg-rose-50" @click="removeImage(() => restaurant.coverImage, (u) => (restaurant.coverImage = u), saveRestaurant)">Հեռացնել</button>
                  </div>
                  <p class="mt-2 text-[11px] leading-relaxed text-slate-400">{{ restaurant.themeId === 'opaline' ? t('coverImageHint') : t('coverImageHintSide') }}</p>
                </div>
              </div>
            </div>

            <label class="block"><span class="lbl">{{ t('name') }}</span><input v-model="restaurant.name" class="inp" /></label>
            <label v-for="l in formLangs" :key="l.code" class="block"><span class="lbl">{{ t('slogan') }} ({{ langLabel(l.code) }})</span><input v-model="restaurant.tagline[l.code]" class="inp" /></label>
            <label class="block"><span class="lbl">{{ t('workingHoursLabel') }}</span><input v-model="restaurant.workingHours" class="inp" placeholder="09:00 – 23:00" /></label>
            <label class="block"><span class="lbl">{{ t('addressLabel') }}</span><input v-model="restaurant.address" class="inp" /></label>
            <label class="block"><span class="lbl">{{ t('ratingLabel') }}</span><input v-model.number="restaurant.rating" type="number" step="0.1" min="0" max="5" class="inp" /></label>

            <!-- Guest Wi-Fi (all plans) — shown on the public menu via a floating button -->
            <div class="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <label class="block"><span class="lbl">{{ t('wifiNameLabel') }}</span><input v-model="restaurant.wifiName" class="inp" placeholder="Restaurant_WiFi" /></label>
              <label class="block"><span class="lbl">{{ t('wifiPasswordLabel') }}</span><input v-model="restaurant.wifiPassword" class="inp" placeholder="••••••••" /></label>
              <p class="text-[11px] leading-relaxed text-slate-400">{{ t('wifiHint') }}</p>
            </div>

            <!-- Cart / ordering settings (paid plans only) -->
            <div v-if="isPaidPlan" class="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <p class="text-sm font-semibold text-slate-700">{{ t('cartSettings') }}</p>
              <label class="flex items-center justify-between text-sm">
                <span>{{ t('showCartTotalLabel') }}</span>
                <input v-model="restaurant.showCartTotal" type="checkbox" class="h-4 w-4" />
              </label>
              <template v-if="restaurant.showCartTotal">
                <label class="flex items-center justify-between text-sm">
                  <span>{{ t('serviceChargeLabel') }}</span>
                  <input v-model="restaurant.serviceChargeEnabled" type="checkbox" class="h-4 w-4" />
                </label>
                <div v-if="restaurant.serviceChargeEnabled" class="space-y-2 rounded-lg border border-slate-200 bg-white p-3">
                  <label class="flex items-center gap-2 text-sm">
                    <input v-model="restaurant.serviceChargeMode" type="radio" value="percent" /> {{ t('serviceModePercentLabel') }}
                  </label>
                  <label v-if="restaurant.serviceChargeMode === 'percent'" class="block pl-6">
                    <span class="lbl">{{ t('servicePercentLabel') }}</span>
                    <div class="flex items-center gap-1">
                      <input v-model.number="restaurant.serviceChargePercent" type="number" min="0" max="100" step="1" class="inp w-24" />
                      <span class="text-slate-500">%</span>
                    </div>
                  </label>
                  <label class="flex items-center gap-2 text-sm">
                    <input v-model="restaurant.serviceChargeMode" type="radio" value="text" /> {{ t('serviceModeTextLabel') }}
                  </label>
                </div>
              </template>
              <p class="text-[11px] leading-relaxed text-slate-400">{{ t('cartSettingsHint') }}</p>
            </div>

            <button class="btn-primary" :disabled="busy" @click="saveRestaurant">{{ busy ? t('saving') : t('save') }}</button>
          </div>
        </section>

        <!-- MENU BUILDER -->
        <section v-else-if="active === 'menu'" class="space-y-5">
          <div class="flex items-center justify-between">
            <h1 class="text-xl font-bold text-slate-900">{{ t('menuBuilder') }}</h1>
            <div class="flex items-center gap-2">
              <span v-if="categoryLimit != null" class="mr-1 text-xs font-medium" :class="atCategoryLimit ? 'text-amber-600' : 'text-slate-400'">{{ t('limitUsage') }}: {{ categories.length }} / {{ categoryLimit }}</span>
              <button class="btn-ghost" @click="openAddSection">{{ t('addSection') }}</button>
              <button class="btn-primary" :disabled="!sections.length" @click="openAddCategory">{{ t('addCategory') }}</button>
            </div>
          </div>

          <!-- Dynamic section tabs (add / edit / delete) -->
          <div class="flex flex-wrap items-center gap-2">
            <div
              v-for="(s, si) in sections"
              :key="s.id"
              class="flex items-center overflow-hidden rounded-full text-sm font-semibold transition"
              :class="menuSection === s.id ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'"
            >
              <button class="flex items-center gap-1.5 py-1.5 pl-4 pr-2" @click="menuSection = s.id">
                <img v-if="s.image" :src="s.image" class="h-5 w-5 rounded-full object-cover" alt="" />
                <span v-else>{{ s.icon }}</span>
                {{ trLabel(s.name) }}
              </button>
              <template v-if="menuSection === s.id">
                <button
                  class="tab-btn"
                  :disabled="si === 0 || reordering"
                  :title="t('moveLeft')"
                  @click="moveSection(si, -1)"
                >◀</button>
                <button
                  class="tab-btn"
                  :disabled="si === sections.length - 1 || reordering"
                  :title="t('moveRight')"
                  @click="moveSection(si, 1)"
                >▶</button>
                <button class="tab-btn" :title="t('edit')" @click="openEditSection(s)">✎</button>
                <button class="tab-btn pr-3" :title="t('delete')" @click="removeSection(s)">🗑</button>
              </template>
            </div>
            <p v-if="!sections.length" class="text-sm text-slate-400">{{ t('noSections') }}</p>
          </div>

          <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <p v-if="!visibleCategories.length" class="p-8 text-center text-sm text-slate-400">{{ t('noCategories') }}</p>
            <ul v-else class="divide-y divide-slate-100">
              <li v-for="(c, ci) in visibleCategories" :key="c.id" class="flex items-center gap-3 p-3">
                <div class="flex flex-col">
                  <button class="ord-btn" :disabled="ci === 0 || reordering" title="Վերև" @click="moveCategory(ci, -1)">▲</button>
                  <button class="ord-btn" :disabled="ci === visibleCategories.length - 1 || reordering" title="Ներքև" @click="moveCategory(ci, 1)">▼</button>
                </div>
                <span class="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-slate-100 text-xl">
                  <img v-if="c.iconImage" :src="c.iconImage" alt="" class="h-full w-full object-cover" />
                  <template v-else>{{ c.icon }}</template>
                </span>
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-semibold text-slate-900">{{ trLabel(c.name) }}</p>
                  <p class="truncate text-xs text-slate-500">{{ products.filter((p) => p.categoryId === c.id).length }} {{ t('itemsWord') }}</p>
                </div>
                <button class="icon-btn" @click="openEditCategory(c)">✎</button>
                <button class="icon-btn-danger" @click="removeCategory(c)">🗑</button>
              </li>
            </ul>
          </div>
        </section>

        <!-- PRODUCTS -->
        <section v-else-if="active === 'products'" class="space-y-5">
          <div class="flex items-center justify-between">
            <h1 class="text-xl font-bold text-slate-900">{{ t('products') }}</h1>
            <div class="flex items-center gap-3">
              <span v-if="productLimit != null" class="text-xs font-medium" :class="atProductLimit ? 'text-amber-600' : 'text-slate-400'">{{ t('limitUsage') }}: {{ products.length }} / {{ productLimit }}</span>
              <button class="btn-primary" @click="openAddProduct">{{ t('addProduct') }}</button>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <select v-model="prodSection" class="inp w-auto">
              <option value="all">{{ t('all') }}</option>
              <option v-for="s in sections" :key="s.id" :value="s.id">{{ trLabel(s.name) }}</option>
            </select>
            <input v-model="prodSearch" :placeholder="t('search')" class="inp w-auto flex-1" />
          </div>
          <div class="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table class="w-full text-sm">
              <thead class="border-b border-slate-100 text-left text-xs text-slate-500">
                <tr>
                  <th class="w-8 p-3"></th>
                  <th class="p-3">{{ t('colProduct') }}</th>
                  <th class="p-3">{{ t('colCategory') }}</th>
                  <th class="p-3">{{ t('colPrice') }}</th>
                  <th class="p-3">{{ t('colStatus') }}</th>
                  <th class="p-3"></th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr v-for="(p, pi) in visibleProducts" :key="p.id">
                  <td class="p-3 align-middle">
                    <div v-if="!prodSearch" class="flex flex-col">
                      <button class="ord-btn" :disabled="pi === 0 || reordering" title="Վերև" @click="moveProduct(pi, -1)">▲</button>
                      <button class="ord-btn" :disabled="pi === visibleProducts.length - 1 || reordering" title="Ներքև" @click="moveProduct(pi, 1)">▼</button>
                    </div>
                  </td>
                  <td class="p-3">
                    <div class="flex items-center gap-3">
                      <div class="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                        <img v-if="p.image" :src="p.image" :alt="p.name.hy" class="h-full w-full object-cover" />
                      </div>
                      <span class="font-medium text-slate-900">{{ p.name.hy }}</span>
                    </div>
                  </td>
                  <td class="p-3 text-slate-500">{{ categoryName(p.categoryId) }}</td>
                  <td class="p-3 font-semibold text-slate-900">{{ fmt(p.price) }} ֏</td>
                  <td class="p-3">
                    <button
                      class="rounded-full px-2.5 py-1 text-xs font-bold transition disabled:cursor-wait disabled:opacity-50"
                      :class="p.available ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'"
                      :disabled="availBusy.has(p.id)"
                      @click="toggleAvailable(p)"
                    >{{ availBusy.has(p.id) ? '…' : (p.available ? t('inStock') : t('outOfStock')) }}</button>
                  </td>
                  <td class="p-3">
                    <div class="flex justify-end gap-1">
                      <button class="icon-btn" @click="openEditProduct(p)">✎</button>
                      <button class="icon-btn-danger" @click="removeProduct(p)">🗑</button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
            <p v-if="!visibleProducts.length" class="p-8 text-center text-sm text-slate-400">{{ t('noProducts') }}</p>
          </div>
        </section>

        <!-- DESIGN -->
        <section v-else-if="active === 'design'" class="space-y-5">
          <h1 class="text-xl font-bold text-slate-900">Design</h1>
          <div v-if="!isPaidPlan" class="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {{ t('designLockedHint') }}
          </div>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div v-for="th in themes" :key="th.id" class="overflow-hidden rounded-xl border bg-white" :class="restaurant.themeId === th.id ? 'border-slate-900 ring-2 ring-slate-900' : 'border-slate-200'">
              <div class="relative flex h-28 items-center justify-center text-2xl font-bold text-white" :style="{ backgroundColor: th.accent }">
                {{ th.name }}
                <span v-if="!isPaidPlan && restaurant.themeId !== th.id" class="absolute inset-0 flex items-center justify-center bg-slate-900/40 text-2xl">🔒</span>
              </div>
              <div class="space-y-2 p-4">
                <div class="flex items-center justify-between">
                  <p class="font-bold text-slate-900">{{ th.name }}</p>
                  <span v-if="restaurant.themeId === th.id" class="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">Active</span>
                  <span v-else-if="!isPaidPlan" class="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">Professional</span>
                  <span v-else-if="!th.available" class="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-400">Soon</span>
                </div>
                <p class="text-xs text-slate-500">{{ th.description }}</p>
                <p class="text-xs text-slate-400">Best for: {{ th.bestFor }}</p>
                <div class="flex gap-2 pt-1">
                  <NuxtLink :to="`/demo?theme=${th.id}`" target="_blank" class="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-center text-xs font-semibold hover:bg-slate-50">Preview</NuxtLink>
                  <button
                    v-if="isPaidPlan || restaurant.themeId === th.id"
                    :disabled="!th.available || restaurant.themeId === th.id"
                    class="flex-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-40"
                    @click="chooseTheme(th.id)"
                  >{{ restaurant.themeId === th.id ? 'Active' : 'Select' }}</button>
                  <button
                    v-else
                    class="flex-1 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-1.5 text-xs font-semibold text-white"
                    @click="openUpgradeRequest()"
                  >🔒 Professional</button>
                </div>
              </div>
            </div>
          </div>

        </section>

        <!-- LANGUAGES -->
        <section v-else-if="active === 'languages'" class="max-w-xl space-y-5">
          <h1 class="text-xl font-bold text-slate-900">Languages</h1>
          <div class="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
            <label class="block">
              <span class="lbl">Default language</span>
              <select v-model="restaurant.defaultLanguage" class="inp">
                <option v-for="l in LANGS.filter((x) => restaurant.activeLanguages.includes(x.code))" :key="l.code" :value="l.code">{{ l.label }}</option>
              </select>
            </label>
            <div>
              <span class="lbl">Active languages</span>
              <div class="mt-2 flex gap-2">
                <button v-for="l in LANGS" :key="l.code" class="rounded-full px-4 py-1.5 text-sm font-semibold transition" :class="restaurant.activeLanguages.includes(l.code) ? 'bg-slate-900 text-white' : 'bg-white text-slate-500 ring-1 ring-slate-200'" @click="toggleLang(l.code)">{{ l.label }}</button>
              </div>
            </div>
            <!-- How the PUBLIC menu labels each language: the letters it has
                 always used, or the country flags. Purely presentational —
                 the set of languages and the default are unchanged. -->
            <div>
              <span class="lbl">{{ t('languageDisplayLabel') }}</span>
              <div class="mt-2 flex gap-2">
                <button
                  type="button"
                  class="rounded-full px-4 py-1.5 text-sm font-semibold transition"
                  :class="restaurant.languageDisplay !== 'flag' ? 'bg-slate-900 text-white' : 'bg-white text-slate-500 ring-1 ring-slate-200'"
                  @click="restaurant.languageDisplay = 'text'"
                >
                  {{ t('languageDisplayText') }} · AM EN RU
                </button>
                <button
                  type="button"
                  class="rounded-full px-4 py-1.5 text-sm font-semibold transition"
                  :class="restaurant.languageDisplay === 'flag' ? 'bg-slate-900 text-white' : 'bg-white text-slate-500 ring-1 ring-slate-200'"
                  @click="restaurant.languageDisplay = 'flag'"
                >
                  {{ t('languageDisplayFlag') }} · 🇦🇲 🇬🇧 🇷🇺
                </button>
              </div>
              <p class="mt-2 text-[11px] leading-relaxed text-slate-400">{{ t('languageDisplayHint') }}</p>
            </div>

            <p class="text-xs text-slate-400">Every category & product stores hy / en / ru, ready for translation.</p>
            <button class="btn-primary" :disabled="busy" @click="saveRestaurant">{{ busy ? t('saving') : t('save') }}</button>
          </div>
        </section>

        <!-- QR -->
        <section v-else-if="active === 'qr'" class="max-w-3xl space-y-5">
          <h1 class="text-xl font-bold text-slate-900">QR Code</h1>
          <div class="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
            <div class="flex items-center gap-2">
              <code class="flex-1 truncate rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">{{ publicUrl }}</code>
              <button class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50" @click="copyLink">{{ t('copy') }}</button>
            </div>
            <ClientOnly>
              <AdminQrCode :url="publicUrl" :logo="restaurant.logo" :restaurant-id="restaurant.id" :customizable="aiEnabled" />
            </ClientOnly>
          </div>
        </section>
        </template>

      </main>
    </div>

    <!-- Toast (sits above the undo bar while that is showing) -->
    <Transition name="t">
      <div
        v-if="toast"
        class="fixed left-1/2 z-[100] -translate-x-1/2 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-lg"
        :class="undoState.open ? 'bottom-24' : 'bottom-5'"
      >{{ toast }}</div>
    </Transition>

    <!-- Undo after delete -->
    <Transition name="t">
      <AdminUndoToast
        v-if="undoState.open"
        :key="undoState.key"
        :label="undoState.label"
        :duration="UNDO_MS"
        :busy="undoState.busy"
        @undo="runUndo"
        @close="closeUndo"
      />
    </Transition>

    <!-- Category modal -->
    <AdminModal v-if="catModal.open" :title="catModal.mode === 'add' ? t('newCategory') : t('editCategory')" @close="closeCatModal">
      <div class="space-y-4">
        <div class="flex items-end gap-3">
          <div class="w-24">
            <span class="lbl">{{ t('icon') }} <span class="font-normal text-slate-400">400×400</span></span>
            <label class="mt-1 grid h-[42px] cursor-pointer place-items-center overflow-hidden rounded-lg border border-slate-300 bg-white transition hover:border-slate-900">
              <img v-if="catDraft.iconImage" :src="catDraft.iconImage" class="h-full w-full object-cover" alt="" />
              <span v-else class="text-xl">{{ catDraft.icon || '🍽' }}</span>
              <input type="file" accept="image/*" class="hidden" @change="onUploadInto($event, catDraft, 'iconImage')" />
            </label>
            <button v-if="catDraft.iconImage" type="button" class="mt-0.5 text-[10px] text-rose-500 hover:underline" @click="removeImage(() => catDraft.iconImage, (u) => (catDraft.iconImage = u))">{{ t('remove') }}</button>
          </div>
          <div class="flex-1">
            <span class="lbl">{{ t('sectionField') }}</span>
            <select v-model="catDraft.sectionId" class="inp">
              <option v-for="s in sections" :key="s.id" :value="s.id">{{ sectionName(s.id) }}</option>
            </select>
          </div>
        </div>
        <!-- Banner images: one card per size, preview in its real proportions, actions underneath -->
        <div class="grid gap-3 sm:grid-cols-2">
          <div class="flex flex-col rounded-xl border border-slate-200 bg-slate-50/60 p-3">
            <div class="flex items-baseline justify-between gap-2">
              <span class="text-xs font-semibold text-slate-700">{{ t('bannerDesktop') }}</span>
              <span class="text-[11px] tabular-nums text-slate-400">1600×500</span>
            </div>
            <label class="group mt-2 grid min-h-[96px] cursor-pointer place-items-center rounded-lg border border-dashed border-slate-300 bg-white p-2 transition hover:border-indigo-400">
              <span class="block aspect-[16/5] w-full overflow-hidden rounded-md bg-slate-100">
                <img v-if="catDraft.image" :src="catDraft.image" class="h-full w-full object-cover" alt="" />
                <span v-else class="grid h-full place-items-center text-xs font-medium text-slate-400 group-hover:text-indigo-600">＋ {{ t('upload') }}</span>
              </span>
              <input type="file" accept="image/*" class="hidden" @change="onCropPick('category', $event)" />
            </label>
            <div v-if="catDraft.image" class="mt-2 grid grid-cols-2 gap-1.5">
              <button type="button" :disabled="cropRefetching" class="col-span-2 inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md border px-2 py-1 text-xs font-semibold transition disabled:opacity-50 border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100" @click="editExistingCrop('category')">✂ {{ t('cropEdit') }}</button>
              <label class="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md border px-2 py-1 text-xs font-semibold transition disabled:opacity-50 cursor-pointer border-slate-200 bg-white text-slate-700 hover:border-slate-400">↻ {{ t('replaceImage') }}<input type="file" accept="image/*" class="hidden" @change="onCropPick('category', $event)" /></label>
              <button type="button" class="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md border px-2 py-1 text-xs font-semibold transition disabled:opacity-50 border-rose-200 bg-white text-rose-600 hover:bg-rose-50" @click="removeCroppedImage('category')">✕ {{ t('remove') }}</button>
            </div>
          </div>
          <div class="flex flex-col rounded-xl border border-slate-200 bg-slate-50/60 p-3">
            <div class="flex items-baseline justify-between gap-2">
              <span class="text-xs font-semibold text-slate-700">{{ t('bannerMobile') }}</span>
              <span class="text-[11px] tabular-nums text-slate-400">800×600</span>
            </div>
            <label class="group mt-2 grid min-h-[96px] cursor-pointer place-items-center rounded-lg border border-dashed border-slate-300 bg-white p-1.5 transition hover:border-indigo-400">
              <span class="block aspect-[4/3] h-20 overflow-hidden rounded-md bg-slate-100">
                <img v-if="catDraft.mobileImage" :src="catDraft.mobileImage" class="h-full w-full object-cover" alt="" />
                <span v-else class="grid h-full place-items-center text-xs font-medium text-slate-400 group-hover:text-indigo-600">＋ {{ t('upload') }}</span>
              </span>
              <input type="file" accept="image/*" class="hidden" @change="onCropPick('categoryMobile', $event)" />
            </label>
            <div v-if="catDraft.mobileImage" class="mt-2 grid grid-cols-2 gap-1.5">
              <button type="button" :disabled="cropRefetching" class="col-span-2 inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md border px-2 py-1 text-xs font-semibold transition disabled:opacity-50 border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100" @click="editExistingCrop('categoryMobile')">✂ {{ t('cropEdit') }}</button>
              <label class="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md border px-2 py-1 text-xs font-semibold transition disabled:opacity-50 cursor-pointer border-slate-200 bg-white text-slate-700 hover:border-slate-400">↻ {{ t('replaceImage') }}<input type="file" accept="image/*" class="hidden" @change="onCropPick('categoryMobile', $event)" /></label>
              <button type="button" class="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md border px-2 py-1 text-xs font-semibold transition disabled:opacity-50 border-rose-200 bg-white text-rose-600 hover:bg-rose-50" @click="removeCroppedImage('categoryMobile')">✕ {{ t('remove') }}</button>
            </div>
          </div>
        </div>
        <!-- Banner title colour (readable over any photo) -->
        <div v-if="catDraft.image || catDraft.mobileImage" class="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
          <span class="lbl">{{ t('bannerTextColorLabel') }}</span>
          <div class="mt-1.5 flex gap-2">
            <button type="button" class="flex flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition" :class="catDraft.bannerTextColor === 'light' ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'" @click="catDraft.bannerTextColor = 'light'">
              <span class="h-3.5 w-3.5 rounded-full border border-slate-300 bg-white" /> {{ t('textLight') }}
            </button>
            <button type="button" class="flex flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition" :class="catDraft.bannerTextColor === 'dark' ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'" @click="catDraft.bannerTextColor = 'dark'">
              <span class="h-3.5 w-3.5 rounded-full bg-slate-900" /> {{ t('textDark') }}
            </button>
          </div>
          <p class="mt-1.5 text-[11px] leading-relaxed text-slate-400">{{ t('bannerTextHint') }}</p>
        </div>
        <div class="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
          <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p class="lbl">{{ t('nameTranslations') }}</p>
            <button v-if="aiEnabled" type="button" class="ai-btn" :disabled="aiBusy" @click="aiTranslateTr(catDraft.name)">🌍 {{ aiBusy ? t('aiWorking') : t('aiTranslate') }}</button>
          </div>
          <div class="space-y-2">
            <div v-for="l in formLangs" :key="l.code" class="flex items-center gap-2"><span class="tl-tag">{{ l.tag }}</span><input v-model="catDraft.name[l.code]" class="inp" :placeholder="l.ph.catName" /></div>
          </div>
        </div>
        <div class="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
          <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p class="lbl">{{ t('descTranslations') }} <span class="font-normal text-slate-400">({{ t('optional') }})</span></p>
            <div v-if="aiEnabled" class="flex gap-1.5">
              <button type="button" class="ai-btn" :disabled="aiBusy" @click="aiDescribeInto(catDraft.name, catDraft.description)">✨ {{ t('aiDescribe') }}</button>
              <button type="button" class="ai-btn" :disabled="aiBusy" @click="aiTranslateTr(catDraft.description)">🌍 {{ t('aiTranslate') }}</button>
            </div>
          </div>
          <div class="space-y-2">
            <div v-for="l in formLangs" :key="l.code" class="flex items-center gap-2"><span class="tl-tag">{{ l.tag }}</span><input v-model="catDraft.description[l.code]" class="inp" :placeholder="l.ph.catDesc" /></div>
          </div>
        </div>
        <label class="flex items-center justify-between text-sm"><span>{{ t('active') }}</span><input v-model="catDraft.active" type="checkbox" class="h-4 w-4" /></label>
      </div>
      <template #footer>
        <button class="btn-ghost" @click="closeCatModal">{{ t('cancel') }}</button>
        <button class="btn-primary" :disabled="busy" @click="submitCategory">{{ busy ? t('saving') : t('save') }}</button>
      </template>
    </AdminModal>

    <!-- Section modal -->
    <AdminModal v-if="secModal.open" :title="secModal.mode === 'add' ? t('newSection') : t('editSection')" @close="closeSecModal">
      <div class="space-y-4">
        <div>
          <span class="lbl">{{ t('icon') }} <span class="font-normal text-slate-400">200×200</span></span>
          <div class="mt-1 flex items-center gap-3">
            <label class="grid h-14 w-14 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-xl border border-slate-300 bg-white transition hover:border-slate-900">
              <img v-if="secDraft.image" :src="secDraft.image" class="h-full w-full object-cover" alt="" />
              <span v-else class="text-2xl">{{ secDraft.icon || '🍽' }}</span>
              <input type="file" accept="image/*" class="hidden" @change="onUploadInto($event, secDraft, 'image')" />
            </label>
            <label class="cursor-pointer text-sm font-medium text-indigo-600 hover:underline">
              {{ t('upload') }}
              <input type="file" accept="image/*" class="hidden" @change="onUploadInto($event, secDraft, 'image')" />
            </label>
            <button v-if="secDraft.image" type="button" class="text-xs text-rose-500 hover:underline" @click="removeImage(() => secDraft.image, (u) => (secDraft.image = u))">{{ t('remove') }}</button>
          </div>
        </div>
        <div class="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
          <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p class="lbl">{{ t('nameTranslations') }}</p>
            <button v-if="aiEnabled" type="button" class="ai-btn" :disabled="aiBusy" @click="aiTranslateTr(secDraft.name)">🌍 {{ aiBusy ? t('aiWorking') : t('aiTranslate') }}</button>
          </div>
          <div class="space-y-2">
            <div v-for="l in formLangs" :key="l.code" class="flex items-center gap-2"><span class="tl-tag">{{ l.tag }}</span><input v-model="secDraft.name[l.code]" class="inp" :placeholder="l.ph.secName" /></div>
          </div>
        </div>
        <label class="flex items-center justify-between text-sm"><span>{{ t('active') }}</span><input v-model="secDraft.active" type="checkbox" class="h-4 w-4" /></label>
      </div>
      <template #footer>
        <button class="btn-ghost" @click="closeSecModal">{{ t('cancel') }}</button>
        <button class="btn-primary" :disabled="busy" @click="submitSection">{{ busy ? t('saving') : t('save') }}</button>
      </template>
    </AdminModal>

    <!-- Product modal -->
    <AdminModal v-if="prodModal.open" :title="prodModal.mode === 'add' ? t('newProduct') : t('editProduct')" @close="closeProdModal">
      <div class="space-y-4">
        <label class="block"><span class="lbl">{{ t('category') }}</span>
          <select v-model="prodDraft.categoryId" class="inp">
            <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.icon }} {{ trLabel(c.name) }} · {{ sectionName(c.sectionId) }}</option>
          </select>
        </label>
        <div class="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
          <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p class="lbl">{{ t('nameTranslations') }}</p>
            <button v-if="aiEnabled" type="button" class="ai-btn" :disabled="aiBusy" @click="aiTranslateName">🌍 {{ aiBusy ? t('aiWorking') : t('aiTranslate') }}</button>
          </div>
          <div class="space-y-2">
            <div v-for="l in formLangs" :key="l.code" class="flex items-center gap-2"><span class="tl-tag">{{ l.tag }}</span><input v-model="prodDraft.name[l.code]" class="inp" :placeholder="l.ph.prodName" /></div>
          </div>
        </div>
        <div class="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
          <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p class="lbl">{{ t('descTranslations') }} <span class="font-normal text-slate-400">({{ t('optional') }})</span></p>
            <div v-if="aiEnabled" class="flex gap-1.5">
              <button type="button" class="ai-btn" :disabled="aiBusy" @click="aiDescribe">✨ {{ t('aiDescribe') }}</button>
              <button type="button" class="ai-btn" :disabled="aiBusy" @click="aiTranslateDesc">🌍 {{ t('aiTranslate') }}</button>
            </div>
          </div>
          <div class="space-y-2">
            <div v-for="l in formLangs" :key="l.code" class="flex items-center gap-2"><span class="tl-tag">{{ l.tag }}</span><input v-model="prodDraft.description[l.code]" class="inp" :placeholder="l.ph.prodDesc" /></div>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <label class="block"><span class="lbl">{{ t('price') }} (֏)</span><input v-model.number="prodDraft.price" type="number" class="inp" /></label>
          <label class="flex items-center justify-between gap-2 self-end pb-2 text-sm"><span>{{ t('available') }}</span><input v-model="prodDraft.available" type="checkbox" class="h-4 w-4" /></label>
        </div>
        <!-- 21 badges would dominate the form, so the picker is collapsed by
             default; the summary keeps the chosen count visible. -->
        <details class="badge-picker rounded-xl border border-slate-200 bg-white">
          <summary class="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5">
            <span class="flex items-center gap-2 text-xs font-semibold text-slate-600">
              {{ t('badges') }}
              <span
                v-if="prodDraft.badges.length"
                class="rounded-full bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white"
              >{{ prodDraft.badges.length }}</span>
            </span>
            <svg class="badge-chevron h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </summary>

          <div class="space-y-3 border-t border-slate-100 px-3.5 pb-3.5 pt-3">
            <div v-for="g in badgeGroups" :key="g.id">
              <p class="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">{{ g.title }}</p>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="b in g.items"
                  :key="b.key"
                  type="button"
                  class="rounded-full px-3 py-1 text-xs font-semibold transition"
                  :class="prodDraft.badges.includes(b.key) ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'"
                  @click="toggleBadge(b.key)"
                >{{ b.icon }} {{ badgeText(b.text) }}</button>
              </div>
            </div>
            <p class="text-[11px] leading-relaxed text-slate-400">{{ t('badgesHint') }}</p>
          </div>
        </details>
        <div>
          <!-- Picture switch. On by default; turning it off means the public
               menu shows this dish with no image at all, not even a
               placeholder, so the upload controls are hidden with it. -->
          <label class="flex cursor-pointer items-start gap-2.5">
            <input v-model="prodDraft.showImage" type="checkbox" class="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <span class="lbl !mb-0">{{ t('showImage') }}</span>
              <span class="mt-0.5 block text-xs leading-snug text-slate-500">{{ t('showImageHint') }}</span>
            </span>
          </label>

          <div v-if="prodDraft.showImage" class="mt-3 flex items-center gap-3">
            <div class="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-100">
              <img v-if="prodDraft.image" :src="prodDraft.image" alt="" class="h-full w-full object-cover" />
            </div>
            <div class="flex-1">
              <div class="flex gap-2">
                <input v-model="prodDraft.image" placeholder="Image / page / Google link" class="inp" />
                <button type="button" :disabled="resolving" class="shrink-0 rounded-lg bg-slate-700 px-3 text-sm font-semibold text-white disabled:opacity-50" @click="onResolve(prodDraft)">{{ resolving ? '…' : 'Open' }}</button>
              </div>
              <div class="mt-1.5 flex items-center gap-3">
                <label class="inline-block cursor-pointer text-xs font-semibold text-slate-500 hover:text-slate-800">
                  Upload file
                  <input type="file" accept="image/*" class="hidden" @change="onCropPick('product', $event)" />
                </label>
                <button v-if="prodDraft.image" type="button" :disabled="cropRefetching" class="text-xs font-semibold text-indigo-600 hover:underline disabled:opacity-50" @click="editExistingCrop('product')">{{ t('cropEdit') }}</button>
                <button v-if="prodDraft.image" type="button" class="text-xs text-rose-500 hover:underline" @click="removeCroppedImage('product')">{{ t('remove') }}</button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <template #footer>
        <button class="btn-ghost" @click="closeProdModal">{{ t('cancel') }}</button>
        <button class="btn-primary" :disabled="busy" @click="submitProduct">{{ busy ? t('saving') : t('save') }}</button>
      </template>
    </AdminModal>

    <!-- Super-admin: edit restaurant modal -->
    <AdminPaymentModal
      v-if="saPayment"
      :restaurant="saPayment"
      @close="saPayment = null"
      @saved="onPaymentSaved"
      @changed="loadSuperAdmin"
    />

    <AdminModal v-if="saEdit.open" :title="t('editRestaurant')" @close="saEdit.open = false">
      <div class="space-y-4">
        <label class="block">
          <span class="text-xs font-medium text-slate-600">{{ t('name') }}</span>
          <input v-model="saEdit.name" type="text" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </label>
        <label class="block">
          <span class="text-xs font-medium text-slate-600">{{ t('theme') }}</span>
          <select v-model="saEdit.themeKey" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option v-for="th in themes" :key="th.id" :value="th.id">{{ th.name }}</option>
          </select>
        </label>
        <label class="block">
          <span class="text-xs font-medium text-slate-600">{{ t('defaultLang') }}</span>
          <select v-model="saEdit.defaultLang" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option value="hy">Հայերեն</option>
            <option value="ru">Русский</option>
            <option value="en">English</option>
          </select>
        </label>
        <label class="block">
          <span class="text-xs font-medium text-slate-600">{{ t('plan') }}</span>
          <select v-model="saEdit.planKey" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option value="free">Starter</option>
            <option value="pro">Professional</option>
            <option value="business">Business</option>
          </select>
        </label>
        <label class="block">
          <span class="text-xs font-medium text-slate-600">{{ t('trialEndLabel') }}</span>
          <span class="mt-1 flex gap-2">
            <input v-model="saEdit.trialEnd" type="date" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <button v-if="saEdit.trialEnd" type="button" class="shrink-0 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50" @click="saEdit.trialEnd = ''">{{ t('trialEndClear') }}</button>
          </span>
          <span class="mt-1 block text-[11px] text-slate-400">{{ t('trialEndHint') }}</span>
        </label>
        <label class="block">
          <span class="text-xs font-medium text-slate-600">{{ t('addressLabel') }}</span>
          <input v-model="saEdit.address" type="text" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="ք. Երևան, ..." />
        </label>
        <label class="block">
          <span class="text-xs font-medium text-slate-600">{{ t('phone') }}</span>
          <input v-model="saEdit.phone" type="tel" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="+374 XX XXX XXX" />
        </label>

        <!-- Owner login credentials -->
        <div class="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-3">
          <p class="text-xs font-semibold text-slate-700">{{ t('ownerCredentials') }}</p>
          <label class="block">
            <span class="text-xs font-medium text-slate-600">{{ t('ownerEmail') }}</span>
            <input v-model="saEdit.ownerEmail" type="email" autocomplete="off" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="owner@cafe.am" />
          </label>
          <label class="block">
            <span class="text-xs font-medium text-slate-600">{{ t('ownerPassword') }}</span>
            <input v-model="saEdit.ownerPassword" type="text" autocomplete="off" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" :placeholder="t('newPasswordPlaceholder')" />
            <span class="mt-1 block text-[11px] text-slate-400">{{ t('passwordKeepHint') }}</span>
          </label>
        </div>

        <label class="flex items-center gap-2">
          <input v-model="saEdit.isActive" type="checkbox" class="h-4 w-4 rounded border-slate-300" />
          <span class="text-sm text-slate-700">{{ t('activeRestaurant') }}</span>
        </label>
        <p v-if="saEditError" class="text-sm text-rose-600">{{ saEditError }}</p>
      </div>
      <template #footer>
        <button class="btn-ghost" :disabled="saSaving" @click="saEdit.open = false">{{ t('cancel') }}</button>
        <button
          class="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          :disabled="saSaving"
          @click="saSave"
        >
          <span v-if="saSaving" class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          {{ saSaving ? t('saving') : t('save') }}
        </button>
      </template>
    </AdminModal>

    <!-- Delete confirmation modal -->
    <AdminModal v-if="confirmState.open" :title="confirmState.title" @close="confirmState.open = false">
      <div class="flex items-start gap-3">
        <div
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl"
          :class="confirmState.tone === 'danger' ? 'bg-red-50' : 'bg-amber-50'"
        >{{ confirmState.icon }}</div>
        <p class="pt-1.5 text-sm text-slate-600">{{ confirmState.message }}</p>
      </div>
      <template #footer>
        <button class="btn-ghost" :disabled="confirmState.busy" @click="confirmState.open = false">{{ t('cancel') }}</button>
        <button
          class="rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50"
          :class="confirmState.tone === 'danger' ? 'bg-red-600 hover:bg-red-700' : 'bg-amber-600 hover:bg-amber-700'"
          :disabled="confirmState.busy"
          @click="runConfirm"
        >{{ confirmState.busy ? confirmState.busyLabel : confirmState.confirmLabel }}</button>
      </template>
    </AdminModal>

    <!-- Plan-limit upgrade dialog -->
    <AdminModal v-if="upgrade.open" :title="t('limitTitle')" @close="upgrade.open = false">
      <div class="flex items-start gap-3">
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-50 text-xl">⚡</div>
        <p class="pt-1.5 text-sm leading-relaxed text-slate-600">
          {{ t('limitLead') }} <strong class="text-slate-900">{{ upgrade.limit }} {{ upgrade.resource === 'product' ? t('limitProductsWord') : t('limitCategoriesWord') }}</strong>.
          {{ t('limitUpsell') }}
        </p>
      </div>
      <template #footer>
        <button class="btn-ghost" @click="upgrade.open = false">{{ t('cancel') }}</button>
        <button
          type="button"
          class="rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5"
          @click="openUpgradeRequest()"
        >{{ t('limitUpgradeCta') }}</button>
      </template>
    </AdminModal>

    <!-- Plan-upgrade request form → Telegram -->
    <AdminModal v-if="upgradeReq.open" :title="t('upgradeReqTitle')" @close="upgradeReq.open = false">
      <div class="space-y-4">
        <p class="text-sm text-slate-500">{{ t('upgradeReqHint') }}</p>
        <label class="block">
          <span class="lbl">{{ t('orgName') }}</span>
          <input v-model="upgradeReq.org" class="inp" :placeholder="t('orgName')" />
        </label>
        <label class="block">
          <span class="lbl">{{ t('phone') }} *</span>
          <input v-model="upgradeReq.phone" class="inp" type="tel" placeholder="+374 ..." />
        </label>
        <label class="block">
          <span class="lbl">{{ t('planChange') }}</span>
          <select v-model="upgradeReq.target" class="inp">
            <option v-for="p in upgradeTargets" :key="p" :value="p">{{ upgradeFrom }} → {{ p }}</option>
          </select>
        </label>
      </div>
      <template #footer>
        <button class="btn-ghost" :disabled="upgradeReq.busy" @click="upgradeReq.open = false">{{ t('cancel') }}</button>
        <button
          type="button"
          class="rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 disabled:opacity-50"
          :disabled="upgradeReq.busy"
          @click="submitUpgradeRequest"
        >{{ upgradeReq.busy ? t('saving') : t('sendRequest') }}</button>
      </template>
    </AdminModal>

    <AdminImageCropEditor
      v-if="cropEditor.open && cropEditor.file"
      :file="cropEditor.file"
      :initial-crop="cropEditor.initialCrop"
      :preset="cropEditor.kind ? CROP_SLOTS[cropEditor.kind].preset : 'product'"
      @save="onCropSave"
      @cancel="closeCropEditor"
    />
  </div>
</template>

<style scoped>
/* The badge picker is a native <details>: closed on open, no extra state.
   Safari still paints the default triangle without this. */
.badge-picker > summary::-webkit-details-marker {
  display: none;
}
.badge-picker[open] .badge-chevron {
  transform: rotate(180deg);
}
.lbl {
  @apply mb-1 block text-xs font-semibold text-slate-500;
}
.inp {
  @apply w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-slate-900 focus:ring-1 focus:ring-slate-900;
}
.tl-tag {
  @apply inline-flex w-16 shrink-0 items-center justify-center rounded-md bg-white px-2 py-1.5 text-xs font-semibold text-slate-500 ring-1 ring-slate-200;
}
.ai-btn {
  @apply inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-indigo-500 to-violet-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:-translate-y-px hover:shadow disabled:cursor-not-allowed disabled:opacity-50;
}
.tab-btn {
  @apply px-1 opacity-80 transition hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-25;
}
.ord-btn {
  @apply flex h-4 w-5 items-center justify-center text-[9px] leading-none text-slate-400 transition hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-25;
}
.btn-primary {
  @apply rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50;
}
.btn-ghost {
  @apply rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50;
}
.icon-btn {
  @apply rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800;
}
.icon-btn-danger {
  @apply rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600;
}
.t-enter-active,
.t-leave-active {
  transition: opacity 0.2s ease;
}
.t-enter-from,
.t-leave-to {
  opacity: 0;
}
</style>
