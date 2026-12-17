<script setup lang="ts">
// ─────────────────────────────────────────────────────────────────────────
// Maison — root experience layout
//
// Orchestrates the immersive, magazine-style journey and owns the page state.
// All menu DATA, language, search and order LOGIC come from the shared stores
// and composables — exactly like Aria and Atelier — only the presentation and
// the storytelling flow differ. Flow: Welcome → Story → Today's Recommendation
// → Chef's Selection → Categories → Products → Order.
// ─────────────────────────────────────────────────────────────────────────
import { type MenuItem, type MenuCategory, type LocalizedText } from '~/data/menu'
import { imgUrl } from '~/utils/image'
import {
  maisonAlcoholTitle,
  maisonCategories,
} from '~/themes/maison/config'
import { vReveal } from '~/themes/maison/animations'
import '~/themes/maison/styles/maison.css'

import MaisonLoading from '../components/MaisonLoading.vue'
import MaisonHeader from '../components/MaisonHeader.vue'
import MaisonHero from '../components/MaisonHero.vue'
import MaisonCategorySection from '../components/MaisonCategorySection.vue'
import MaisonProductLayout from '../components/MaisonProductLayout.vue'
import MaisonBasket from '../components/MaisonBasket.vue'
import MaisonOrderDrawer from '../components/MaisonOrderDrawer.vue'
import MaisonEmptyState from '../components/MaisonEmptyState.vue'
import MaisonFooter from '../components/MaisonFooter.vue'
import MaisonProductDetail from '../components/MaisonProductDetail.vue'

const { t } = useLanguage()
const store = useMenuStore()
const order = useOrderStore()

// No local texture asset — empty lets MaisonCategorySection show its gradient.
const fallbackTexture = ''

// Three "chapters" derived from the data (no data change):
// Cuisine → level food · Drinks → drinks/soft · Cellar → drinks/alcohol.
interface View {
  key: string
  title: LocalizedText
  level: string
  group?: 'soft' | 'alcohol'
}
const views = computed<View[]>(() => {
  const out: View[] = []
  for (const lv of store.levels) {
    if (lv.id === 'drinks') {
      out.push({ key: 'drinks-soft', title: lv.title, level: lv.id, group: 'soft' })
      out.push({ key: 'drinks-alcohol', title: maisonAlcoholTitle, level: lv.id, group: 'alcohol' })
    } else {
      out.push({ key: lv.id, title: lv.title, level: lv.id })
    }
  }
  return out
})

const activeKey = ref(views.value[0]?.key ?? 'food')
const activeView = computed(() => views.value.find((v) => v.key === activeKey.value) ?? views.value[0])

const search = ref('')
const orderOpen = ref(false)
// Dish opened from a card (photo or text) — shown in MaisonProductDetail.
const selected = ref<MenuItem | null>(null)
const ready = ref(false)
const scrolled = ref(false)

const baseCategories = computed(() =>
  activeView.value ? store.categoriesOf(activeView.value.level, activeView.value.group) : [],
)

// Filtered categories (search across name + description, all languages).
const filteredCategories = computed<MenuCategory[]>(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return baseCategories.value
  return baseCategories.value
    .map((cat) => ({
      ...cat,
      items: cat.items.filter((item) =>
        [item.name.AM, item.name.EN, item.name.RU, item.description.AM, item.description.EN, item.description.RU]
          .join(' ')
          .toLowerCase()
          .includes(q),
      ),
    }))
    .filter((cat) => cat.items.length > 0)
})

const isSearching = computed(() => search.value.trim().length > 0)
const hasResults = computed(() => filteredCategories.value.length > 0)

// Category's own uploaded banner takes priority; only fall back to a product
// photo (then a texture) if the category has no image of its own.
const categoryImage = (cat: MenuCategory) => {
  if (cat.image) return cat.image
  const withPhoto = cat.items.find((i) => i.showImage !== false && i.image)
  return withPhoto?.image || fallbackTexture
}

