// ─────────────────────────────────────────────────────────────────────────
// Maison theme configuration
//
// "Maison" (themeId: "maison") is the flagship, immersive luxury experience —
// a completely independent design from both Aria and Atelier. It is rendered
// by themes/maison/layouts/MaisonExperience.vue and reads ALL data from the
// shared Pinia stores, so switching themes never changes data, language,
// search or order logic. This file owns everything specific to the Maison
// look: branding, palette tokens and the editorial copy that turns the menu
// into a story.
//
// Design language: luxury lifestyle / food magazine. Ivory + chocolate + gold.
// Inspiration: Aman, Aesop, Louis Vuitton, Four Seasons, Kinfolk, Michelin.
// ─────────────────────────────────────────────────────────────────────────
import type { LocalizedText } from '~/data/menu'

export const maisonThemeId = 'maison' as const

/** Warm ivory / chocolate / soft-gold palette — intentionally unlike Aria & Atelier. */
// Organic-family palette: warm cream, sage-green accent, natural walnut wood.
export const maisonColors = {
  ivory: '#F5EFF1', // page background (warm cream)
  warmWhite: '#FFFBFC', // elevated light surfaces
  chocolate: '#2C1B22', // warm bark — body text
  espresso: '#541C2E', // walnut wood — dark bands/surfaces
  gold: '#7E8C57', // sage green — botanical accent
  goldSoft: '#A7B37B', // light sage
  olive: '#7E8C57', // sage
  warmGray: '#74656B', // muted text
  line: '#DDCED3', // hairlines
} as const

/** Restaurant branding shown across the Maison experience. */
export const maisonBrand = {
  name: 'TUN LAHMAJO',
  monogram: 'TL',
  city: { AM: 'Երևան', EN: 'Yerevan', RU: 'Ереван' } satisfies LocalizedText,
  kicker: {
    AM: 'Հայկական տուն',
    EN: 'An Armenian House',
    RU: 'Армянский дом',
  } satisfies LocalizedText,
  tagline: {
    AM: 'Ավանդույթ, հյուրընկալություն և համ՝ սերնդեսերունդ',
    EN: 'Tradition, hospitality and flavor, passed down through generations',
    RU: 'Традиция, гостеприимство и вкус, передаваемые из поколения в поколение',
  } satisfies LocalizedText,
  rating: '4.9',
  reviews: {
    AM: '320 կարծիք',
    EN: '320 reviews',
    RU: '320 отзывов',
  } satisfies LocalizedText,
  hours: '09:00 — 23:00',
} as const

/** Hero "enter the house" copy. */
export const maisonHero = {
  welcome: { AM: 'Բարի գալուստ', EN: 'Welcome to', RU: 'Добро пожаловать в' } satisfies LocalizedText,
  enter: { AM: 'Բացել ընտրացանկը', EN: 'Enter the menu', RU: 'Открыть меню' } satisfies LocalizedText,
  scroll: { AM: 'Թերթեք', EN: 'Scroll to explore', RU: 'Листайте' } satisfies LocalizedText,
} as const

/** "Today's recommendation" + "Chef's selection" section copy. */
export const maisonRecommendation = {
  kicker: { AM: 'Օրվա առաջարկ', EN: "Today's Recommendation", RU: 'Рекомендация дня' } satisfies LocalizedText,
  note: {
    AM: 'Շեֆի անձնական ընտրությունը այսօրվա համար',
    EN: "The chef's personal choice for today",
    RU: 'Личный выбор шефа на сегодня',
  } satisfies LocalizedText,
} as const

export const maisonChefSelection = {
  kicker: { AM: 'Շեֆի ընտրանին', EN: "The Chef's Selection", RU: 'Выбор шефа' } satisfies LocalizedText,
  title: {
    AM: 'Տան առանձնահատուկ ուտեստները',
    EN: 'Signatures of the house',
    RU: 'Фирменные блюда дома',
  } satisfies LocalizedText,
} as const

