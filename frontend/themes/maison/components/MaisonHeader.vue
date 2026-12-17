<script setup lang="ts">
import { imgUrl } from '~/utils/image'
// ─────────────────────────────────────────────────────────────────────────
// MaisonHeader — a floating glass bar that appears once the guest scrolls past
// the hero. Deep burgundy, rounded: brand mark, an inline search field (typing
// filters the menu straight away — no separate panel) and the selection pill.
// ─────────────────────────────────────────────────────────────────────────
import { maisonSearch } from '~/themes/maison/config'

const brand = useBrand()
const initial = computed(() => (brand.name || '?').trim().charAt(0).toUpperCase())

defineProps<{ visible: boolean; count: number; search: string }>()
const emit = defineEmits<{
  (e: 'update:search', value: string): void
  (e: 'open-order'): void
}>()

const { t } = useLanguage()
</script>

<template>
  <Transition name="ms-fade">
    <header v-show="visible" class="fixed inset-x-0 top-0 z-40 px-3 pt-1.5 sm:px-6 sm:pt-2">
      <div
        class="mx-auto flex max-w-5xl items-center gap-1.5 rounded-full border border-[#FFFBFC]/10 bg-[#3E1421]/95 p-1 shadow-[0_18px_44px_-24px_rgba(44,12,22,0.75)] backdrop-blur-xl sm:gap-2 sm:p-1.5"
      >
        <!-- Brand mark -->
        <a href="#top" class="shrink-0" :aria-label="brand.name">
          <span class="grid h-8 w-8 place-items-center overflow-hidden rounded-full bg-[#FFFBFC]/[0.08] font-serif text-sm font-bold text-[#B99768] ring-1 ring-[#B99768]/40">
            <img v-if="brand.logo" :src="imgUrl(brand.logo, 256)" alt="" class="h-full w-full object-cover" />
            <template v-else>{{ initial }}</template>
          </span>
        </a>

        <!-- Inline search — the only search entry point -->
        <div class="relative min-w-0 flex-1">
          <!-- Opacity steps off Tailwind's scale (8, 12) need the [0.08] form:
               "/8" generates no CSS, which left the browser's white field
               under white text. -->
          <input
            :value="search"
            type="search"
            enterkeyhint="search"
            :placeholder="t(maisonSearch.placeholder)"
            class="ms-search w-full appearance-none rounded-full border border-[#FFFBFC]/[0.12] bg-[#FFFBFC]/[0.08] h-8 py-0 pl-3.5 pr-9 font-serif text-[15px] text-[#FFFBFC] caret-[#B99768] placeholder:text-[#E2D2D7]/50 transition focus:border-[#B99768]/60 focus:bg-[#FFFBFC]/[0.12] focus:outline-none"
            @input="emit('update:search', ($event.target as HTMLInputElement).value)"
          />
          <!-- Clear (replaces the browser's own blue cross) -->
          <button
            v-if="search"
            type="button"
            class="absolute right-1 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-[#E2D2D7] transition hover:bg-[#FFFBFC]/10 hover:text-[#FFFBFC]"
            :aria-label="t(maisonSearch.clear)"
            @click="emit('update:search', '')"
          >
            <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          <svg
            v-else
            viewBox="0 0 24 24"
            class="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#E2D2D7]/60"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4.3-4.3" stroke-linecap="round" />
          </svg>
        </div>

        <!-- Selection -->
        <button
          type="button"
          class="relative grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#A8865B] text-[#2C1B22] shadow-[0_10px_20px_-10px_rgba(44,12,22,0.8)] transition hover:bg-[#96754E]"
          aria-label="Selection"
          @click="emit('open-order')"
        >
          <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
            <path d="M6 7h12l-1 13H7L6 7z" stroke-linejoin="round" />
            <path d="M9 7a3 3 0 0 1 6 0" stroke-linecap="round" />
          </svg>
          <span
            v-if="count > 0"
            class="absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#FFFBFC] px-1 font-sans text-[10px] font-bold leading-none text-[#8C304A] ring-2 ring-[#3E1421]"
          >{{ count }}</span>
        </button>
      </div>
    </header>
  </Transition>
</template>