// ── interactions ─────────────────────────────────────────────
// Fixed header height (MaisonHeader) — keep in sync with its padding/sizes
// and the sticky bar's top-[…] below.
const HEADER_H = { phone: 48, wide: 54 } as const
const scrollToId = (id: string) => {
  const el = document.getElementById(id)
  if (!el) return
  // Measured, not guessed: header + the sticky chapter bar (its height
  // changes while the category list is open).
  const header = window.innerWidth < 640 ? HEADER_H.phone : HEADER_H.wide
  const bar = document.getElementById('ms-chapters')?.offsetHeight ?? 60
  // GAP keeps the target clear of the sticky bar (same as the list's pt-5).
  const GAP = 20
  const top = window.scrollY + el.getBoundingClientRect().top - header - bar - GAP
  window.scrollTo({ top: Math.max(top, 0), behavior: 'smooth' })
}
const enterMenu = () => scrollToId('ms-collection')
const exploreCategory = (cat: MenuCategory) => scrollToId(`ms-products-${cat.id}`)

// Category jump list: tap the ACTIVE chapter → its categories drop down
// under the bar → tap one → scroll to that category's band.
const catsOpen = ref(false)
const onChapterTap = (key: string) => {
  if (key === activeKey.value) {
    catsOpen.value = !catsOpen.value
    return
  }
  catsOpen.value = false
  selectView(key)
}
const jumpToCategory = (cat: MenuCategory) => {
  catsOpen.value = false
  search.value = ''
  // Close first, then measure: the bar is shorter once the list is gone.
  nextTick(() => scrollToId(`ms-cat-${cat.id}`))
}
const onKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') catsOpen.value = false
}

const selectView = (key: string) => {
  if (key === activeKey.value) return
  activeKey.value = key
  search.value = ''
  const firstId = baseCategories.value[0]?.id ?? ''
  nextTick(() => {
    // Land on the first category's band (its title), not past it on the dishes.
    if (firstId) scrollToId(`ms-cat-${firstId}`)
    else scrollToId('ms-collection')
  })
}

// Show the slim header only after the hero is scrolled past.
const onScroll = () => {
  scrolled.value = window.scrollY > window.innerHeight * 0.7
}

