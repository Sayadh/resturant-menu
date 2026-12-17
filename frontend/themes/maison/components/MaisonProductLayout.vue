<script setup lang="ts">
import { imgUrl } from '~/utils/image'
// ─────────────────────────────────────────────────────────────────────────
// MaisonProductLayout — Warm & Family premium menu grid.
// Every dish is an elevated, rounded card on warm cream: soft shadow, a large
// rounded photo, friendly serif name, terracotta price and a rounded olive add
// control. Gentle hover lift. Clean, readable, cozy. Data comes from the shared
// order store; the presentation is entirely this theme's.
// ─────────────────────────────────────────────────────────────────────────
import { type MenuCategory, type MenuItem, ui } from '~/data/menu'
import { visibleBadges } from '~/data/badges'
import { vReveal } from '~/themes/maison/animations'
import { maisonDetail } from '~/themes/maison/config'

const props = defineProps<{ category: MenuCategory }>()
// Photo and text open the dish detail; the add / qty controls stay separate.
const emit = defineEmits<{ open: [item: MenuItem] }>()

const { t, lang } = useLanguage()
const order = useOrderStore()
const brand = useBrand() // ordering (cart) = paid plans only

const fmt = (n: number) => n.toLocaleString('fr-FR')
const initial = (item: MenuItem) => t(item.name).trim().charAt(0)
const soldOut = (item: MenuItem) => item.available === false
</script>

<template>
  <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
    <article
      v-for="(item, i) in category.items"
      :key="item.id"
      v-reveal="Math.min(i, 5)"
      class="group flex flex-col overflow-hidden rounded-[1.75rem] border border-[#DDCED3] bg-[#FFFBFC] shadow-[0_24px_44px_-30px_rgba(84,28,46,0.42)] transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_36px_64px_-30px_rgba(84,28,46,0.55)]"
      :class="item.showImage === false ? 'self-start' : ''"
    >
      <!-- photo (opens the detail) -->
      <div
        v-if="item.showImage !== false"
        class="relative cursor-pointer overflow-hidden"
        role="button"
        tabindex="0"
        :aria-label="`${t(maisonDetail.open)}: ${t(item.name)}`"
        @click="emit('open', item)"
        @keydown.enter.prevent="emit('open', item)"
        @keydown.space.prevent="emit('open', item)"
      >
        <img loading="lazy" decoding="async"
          v-if="item.image"
          :src="imgUrl(item.image, 600)"
          :alt="t(item.name)"
          class="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-[1.06]"
          :class="soldOut(item) ? 'opacity-60 grayscale' : ''"
        />
        <div
          v-else
          class="flex aspect-[4/3] w-full items-center justify-center"
          style="background: radial-gradient(circle at 50% 35%, #EEDDE3, #DDCED3)"
          aria-hidden="true"
        >
          <span class="font-serif text-6xl text-[#8C304A]/40">{{ initial(item) }}</span>
        </div>

        <span
          v-for="(b, bi) in visibleBadges(item)"
          :key="b.key"
          class="absolute left-3 inline-flex items-center rounded-full bg-[#8C304A] px-2.5 py-1 font-sans text-[10px] font-bold tracking-wide text-[#FFFBFC] shadow-sm"
          :class="bi === 0 ? 'top-3' : 'top-[3.1rem]'"
        >
          {{ t(b.text) }}
        </span>

        <div v-if="soldOut(item)" class="absolute inset-0 flex items-center justify-center bg-[#541C2E]/45">
          <span class="rounded-full bg-[#FFFBFC]/90 px-4 py-1.5 font-sans text-[11px] font-bold tracking-wide text-[#A33D4C]">{{ t(ui.soldOut) }}</span>
        </div>
      </div>

      <!-- body -->
      <div class="flex flex-1 flex-col p-5">
        <!-- badge / sold-out kept visible on image-less cards -->
        <div
          v-if="item.showImage === false && (visibleBadges(item).length || soldOut(item))"
          class="mb-2.5 flex flex-wrap items-center gap-2"
        >
          <span
            v-for="b in visibleBadges(item)"
            :key="b.key"
            class="inline-flex items-center rounded-full bg-[#8C304A] px-2.5 py-1 font-sans text-[10px] font-bold tracking-wide text-[#FFFBFC]"
          >{{ t(b.text) }}</span>
          <span
            v-if="soldOut(item)"
            class="inline-flex items-center rounded-full bg-[#FFFBFC] px-2.5 py-1 font-sans text-[10px] font-bold tracking-wide text-[#A33D4C] ring-1 ring-[#A33D4C]/30"
          >{{ t(ui.soldOut) }}</span>
        </div>

        <!-- name + description (open the detail) -->
        <button
          type="button"
          class="-m-1 rounded-xl p-1 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8C304A]"
          @click="emit('open', item)"
        >
          <span class="block font-serif text-xl font-semibold leading-snug text-[#2C1B22] transition-colors group-hover:text-[#8C304A]">{{ t(item.name) }}</span>
          <span class="mt-2 line-clamp-2 font-sans text-[13px] leading-relaxed text-[#74656B]">{{ t(item.description) }}</span>
        </button>

        <div class="mt-auto flex items-center justify-between gap-3 pt-5">
          <span class="font-serif text-xl font-bold text-[#8C304A]">
            {{ fmt(item.price) }}<span class="ml-1 text-sm font-semibold text-[#8C304A]/70">{{ ui.currency[lang] }}</span>
          </span>

          <ClientOnly>
            <template v-if="brand.ordering">
              <div v-if="order.qtyOf(item.id) > 0" class="flex items-center gap-1 rounded-full bg-[#EEDDE3] p-1">
                <button type="button" class="grid h-8 w-8 place-items-center rounded-full text-[#2C1B22] transition hover:bg-white" aria-label="−" @click="order.dec(item.id)"><svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M5 12h14" stroke-linecap="round" /></svg></button>
                <span class="min-w-5 text-center font-serif text-sm font-bold text-[#2C1B22]">{{ order.qtyOf(item.id) }}</span>
                <button type="button" class="grid h-8 w-8 place-items-center rounded-full bg-[#8C304A] text-[#FFFBFC] transition hover:bg-[#74263E]" aria-label="+" @click="order.add(item.id)"><svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke-linecap="round" /></svg></button>
              </div>
              <button
                v-else-if="!soldOut(item)"
                type="button"
                class="grid h-11 w-11 place-items-center rounded-full bg-[#8C304A] text-[#FFFBFC] shadow-[0_12px_22px_-10px_rgba(140,48,74,0.9)] transition hover:-translate-y-0.5 hover:bg-[#74263E] active:scale-95"
                aria-label="Add"
                @click="order.add(item.id)"
              >
                <!-- SVG, not a "+" glyph: a font's plus sits on the text baseline, below centre -->
                <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke-linecap="round" /></svg>
              </button>
            </template>
          </ClientOnly>
        </div>
      </div>
    </article>
  </div>
</template>