/** Category index intro. */
export const maisonCategories = {
  kicker: { AM: 'Ընտրացանկ', EN: 'The Menu', RU: 'Меню' } satisfies LocalizedText,
  title: {
    AM: 'Ուսումնասիրեք մեր ընտրացանկը',
    EN: 'Explore our collection',
    RU: 'Изучите нашу коллекцию',
  } satisfies LocalizedText,
  explore: { AM: 'Բացել', EN: 'Explore', RU: 'Открыть' } satisfies LocalizedText,
  dishesWord: { AM: 'ապրանք', EN: 'items', RU: 'товаров' } satisfies LocalizedText,
  back: { AM: 'Բոլոր բաժինները', EN: 'All sections', RU: 'Все разделы' } satisfies LocalizedText,
  /** Tapping the active chapter opens this list (jump to a category). */
  jumpTitle: { AM: 'Անցնել կատեգորիային', EN: 'Jump to a category', RU: 'Перейти к категории' } satisfies LocalizedText,
} as const

/** Alcohol gets its own label inside the Drinks level (data unchanged). */
export const maisonAlcoholTitle: LocalizedText = {
  AM: 'Ալկոհոլ',
  EN: 'The Cellar',
  RU: 'Погреб',
}

/** Search reveal copy. */
export const maisonSearch = {
  placeholder: { AM: 'Որոնել ուտեստ…', EN: 'Search a dish…', RU: 'Поиск блюда…' } satisfies LocalizedText,
  open: { AM: 'Որոնում', EN: 'Search', RU: 'Поиск' } satisfies LocalizedText,
  results: { AM: 'Արդյունքներ', EN: 'Results', RU: 'Результаты' } satisfies LocalizedText,
  clear: { AM: 'Մաքրել', EN: 'Clear', RU: 'Очистить' } satisfies LocalizedText,
} as const

/** Order / basket drawer copy. */
export const maisonOrder = {
  title: { AM: 'Ձեր ընտրությունը', EN: 'Your Selection', RU: 'Ваш выбор' } satisfies LocalizedText,
  subtitle: { AM: 'Պատրաստ մատուցողին ցույց տալու', EN: 'Ready to show your waiter', RU: 'Готово показать официанту' } satisfies LocalizedText,
  empty: {
    AM: 'Ձեր ընտրությունը դեռ դատարկ է։ Թերթեք ընտրացանկը և ավելացրեք ձեր սիրելի ուտեստները։',
    EN: 'Your selection is still empty. Browse the menu and add your favorites.',
    RU: 'Ваш выбор пока пуст. Пролистайте меню и добавьте любимые блюда.',
  } satisfies LocalizedText,
  itemsWord: { AM: 'ապրանք', EN: 'items', RU: 'товаров' } satisfies LocalizedText,
  view: { AM: 'Ընտրություն', EN: 'Selection', RU: 'Выбор' } satisfies LocalizedText,
  add: { AM: 'Ավելացնել', EN: 'Add to selection', RU: 'Добавить' } satisfies LocalizedText,
} as const

/** Dish detail sheet (opened from a card). */
export const maisonDetail = {
  close: { AM: 'Փակել', EN: 'Close', RU: 'Закрыть' } satisfies LocalizedText,
  less: { AM: 'Պակասեցնել', EN: 'Remove one', RU: 'Убрать одну' } satisfies LocalizedText,
  more: { AM: 'Ավելացնել ևս մեկը', EN: 'Add one more', RU: 'Добавить ещё' } satisfies LocalizedText,
  open: { AM: 'Բացել մանրամասները', EN: 'Open details', RU: 'Открыть подробности' } satisfies LocalizedText,
} as const

/** Footer closing line. */
export const maisonFooterNote: LocalizedText = {
  AM: 'Պատրաստված է սիրով, ամեն օր',
  EN: 'Crafted with love, every day',
  RU: 'Создано с любовью, каждый день',
}