let readyTimer: ReturnType<typeof setTimeout> | null = null
onMounted(() => {
  // Defensive: clear any body scroll-lock a previous overlay/theme may have left.
  if (import.meta.client) document.body.style.overflow = ''
  // Render content immediately; lift the intro veil shortly after so it can
  // never trap scrolling/interaction if something delays mount.
  readyTimer = setTimeout(() => {
    ready.value = true
  }, 400)
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('keydown', onKeydown)
  onScroll()
})
watch(
  () => store.levels,
  () => {
    if (!views.value.find((v) => v.key === activeKey.value)) activeKey.value = views.value[0]?.key ?? ''
  },
  { deep: true },
)
onBeforeUnmount(() => {
  if (readyTimer) clearTimeout(readyTimer)
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div id="top" class="maison-theme relative flex min-h-screen flex-col overflow-x-clip font-sans">
    <!-- First-load veil -->
    <Transition name="ms-veil">
      <MaisonLoading v-if="!ready" />
    </Transition>

    <!-- Slim fixed header (after hero) -->
    <MaisonHeader
      v-model:search="search"
      :visible="scrolled"
      :count="order.count"
      @open-order="orderOpen = true"
    />

    <!-- 1 · Welcome -->
    <MaisonHero @enter="enterMenu" />

    <!-- When searching, collapse the editorial chapters and show results. -->
    <template v-if="!isSearching">
    </template>

    <!-- 5 · Categories + 6 · Products -->
    <section id="ms-collection" class="bg-[#F5EFF1] pt-20 sm:pt-28">
      <!-- Collection intro -->
      <div class="mx-auto max-w-6xl px-5 text-center sm:px-8">
        <p v-reveal class="ms-eyebrow font-sans text-[11px] font-semibold text-[#8C304A]">{{ t(maisonCategories.kicker) }}</p>
        <h2 v-reveal="1" class="mt-5 text-balance font-serif text-4xl font-semibold text-[#2C1B22] sm:text-5xl">
          {{ t(maisonCategories.title) }}
        </h2>
      </div>

      <!-- Sticky chapter selector — stays pinned so guests can always switch -->
      <div id="ms-chapters" class="sticky top-[48px] z-30 mt-8 border-y border-[#DDCED3]/70 bg-[#F5EFF1]/90 backdrop-blur-md sm:top-[54px]">
        <!-- Scrolls horizontally when there are more chapters than fit. -->
        <div class="ms-scroll mx-auto max-w-6xl overflow-x-auto px-5 py-3.5 sm:px-8">
          <div class="mx-auto flex w-max min-w-full items-center justify-center gap-x-7 sm:gap-x-9">
          <button
            v-for="view in views"
            :key="view.key"
            type="button"
            class="relative inline-flex shrink-0 items-center gap-1 whitespace-nowrap pb-1 font-serif text-lg transition-colors duration-300 sm:text-xl"
            :class="activeKey === view.key ? 'text-[#2C1B22]' : 'text-[#9B9094] hover:text-[#74656B]'"
            :aria-expanded="activeKey === view.key ? catsOpen : undefined"
            :aria-controls="activeKey === view.key ? 'ms-cat-jump' : undefined"
            @click="onChapterTap(view.key)"
          >
            {{ t(view.title) }}
            <!-- The active chapter opens its category list -->
            <svg
              v-if="activeKey === view.key && baseCategories.length > 1"
              viewBox="0 0 24 24"
              class="h-4 w-4 text-[#8C304A] transition-transform duration-300"
              :class="{ 'rotate-180': catsOpen }"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              aria-hidden="true"
            ><path d="M6 9l6 6 6-6" stroke-linecap="round" stroke-linejoin="round" /></svg>
            <span
              v-if="activeKey === view.key"
              class="absolute -bottom-0.5 left-1/2 h-0.5 w-8 -translate-x-1/2 rounded-full bg-[#8C304A]"
              aria-hidden="true"
            />
          </button>
          </div>
        </div>

        <!-- Category jump list (drops down under the chapters) -->
        <Transition name="ms-fade">
          <nav
            v-if="catsOpen && baseCategories.length > 1"
            id="ms-cat-jump"
            class="border-t border-[#DDCED3]/70"
            :aria-label="t(maisonCategories.jumpTitle)"
          >
            <div class="mx-auto max-h-[50vh] max-w-6xl overflow-y-auto px-5 py-3 sm:px-8">
              <ul class="flex flex-wrap justify-center gap-2">
                <li v-for="cat in baseCategories" :key="cat.id">
                  <button
                    type="button"
                    class="inline-flex items-center gap-2 rounded-full border border-[#DDCED3] bg-[#FFFBFC] py-1.5 pl-1.5 pr-3.5 font-sans text-[13px] font-medium text-[#2C1B22] shadow-[0_6px_14px_-10px_rgba(84,28,46,0.5)] transition hover:border-[#8C304A]/40 hover:text-[#8C304A] active:scale-[0.97]"
                    @click="jumpToCategory(cat)"
                  >
                    <span class="grid h-7 w-7 shrink-0 place-items-center overflow-hidden rounded-full bg-[#EEDDE3] text-sm" aria-hidden="true">
                      <img v-if="cat.iconImage" :src="imgUrl(cat.iconImage, 96)" alt="" class="h-full w-full object-cover" />
                      <template v-else>{{ cat.icon }}</template>
                    </span>
                    {{ t(cat.title) }}
                    <span class="text-[11px] text-[#9B9094]">{{ cat.items.length }}</span>
                  </button>
                </li>
              </ul>
            </div>
          </nav>
        </Transition>
      </div>

      <!-- Search results -->
      <div v-if="isSearching" class="mx-auto max-w-6xl px-5 pb-24 pt-16 sm:px-8">
        <template v-if="hasResults">
          <div v-for="cat in filteredCategories" :key="cat.id" class="mb-20">
            <h3 class="mb-10 text-center font-serif text-3xl text-[#2C1B22]">{{ t(cat.title) }}</h3>
            <MaisonProductLayout :category="cat" @open="selected = $event" />
          </div>
        </template>
        <MaisonEmptyState v-else />
      </div>

      <!-- Browsing: each category is its own landing band + products -->
      <div v-else class="pt-5 sm:pt-8">
        <div v-for="(cat, i) in baseCategories" :id="`ms-cat-${cat.id}`" :key="cat.id">
          <MaisonCategorySection
            :category="cat"
            :image="categoryImage(cat)"
            :mobile-image="cat.mobileImage || categoryImage(cat)"
            :index="i"
            @explore="exploreCategory(cat)"
          />
          <div :id="`ms-products-${cat.id}`" class="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
            <MaisonProductLayout :category="cat" @open="selected = $event" />
          </div>
        </div>
      </div>
    </section>

    <div class="mt-auto">
      <MaisonFooter />
    </div>

    <!-- Overlays -->
    <MaisonBasket @open="orderOpen = true" />
    <MaisonOrderDrawer :open="orderOpen" @close="orderOpen = false" />
    <MaisonProductDetail :item="selected" @close="selected = null" />
    <WifiButton theme="maison" />
  </div>
</template>
