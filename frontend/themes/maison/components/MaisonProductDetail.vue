<script setup lang="ts">
import { imgUrl } from '~/utils/image'
// ─────────────────────────────────────────────────────────────────────────
// MaisonProductDetail — the dish opened from its card: a warm cream plate
// over a wine veil (a bottom sheet on phones). Full photo, full description,
// every badge and the same add / − qty + control as the card. Same modal
// behaviour as the other themes' detail sheets; only the look is Maison's.
// ─────────────────────────────────────────────────────────────────────────
import { ui, type MenuItem } from '~/data/menu'
import { visibleBadges } from '~/data/badges'
import { maisonDetail, maisonOrder } from '~/themes/maison/config'

const props = defineProps<{ item: MenuItem | null }>()
const emit = defineEmits<{ close: [] }>()

const { t, lang } = useLanguage()
const order = useOrderStore()
const brand = useBrand() // ordering (cart) = paid plans only

// A sheet has more room than a card, so it shows up to four badges.
const badges = computed(() => (props.item ? visibleBadges(props.item, 4) : []))
const fmt = (n: number) => n.toLocaleString('fr-FR')
const soldOut = computed(() => props.item?.available === false)
const description = computed(() => (props.item ? t(props.item.description).trim() : ''))
const hasPhoto = computed(() => !!props.item && props.item.showImage !== false && !!props.item.image)

const onKey = (e: KeyboardEvent) => {
  if (e.key === 'Escape') emit('close')
}
// Lock the page behind the sheet while it is open.
watch(
  () => props.item,
  (val) => {
    if (typeof document === 'undefined') return
    document.body.style.overflow = val ? 'hidden' : ''
  },
)
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  if (typeof document !== 'undefined') document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <Transition name="ms-fade">
      <div v-if="item" class="maison-theme fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6">
        <div class="absolute inset-0 bg-[rgba(84,28,46,0.45)] backdrop-blur-[3px]" @click="emit('close')" />

        <Transition name="ms-sheet" appear>
          <div
            v-if="item"
            class="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[1.75rem] bg-[#FFFBFC] shadow-[0_40px_90px_-40px_rgba(84,28,46,0.6)] sm:max-h-[86vh] sm:flex-row sm:rounded-[1.75rem]"
            role="dialog"
            aria-modal="true"
            :aria-label="t(item.name)"
          >
            <!-- Photograph -->
            <div v-if="hasPhoto" class="relative shrink-0 bg-[#EEDDE3] sm:w-[48%]">
              <img
                decoding="async"
                :src="imgUrl(item.imageHiRes || item.image, 1200)"
                :alt="t(item.name)"
                class="aspect-[4/3] w-full object-cover sm:aspect-auto sm:h-full"
                :class="{ 'opacity-60 grayscale': soldOut }"
              />
            </div>

            <!-- Close: floats over the photo on phones, sits in the copy otherwise -->
            <button
              type="button"
              class="absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center rounded-full bg-[#FFFBFC]/90 text-[#2C1B22] shadow-sm backdrop-blur transition hover:bg-[#FFFBFC] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8C304A]"
              :aria-label="t(maisonDetail.close)"
              @click="emit('close')"
            >
              <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>

            <!-- Copy -->
            <div class="flex min-w-0 flex-1 flex-col overflow-y-auto p-6 sm:p-8 sm:pt-14">
              <div v-if="badges.length || soldOut" class="mb-3 flex flex-wrap items-center gap-2">
                <template v-if="!soldOut">
                  <span
                    v-for="b in badges"
                    :key="b.key"
                    class="inline-flex items-center rounded-full bg-[#8C304A] px-2.5 py-1 font-sans text-[10px] font-bold tracking-wide text-[#FFFBFC]"
                  >{{ t(b.text) }}</span>
                </template>
                <span
                  v-else
                  class="inline-flex items-center rounded-full bg-[#FFFBFC] px-2.5 py-1 font-sans text-[10px] font-bold tracking-wide text-[#A33D4C] ring-1 ring-[#A33D4C]/30"
                >{{ t(ui.soldOut) }}</span>
              </div>

              <h2 class="text-balance font-serif text-3xl font-semibold leading-tight text-[#2C1B22] sm:text-4xl">
                {{ t(item.name) }}
              </h2>

              <p v-if="description" class="mt-4 whitespace-pre-line font-sans text-[15px] leading-relaxed text-[#74656B]">
                {{ description }}
              </p>

              <div class="mt-auto pt-8">
                <div class="flex items-center justify-between gap-4 border-t border-[#DDCED3] pt-5">
                  <p class="font-serif text-2xl font-bold leading-none text-[#8C304A] sm:text-3xl">
                    {{ fmt(item.price) }}<span class="ml-1 text-base font-semibold text-[#8C304A]/70">{{ ui.currency[lang] }}</span>
                  </p>

                  <ClientOnly>
                    <template v-if="brand.ordering">
                      <div v-if="order.qtyOf(item.id) > 0" class="flex items-center gap-1 rounded-full bg-[#EEDDE3] p-1">
                        <button
                          type="button"
                          class="grid h-10 w-10 place-items-center rounded-full text-[#2C1B22] transition hover:bg-white"
                          :aria-label="t(maisonDetail.less)"
                          @click="order.dec(item.id)"
                        >
                          <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M5 12h14" stroke-linecap="round" /></svg>
                        </button>
                        <span class="min-w-6 text-center font-serif text-base font-bold text-[#2C1B22]">{{ order.qtyOf(item.id) }}</span>
                        <button
                          type="button"
                          class="grid h-10 w-10 place-items-center rounded-full bg-[#8C304A] text-[#FFFBFC] transition hover:bg-[#74263E]"
                          :aria-label="t(maisonDetail.more)"
                          @click="order.add(item.id)"
                        >
                          <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke-linecap="round" /></svg>
                        </button>
                      </div>
                      <button
                        v-else-if="!soldOut"
                        type="button"
                        class="inline-flex items-center gap-2 rounded-full bg-[#8C304A] px-6 py-3.5 font-sans text-sm font-semibold text-[#FFFBFC] shadow-[0_12px_22px_-10px_rgba(140,48,74,0.9)] transition hover:bg-[#74263E] active:scale-95"
                        @click="order.add(item.id)"
                      >
                        <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke-linecap="round" /></svg>
                        {{ t(maisonOrder.add) }}
                      </button>
                    </template>
                  </ClientOnly>
                </div>
              </div>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>
