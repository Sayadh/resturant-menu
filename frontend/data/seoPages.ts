// ─────────────────────────────────────────────────────────────────────────
// Keyword-targeted SEO landing (pillar) pages. Rendered through the shared
// <SeoLandingPage> component. Rich, unique content per page (not thin) so each
// genuinely earns rankings: multiple sections + a real FAQ per page.
// Adding a page = one entry here + a 3-line page file under pages/.
//
// i18n: Armenian is the base content (served at /<slug>); `i18n.ru` / `i18n.en`
// hold the full translation — including <title> and description — served at
// /ru/<slug> and /en/<slug>, each with hreflang alternates (useI18nSeo).
// ─────────────────────────────────────────────────────────────────────────
import type { FaqItem } from './seo'

export interface SeoContent {
  h1: string
  intro: string
  sections: { h2: string; body: string }[]
  faq: FaqItem[]
}

/** A translation carries its own <title>/description so /ru and /en URLs rank
 *  in their own language (hreflang alternates must not share Armenian meta). */
export interface SeoLocaleContent extends SeoContent {
  title: string
  description: string
}

export interface SeoPage extends SeoContent {
  slug: string
  keyword: string
  title: string // <title>
  description: string // meta description
  i18n?: { ru: SeoLocaleContent; en: SeoLocaleContent }
}

export type SeoLang = 'hy' | 'ru' | 'en'

export const seoPages: Record<string, SeoPage> = {
  'qr-menu': {
    slug: 'qr-menu',
    keyword: 'QR Menu',
    title: 'QR Menu ռեստորանի համար | Ստեղծել QR մենյու — menus.am',
    description:
      'Ստեղծեք QR Menu ձեր ռեստորանի կամ սրճարանի համար՝ 3 լեզվով, AI թարգմանությամբ և ակնթարթային թարմացումներով։ 30 օր անվճար, առանց բանկային քարտի։',
    h1: 'QR Menu ձեր ռեստորանի համար',
    intro:
      'QR Menu-ն ժամանակակից թվային մենյու է, որը հաճախորդը բացում է հեռախոսով՝ սեղանի QR կոդը սկանավորելով։ Առանց թղթի, առանց հավելվածի՝ մաքուր, արագ և միշտ արդիական։ menus.am-ում ձեր QR Menu-ն պատրաստ կլինի րոպեների ընթացքում՝ 3 լեզվով և պրոֆեսիոնալ դիզայնով, իսկ առաջին 30 օրն անվճար է։',
    sections: [
      { h2: 'Ինչ է QR Menu-ն', body: 'QR Menu-ն ռեստորանի, սրճարանի կամ բարի մենյուն է թվային տեսքով՝ հասանելի QR կոդի միջոցով։ Հաճախորդը սկանավորում է կոդը հեռախոսի տեսախցիկով և ակնթարթորեն տեսնում ամբողջ մենյուն՝ լուսանկարներով, գներով և նկարագրություններով, առանց հավելված ներբեռնելու։' },
      { h2: 'Ինչպես է աշխատում QR Menu-ն', body: 'Դուք լրացնում եք մենյուն կառավարման վահանակից, համակարգը ստեղծում է ձեր մենյուի մշտական հասցեն (menus.am/ձեր-անունը) և QR կոդը, իսկ դուք տպում և տեղադրում եք այն սեղանների վրա։ Ցանկացած փոփոխություն՝ գին, նոր ուտեստ կամ «առկա չէ» նշում, հյուրը տեսնում է անմիջապես։' },
      { h2: 'Ինչ է տեսնում հյուրը', body: 'Հյուրը բացում է մենյուն իր լեզվով՝ հայերեն, ռուսերեն կամ անգլերեն, տեսնում է բաժիններն ու կատեգորիաները, լուսանկարները, գները դրամով և նկարագրությունները։ Կարող է որոնել ուտեստ, տեսնել՝ ինչն է այս պահին առկա, իսկ Professional փաթեթում՝ հավաքել ընտրածը զամբյուղում և ցույց տալ մատուցողին։' },
      { h2: 'QR Menu-ի առավելությունները', body: 'Գներն ու տեսականին թարմացվում են ակնթարթորեն՝ առանց վերատպելու, ախորժելի լուսանկարները մեծացնում են պատվերները, մենյուն աշխատում է 3 լեզվով, վաճառված ուտեստները կարելի է մեկ սեղմումով թաքցնել, իսկ տպագրության ծախսը գրեթե զրոյանում է։' },
      { h2: 'Ում համար է QR Menu-ն', body: 'Ռեստորաններ, սրճարաններ, հացատներ, բարեր, հյուրանոցներ, food court-եր և ամպային խոհանոցներ։ Որքան հաճախ եք փոխում գներն ու տեսականին և որքան շատ են օտարալեզու հյուրերը, այնքան մեծ է QR Menu-ի օգուտը։' },
      { h2: 'Ինչպես ստեղծել QR Menu քայլ առ քայլ', body: '1) Գրանցվեք menus.am-ում՝ 30 օր անվճար, առանց բանկային քարտի։ 2) Ընտրեք ձեր բրենդին համապատասխան դիզայն։ 3) Ավելացրեք բաժիններ, կատեգորիաներ և ապրանքներ՝ գներով, նկարագրություններով և լուսանկարներով. AI-ը կօգնի թարգմանել մենյուն և գրել նկարագրությունները։ 4) Ներբեռնեք QR կոդը և տպեք այն։' },
      { h2: 'Ինչպես տպել և տեղադրել QR կոդը', body: 'Տպեք կոդը առնվազն 3×3 սմ չափով, մուգ գույնով բաց ֆոնի վրա և թողեք դատարկ եզր շուրջը։ Տեղադրեք յուրաքանչյուր սեղանին (ստենդ կամ կպչուն պիտակ), մուտքի մոտ և ցուցափեղկին, կողքին գրեք «Սկանավորեք մենյուն»։ Տպելուց առաջ ստուգեք iPhone-ով և Android-ով։ QR կոդը մշտական է. մենյուն փոխելիս այն վերատպելու կարիք չկա։' },
      { h2: 'QR Menu vs թղթային մենյու', body: 'Թղթային մենյուն թանկ է վերատպելու առումով, արագ մաշվում է և ստատիկ է։ QR Menu-ն թարմացվում է անվճար՝ մեկ սեղմումով, միշտ մաքուր է և ցույց է տալիս իրական ժամանակի գներ ու հասանելիություն։ Շատ հաստատություններ պահում են մի քանի թղթային օրինակ, իսկ հիմնական մենյուն դարձնում են QR։' },
      { h2: 'QR Menu-ի գինը', body: 'Առաջին 30 օրն անվճար է՝ Professional փաթեթի բոլոր հնարավորություններով։ Այնուհետև՝ Starter՝ 4 900 ֏/ամիս (մինչև 250 ապրանք, 2 լեզու, 1 դիզայն), Professional՝ 9 900 ֏/ամիս (անսահմանափակ ապրանքներ, 3 լեզու, բոլոր դիզայնները, AI թարգմանություն և նկարագրություններ, գունավոր QR՝ լոգոյով) և Business՝ 29 900 ֏/ամսից։ Տարեկան վճարելիս մոտ 2 ամիսն անվճար է։' },
      { h2: 'Ինչու menus.am', body: 'menus.am-ը հայկական հարթակ է՝ հայերեն ինտերֆեյսով, գներով դրամով և տեղական աջակցությամբ։ Մենյուն աշխատում է հայերեն, ռուսերեն և անգլերեն, ունի պրեմիում դիզայններ և AI գործիքներ, իսկ փորձաշրջանից հետո էլ ձեր մենյուն հյուրերի համար չի անջատվում։' },
    ],
    faq: [
      { q: 'Ի՞նչ է QR Menu-ն', a: 'QR Menu-ն թվային մենյու է, որը բացվում է հեռախոսով՝ QR կոդը սկանավորելով, առանց թղթային մենյուի և առանց հավելված ներբեռնելու։' },
      { q: 'Ինչպե՞ս ստեղծել QR Menu', a: 'menus.am-ում գրանցվեք, ընտրեք դիզայն, լցրեք մենյուն կառավարման վահանակից և ներբեռնեք ձեր QR կոդը՝ պատրաստ տպելու։' },
      { q: 'Ի՞նչ արժե QR Menu-ն', a: 'Առաջին 30 օրն անվճար է։ Հետո՝ Starter՝ 4 900 ֏/ամիս, Professional՝ 9 900 ֏/ամիս, Business՝ 29 900 ֏/ամսից։' },
      { q: 'Կա՞ անվճար փորձաշրջան', a: 'Այո, 30 օր՝ Professional փաթեթի բոլոր հնարավորություններով և առանց բանկային քարտի։ Ժամկետից հետո մենյուն հյուրերի համար շարունակում է աշխատել, իսկ խմբագրելու համար պետք է ընտրել փաթեթ։' },
      { q: 'QR Menu-ն աշխատո՞ւմ է iPhone-ում և Android-ում։', a: 'Այո, QR Menu-ն բացվում է ցանկացած iPhone-ի կամ Android-ի տեսախցիկով՝ առանց հավելված ներբեռնելու։' },
      { q: 'Կարո՞ղ եմ ինքս թարմացնել մենյուն։', a: 'Այո, կառավարման վահանակից ցանկացած պահի կարող եք փոխել գներն ու ապրանքները, և փոփոխությունը երևում է անմիջապես։' },
      { q: 'Մենյուն փոխելիս պե՞տք է QR կոդը նորից տպել։', a: 'Ոչ։ QR կոդը տանում է ձեր մենյուի մշտական հասցեին, ուստի այն տպում եք մեկ անգամ։' },
      { q: 'Տեխնիկական գիտելիքներ պե՞տք են։', a: 'Ոչ։ Եթե կարող եք լրացնել ձև և վերբեռնել լուսանկար, կարող եք ստեղծել QR Menu։ Անհրաժեշտության դեպքում մեր թիմը կօգնի։' },
    ],
    i18n: {
      ru: {
        title: 'QR-меню для ресторана и кафе — создать QR Menu | menus.am',
        description:
          'Создайте QR-меню для ресторана или кафе: 3 языка, AI-перевод, мгновенные обновления, цены в драмах. 30 дней бесплатно, без банковской карты.',
        h1: 'QR-меню для вашего ресторана',
        intro:
          'QR-меню (QR Menu) — это современное цифровое меню, которое гость открывает на телефоне, сканируя QR-код на столе. Без бумаги и без приложения — чисто, быстро и всегда актуально. На menus.am ваше QR-меню будет готово за минуты, на 3 языках и в профессиональном дизайне, а первые 30 дней — бесплатно.',
        sections: [
          { h2: 'Что такое QR-меню', body: 'QR-меню — это меню ресторана, кафе или бара в цифровом виде, доступное по QR-коду. Гость сканирует код камерой телефона и сразу видит всё меню — с фото, ценами и описаниями, без скачивания приложения.' },
          { h2: 'Как работает QR-меню', body: 'Вы заполняете меню в панели управления, система создаёт постоянный адрес меню (menus.am/ваше-название) и QR-код, а вы печатаете его и ставите на столы. Любое изменение — цена, новое блюдо или отметка «нет в наличии» — гость видит сразу.' },
          { h2: 'Что видит гость', body: 'Гость открывает меню на своём языке — армянском, русском или английском, видит разделы и категории, фото, цены в драмах и описания. Может найти блюдо через поиск, увидеть, что сейчас в наличии, а на тарифе Professional — собрать выбранное в корзину и показать официанту.' },
          { h2: 'Преимущества QR-меню', body: 'Цены и ассортимент обновляются мгновенно и без перепечатки, аппетитные фото увеличивают заказы, меню работает на 3 языках, проданные блюда скрываются одним нажатием, а расходы на печать почти исчезают.' },
          { h2: 'Кому подходит QR-меню', body: 'Ресторанам, кафе, пекарням, барам, отелям, фудкортам и dark kitchen. Чем чаще вы меняете цены и ассортимент и чем больше у вас иностранных гостей, тем больше пользы от QR-меню.' },
          { h2: 'Как создать QR-меню пошагово', body: '1) Зарегистрируйтесь на menus.am — 30 дней бесплатно, без банковской карты. 2) Выберите дизайн под ваш бренд. 3) Добавьте разделы, категории и товары — с ценами, описаниями и фото; AI поможет перевести меню и написать описания. 4) Скачайте QR-код и распечатайте его.' },
          { h2: 'Как распечатать и разместить QR-код', body: 'Печатайте код размером не меньше 3×3 см, тёмным цветом на светлом фоне и с пустым полем вокруг. Разместите его на каждом столе (подставка или наклейка), у входа и на витрине, добавьте подпись «Сканируйте меню». Перед печатью проверьте на iPhone и Android. QR-код постоянный: при изменении меню перепечатывать его не нужно.' },
          { h2: 'QR-меню или бумажное меню', body: 'Бумажное меню дорого перепечатывать, оно быстро изнашивается и не меняется. QR-меню обновляется бесплатно в один клик, всегда чистое и показывает актуальные цены и наличие. Многие заведения оставляют пару бумажных экземпляров, а основным делают QR-меню.' },
          { h2: 'Сколько стоит QR-меню', body: 'Первые 30 дней — бесплатно со всеми возможностями Professional. Далее: Starter — 4 900 ֏/мес (до 250 товаров, 2 языка, 1 дизайн), Professional — 9 900 ֏/мес (без ограничений по товарам, 3 языка, все дизайны, AI-перевод и AI-описания, цветной QR с логотипом) и Business — от 29 900 ֏/мес. При оплате за год около 2 месяцев — бесплатно.' },
          { h2: 'Почему menus.am', body: 'menus.am — армянская платформа: интерфейс на армянском, цены в драмах и местная поддержка. Меню работает на армянском, русском и английском, есть премиум-дизайны и AI-инструменты, а после пробного периода меню не отключается для гостей.' },
        ],
        faq: [
          { q: 'Что такое QR-меню?', a: 'QR-меню — это цифровое меню, которое открывается на телефоне сканированием QR-кода, без бумажного меню и без скачивания приложения.' },
          { q: 'Как создать QR-меню?', a: 'Зарегистрируйтесь на menus.am, выберите дизайн, заполните меню в панели управления и скачайте QR-код, готовый к печати.' },
          { q: 'Сколько стоит QR-меню?', a: 'Первые 30 дней бесплатно. Далее: Starter — 4 900 ֏/мес, Professional — 9 900 ֏/мес, Business — от 29 900 ֏/мес.' },
          { q: 'Есть ли бесплатный пробный период?', a: 'Да, 30 дней со всеми возможностями Professional и без банковской карты. После окончания меню продолжает работать для гостей, а для редактирования нужно выбрать тариф.' },
          { q: 'Работает ли QR-меню на iPhone и Android?', a: 'Да, QR-меню открывается камерой любого iPhone или Android без скачивания приложения.' },
          { q: 'Могу ли я сам обновлять меню?', a: 'Да, в панели управления вы в любой момент меняете цены и товары, и изменения видны сразу.' },
          { q: 'Нужно ли перепечатывать QR-код при изменении меню?', a: 'Нет. QR-код ведёт на постоянный адрес вашего меню, поэтому его печатают один раз.' },
          { q: 'Нужны ли технические знания?', a: 'Нет. Если вы умеете заполнить форму и загрузить фото, вы создадите QR-меню. При необходимости наша команда поможет.' },
        ],
      },
      en: {
        title: 'QR Menu for Restaurants & Cafés — Create a QR Code Menu | menus.am',
        description:
          'Create a QR code menu for your restaurant or café: 3 languages, AI translation, instant updates, prices in AMD. Free for 30 days, no credit card.',
        h1: 'QR Menu for your restaurant',
        intro:
          'A QR Menu is a modern digital menu the guest opens on their phone by scanning the QR code on the table. No paper, no app — clean, fast and always up to date. On menus.am your QR Menu is ready in minutes, in 3 languages with a professional design, and the first 30 days are free.',
        sections: [
          { h2: 'What is a QR Menu', body: 'A QR Menu is a restaurant, café or bar menu in digital form, accessible via a QR code. The guest scans the code with their phone camera and instantly sees the full menu — with photos, prices and descriptions, without downloading an app.' },
          { h2: 'How a QR Menu works', body: 'You fill in the menu in the admin panel, the system creates your menu’s permanent address (menus.am/your-name) and its QR code, and you print it and place it on the tables. Any change — a price, a new dish or a “sold out” mark — the guest sees right away.' },
          { h2: 'What the guest sees', body: 'The guest opens the menu in their language — Armenian, Russian or English — and sees sections and categories, photos, prices in dram and descriptions. They can search for a dish, see what is available right now and, on the Professional plan, collect their choice in a cart to show the waiter.' },
          { h2: 'Advantages of a QR Menu', body: 'Prices and items update instantly with no reprinting, appetizing photos increase orders, the menu works in 3 languages, sold-out dishes hide in one tap and printing costs almost disappear.' },
          { h2: 'Who a QR Menu is for', body: 'Restaurants, cafés, bakeries, bars, hotels, food courts and dark kitchens. The more often you change prices and items, and the more foreign guests you have, the more a QR Menu pays off.' },
          { h2: 'How to create a QR Menu step by step', body: '1) Sign up on menus.am — free for 30 days, no credit card. 2) Choose a design that fits your brand. 3) Add sections, categories and products with prices, descriptions and photos; AI helps translate the menu and write descriptions. 4) Download your QR code and print it.' },
          { h2: 'How to print and place the QR code', body: 'Print the code at least 3×3 cm, dark on a light background, with an empty margin around it. Put it on every table (stand or sticker), at the entrance and in the window, with a “Scan for the menu” line. Test it with an iPhone and an Android before printing. The QR code is permanent: you don’t reprint it when the menu changes.' },
          { h2: 'QR Menu vs paper menu', body: 'A paper menu is costly to reprint, wears out fast and never changes. A QR Menu updates for free in one click, is always clean and shows real-time prices and availability. Many venues keep a few paper copies and make the QR Menu their main menu.' },
          { h2: 'QR Menu price', body: 'The first 30 days are free with everything in Professional. After that: Starter — 4,900 ֏/month (up to 250 products, 2 languages, 1 design), Professional — 9,900 ֏/month (unlimited products, 3 languages, all designs, AI translation and descriptions, colour QR with your logo) and Business — from 29,900 ֏/month. Paying yearly gives about 2 months free.' },
          { h2: 'Why menus.am', body: 'menus.am is an Armenian platform: an Armenian interface, prices in dram and local support. Menus work in Armenian, Russian and English, with premium designs and AI tools, and your menu stays live for guests even after the trial.' },
        ],
        faq: [
          { q: 'What is a QR Menu?', a: 'A QR Menu is a digital menu opened on the phone by scanning a QR code, with no paper menu and no app download.' },
          { q: 'How do I create a QR Menu?', a: 'Sign up on menus.am, choose a design, fill in the menu in the admin panel and download your QR code, ready to print.' },
          { q: 'How much does a QR Menu cost?', a: 'The first 30 days are free. Then Starter is 4,900 ֏/month, Professional 9,900 ֏/month and Business from 29,900 ֏/month.' },
          { q: 'Is there a free trial?', a: 'Yes — 30 days with everything in Professional and no credit card. After it ends the menu keeps working for guests; to edit it you choose a plan.' },
          { q: 'Does a QR Menu work on iPhone and Android?', a: 'Yes, a QR Menu opens with any iPhone or Android camera without downloading an app.' },
          { q: 'Can I update the menu myself?', a: 'Yes, from the admin panel you change prices and items any time and the change is visible immediately.' },
          { q: 'Do I need to reprint the QR code when the menu changes?', a: 'No. The QR code points to your menu’s permanent address, so you print it once.' },
          { q: 'Do I need technical skills?', a: 'No. If you can fill in a form and upload a photo, you can create a QR Menu. Our team is there to help if needed.' },
        ],
      },
    },
  },
  'online-menu': {
    slug: 'online-menu',
    keyword: 'Online Menu',
    title: 'Online Menu ռեստորանի համար | Օնլայն մենյու — menus.am',
    description:
      'Online Menu ձեր բիզնեսի համար՝ հասանելի ցանկացած սարքից։ Օնլայն մենյու 3 լեզվով, հեշտ կառավարում, ակնթարթային թարմացումներ՝ menus.am-ում։',
    h1: 'Online Menu — ձեր մենյուն առցանց',
    intro:
      'Online Menu-ն ձեր ռեստորանի մենյուն է, հասանելի ինտերնետով՝ ցանկացած հեռախոսից կամ համակարգչից։ Կիսվեք հղումով, տեղադրեք QR կոդ, ավելացրեք այն Google Business Profile-ում և թարմացրեք մեկ սեղմումով։',
    sections: [
      { h2: 'Ինչ է Online Menu-ն', body: 'Online Menu-ն ձեր մենյուն է առցանց՝ հասանելի եզակի հղումով կամ QR կոդով։ Հաճախորդները կարող են դիտել այն նախքան այցելելը, կիսվել ընկերների հետ և պատվիրել տեղում ցանկացած սարքից։' },
      { h2: 'Online Menu vs թղթային մենյու', body: 'Առցանց մենյուն թարմացվում է ակնթարթորեն, ցույց է տալիս լուսանկարներ ու գներ իրական ժամանակում և չի պահանջում վերատպում։ Այն նաև օգնում է ձեզ գտնվել Google-ում, երբ մարդիկ որոնում են ձեր ռեստորանը։' },
      { h2: 'Բազմալեզու Online Menu', body: 'Ներկայացրեք ձեր մենյուն հայերեն, ռուսերեն և անգլերեն՝ ավտոմատ լեզվի փոխարկումով։ Սա հատկապես կարևոր է զբոսաշրջիկների և բազմազգ հաճախորդների համար։' },
      { h2: 'Ինչպես դնել ձեր մենյուն առցանց', body: 'menus.am-ում գրանցվեք, ավելացրեք ձեր ապրանքները ադմին վահանակից, ընտրեք թեմա և ստացեք ձեր առցանց մենյուի հղումը՝ պատրաստ կիսվելու սոցցանցերում, Google-ում կամ QR կոդով։' },
      { h2: 'Online Menu և Google-ում գտնվելը', body: 'Ձեր առցանց մենյուն ունի իր հասցեն և կարող է հայտնվել Google-ի որոնման արդյունքներում։ Դա նշանակում է, որ նոր հաճախորդները կարող են գտնել ձեր ռեստորանն ու մենյուն ուղիղ որոնումից։' },
    ],
    faq: [
      { q: 'Ի՞նչ է Online Menu-ն', a: 'Online Menu-ն ձեր մենյուն է առցանց՝ հասանելի հղումով կամ QR կոդով ցանկացած սարքից։' },
      { q: 'Կարո՞ղ եմ թարմացնել Online Menu-ն ինքս։', a: 'Այո, ադմին վահանակից կարող եք ցանկացած պահի փոխել գներն ու ապրանքները՝ ակնթարթորեն։' },
      { q: 'Online Menu-ն ունի՞ QR կոդ։', a: 'Այո, ձեր առցանց մենյուն ավտոմատ ունի QR կոդ, որը կարող եք տպել և տեղադրել սեղանների վրա։' },
      { q: 'Հաճախորդներին հավելված պե՞տք է։', a: 'Ոչ, Online Menu-ն բացվում է ցանկացած բրաուզերում՝ առանց հավելված ներբեռնելու։' },
    ],
    i18n: {
      ru: {
        title: 'Онлайн-меню для ресторана и кафе — Online Menu | menus.am',
        description:
          'Ваше меню онлайн по ссылке и QR-коду: на армянском, русском и английском, с мгновенными обновлениями. Попробуйте 30 дней бесплатно на menus.am.',
        h1: 'Online Menu — ваше меню онлайн',
        intro:
          'Online Menu — это меню вашего ресторана, доступное через интернет с любого телефона или компьютера. Делитесь ссылкой, размещайте QR-код, добавляйте его в Google Business Profile и обновляйте в один клик.',
        sections: [
          { h2: 'Что такое Online Menu', body: 'Online Menu — это ваше меню онлайн, доступное по уникальной ссылке или QR-коду. Гости могут посмотреть его до визита, поделиться с друзьями и заказать на месте с любого устройства.' },
          { h2: 'Online Menu против бумажного меню', body: 'Онлайн-меню обновляется мгновенно, показывает фото и цены в реальном времени и не требует перепечатки. Оно также помогает вам находиться в Google, когда люди ищут ваш ресторан.' },
          { h2: 'Многоязычное Online Menu', body: 'Показывайте меню на армянском, русском и английском с автоматическим переключением языка. Это особенно важно для туристов и многонациональных гостей.' },
          { h2: 'Как разместить меню онлайн', body: 'На menus.am зарегистрируйтесь, добавьте товары в админ-панели, выберите тему и получите ссылку на онлайн-меню, готовую к публикации в соцсетях, Google или через QR-код.' },
          { h2: 'Online Menu и присутствие в Google', body: 'У вашего онлайн-меню есть свой адрес, и оно может появляться в результатах поиска Google. Это значит, что новые гости могут найти ваш ресторан и меню прямо из поиска.' },
        ],
        faq: [
          { q: 'Что такое Online Menu?', a: 'Online Menu — это ваше меню онлайн, доступное по ссылке или QR-коду с любого устройства.' },
          { q: 'Могу ли я обновлять Online Menu сам?', a: 'Да, в админ-панели вы можете в любой момент изменить цены и товары — мгновенно.' },
          { q: 'Есть ли у Online Menu QR-код?', a: 'Да, у вашего онлайн-меню автоматически есть QR-код, который можно распечатать и разместить на столах.' },
          { q: 'Нужно ли гостям приложение?', a: 'Нет, Online Menu открывается в любом браузере без скачивания приложения.' },
        ],
      },
      en: {
        title: 'Online Menu for Restaurants & Cafés — Your Menu Online | menus.am',
        description:
          'Put your menu online with a link and a QR code — in Armenian, Russian and English, updated instantly. Try it free for 30 days on menus.am.',
        h1: 'Online Menu — your menu online',
        intro:
          'An Online Menu is your restaurant’s menu, accessible over the internet from any phone or computer. Share a link, place a QR code, add it to your Google Business Profile and update it in one click.',
        sections: [
          { h2: 'What is an Online Menu', body: 'An Online Menu is your menu online, accessible via a unique link or QR code. Guests can view it before visiting, share it with friends and order on the spot from any device.' },
          { h2: 'Online Menu vs paper menu', body: 'An online menu updates instantly, shows photos and prices in real time and needs no reprinting. It also helps you appear on Google when people search for your restaurant.' },
          { h2: 'Multilingual Online Menu', body: 'Show your menu in Armenian, Russian and English with automatic language switching. This is especially important for tourists and multinational guests.' },
          { h2: 'How to put your menu online', body: 'On menus.am sign up, add your products in the admin panel, choose a theme and get your online menu link, ready to share on social media, Google or via a QR code.' },
          { h2: 'Online Menu and being found on Google', body: 'Your online menu has its own address and can appear in Google search results. That means new guests can find your restaurant and menu straight from search.' },
        ],
        faq: [
          { q: 'What is an Online Menu?', a: 'An Online Menu is your menu online, accessible via a link or QR code from any device.' },
          { q: 'Can I update the Online Menu myself?', a: 'Yes, from the admin panel you can change prices and items any time — instantly.' },
          { q: 'Does the Online Menu have a QR code?', a: 'Yes, your online menu automatically has a QR code you can print and place on the tables.' },
          { q: 'Do guests need an app?', a: 'No, the Online Menu opens in any browser without downloading an app.' },
        ],
      },
    },
  },
  'restaurant-menu': {
    slug: 'restaurant-menu',
    keyword: 'Restaurant Menu',
    title: 'Restaurant Menu — ռեստորանի թվային մենյու | menus.am',
    description:
      'Ստեղծեք ձեր ռեստորանի թվային մենյուն (Restaurant Digital Menu)՝ QR կոդով, բազմալեզու և հեշտ կառավարվող՝ menus.am-ում։',
    h1: 'Restaurant Menu — ձեր ռեստորանի թվային մենյուն',
    intro:
      'Ժամանակակից ռեստորանի մենյուն թվային է․ QR կոդ սեղանին, գեղեցիկ լուսանկարներ, բազմալեզու ներկայացում և ակնթարթային թարմացումներ։ menus.am-ը ձեզ տալիս է ամեն ինչ՝ պրոֆեսիոնալ ռեստորանի մենյու ստեղծելու համար։',
    sections: [
      { h2: 'Ինչպես կառուցել ռեստորանի մենյուն', body: 'Կազմակերպեք մենյուն բաժիններով և կատեգորիաներով՝ ուտեստներ, ըմպելիքներ, աղանդեր, որպեսզի հաճախորդը հեշտ գտնի ուզածը։ Ավելացրեք հստակ նկարագրություններ, գներ և բարձրորակ լուսանկարներ։' },
      { h2: 'Menu engineering — ինչպես ավելացնել վաճառքը', body: 'Առանձնացրեք բարձր եկամտաբեր ապրանքները, օգտագործեք ախորժալի լուսանկարներ և ճիշտ նկարագրություններ։ Հիթ ապրանքների նշումը և ճիշտ դասավորությունը բարձրացնում են միջին չեկը։' },
      { h2: 'Բազմալեզու ռեստորանի մենյու', body: 'Ցուցադրեք ձեր մենյուն հայերեն, ռուսերեն և անգլերեն։ Զբոսաշրջիկների համար բազմալեզու մենյուն մեծացնում է պատվերները և բարելավում փորձառությունը։' },
      { h2: 'Ինչու թվային մենյու ռեստորանի համար', body: 'Խնայեք տպագրության ծախսերի վրա, թարմացրեք գները ակնթարթորեն, նշեք վաճառված ուտեստները և պահեք մենյուն միշտ արդիական՝ առանց վերատպելու։' },
      { h2: 'Restaurant Digital Menu Guide', body: 'Ընտրեք պրեմիում թեմա, կառուցեք մենյուն, ավելացրեք լուսանկարներ, ստացեք QR կոդ և կիսվեք հղումով։ menus.am-ը միավորում է մենյուի կառավարումն ու QR կոդը մեկ պլատֆորմում։' },
    ],
    faq: [
      { q: 'Ինչպե՞ս ստեղծել ռեստորանի թվային մենյու', a: 'menus.am-ում գրանցվեք, ընտրեք թեմա, լցրեք մենյուն և ստացեք QR կոդ ձեր ռեստորանի համար։' },
      { q: 'Կարո՞ղ եմ ավելացնել լուսանկարներ։', a: 'Այո, ամեն ապրանք կարող է ունենալ բարձրորակ լուսանկար ախորժալի ներկայացման համար։' },
      { q: 'Քանի՞ լեզու է աջակցվում։', a: 'Մինչև 3 լեզու՝ հայերեն, ռուսերեն և անգլերեն, ավտոմատ փոխարկումով։' },
      { q: 'Կարո՞ղ եմ մի քանի մասնաճյուղ կառավարել։', a: 'Այո, Business փաթեթը թույլ է տալիս կառավարել բազմաթիվ օգտատերեր և մասնաճյուղեր։' },
    ],
    i18n: {
      ru: {
        title: 'Цифровое меню ресторана с QR-кодом — Restaurant Menu | menus.am',
        description:
          'Цифровое меню ресторана: QR-код, фото, цены в драмах, 3 языка и простое управление. 30 дней бесплатно на menus.am.',
        h1: 'Restaurant Menu — цифровое меню вашего ресторана',
        intro:
          'Современное меню ресторана — цифровое: QR-код на столе, красивые фото, многоязычная подача и мгновенные обновления. menus.am даёт вам всё для создания профессионального меню ресторана.',
        sections: [
          { h2: 'Как построить меню ресторана', body: 'Организуйте меню разделами и категориями — блюда, напитки, десерты, чтобы гость легко нашёл нужное. Добавьте чёткие описания, цены и качественные фото.' },
          { h2: 'Menu engineering — как увеличить продажи', body: 'Выделяйте высокомаржинальные товары, используйте аппетитные фото и правильные описания. Отметка хитов и правильная расстановка повышают средний чек.' },
          { h2: 'Многоязычное меню ресторана', body: 'Показывайте меню на армянском, русском и английском. Для туристов многоязычное меню увеличивает заказы и улучшает впечатление.' },
          { h2: 'Почему цифровое меню для ресторана', body: 'Экономьте на печати, обновляйте цены мгновенно, отмечайте проданные блюда и держите меню всегда актуальным без перепечатки.' },
          { h2: 'Restaurant Digital Menu Guide', body: 'Выберите премиум-тему, постройте меню, добавьте фото, получите QR-код и делитесь ссылкой. menus.am объединяет управление меню и QR-код на одной платформе.' },
        ],
        faq: [
          { q: 'Как создать цифровое меню ресторана?', a: 'На menus.am зарегистрируйтесь, выберите тему, заполните меню и получите QR-код для вашего ресторана.' },
          { q: 'Могу ли я добавлять фото?', a: 'Да, каждый товар может иметь качественное фото для аппетитной подачи.' },
          { q: 'Сколько языков поддерживается?', a: 'До 3 языков — армянский, русский и английский, с автоматическим переключением.' },
          { q: 'Могу ли я управлять несколькими филиалами?', a: 'Да, тариф Business позволяет управлять несколькими пользователями и филиалами.' },
        ],
      },
      en: {
        title: 'Restaurant Digital Menu with QR Code — Restaurant Menu | menus.am',
        description:
          'A digital restaurant menu with a QR code, photos, prices in dram, 3 languages and easy management. Free for 30 days on menus.am.',
        h1: 'Restaurant Menu — your restaurant’s digital menu',
        intro:
          'A modern restaurant menu is digital: a QR code on the table, beautiful photos, multilingual presentation and instant updates. menus.am gives you everything to create a professional restaurant menu.',
        sections: [
          { h2: 'How to build a restaurant menu', body: 'Organize the menu into sections and categories — dishes, drinks, desserts — so guests easily find what they want. Add clear descriptions, prices and high-quality photos.' },
          { h2: 'Menu engineering — how to increase sales', body: 'Highlight high-margin items, use appetizing photos and the right descriptions. Marking best-sellers and the right layout raise the average check.' },
          { h2: 'Multilingual restaurant menu', body: 'Show your menu in Armenian, Russian and English. For tourists, a multilingual menu increases orders and improves the experience.' },
          { h2: 'Why a digital menu for a restaurant', body: 'Save on printing, update prices instantly, mark sold-out dishes and keep the menu always up to date without reprinting.' },
          { h2: 'Restaurant Digital Menu Guide', body: 'Choose a premium theme, build the menu, add photos, get a QR code and share a link. menus.am combines menu management and the QR code on one platform.' },
        ],
        faq: [
          { q: 'How do I create a restaurant digital menu?', a: 'On menus.am sign up, choose a theme, fill in the menu and get a QR code for your restaurant.' },
          { q: 'Can I add photos?', a: 'Yes, each product can have a high-quality photo for an appetizing presentation.' },
          { q: 'How many languages are supported?', a: 'Up to 3 languages — Armenian, Russian and English, with automatic switching.' },
          { q: 'Can I manage multiple locations?', a: 'Yes, the Business plan lets you manage multiple users and locations.' },
        ],
      },
    },
  },
  'smart-menu': {
    slug: 'smart-menu',
    keyword: 'Smart Menu',
    title: 'Smart Menu — խելացի թվային մենյու AI-ով | menus.am',
    description:
      'Smart Menu՝ խելացի թվային մենյու AI թարգմանությամբ, AI նկարագրություններով, բազմալեզու աջակցությամբ և ակնթարթային կառավարմամբ՝ menus.am-ում։',
    h1: 'Smart Menu — խելացի թվային մենյու',
    intro:
      'Smart Menu-ն ավելին է, քան պարզ մենյուն․ AI թարգմանություն, AI նկարագրություններ, բազմալեզու ներկայացում և խելացի կառավարում մեկ վահանակից։ Այն օգնում է ձեզ խնայել ժամանակ և ստեղծել պրոֆեսիոնալ մենյու։',
    sections: [
      { h2: 'Ինչ է Smart Menu-ն', body: 'Smart Menu-ն թվային մենյու է, որն օգտագործում է ավտոմատացում և AI՝ մենյուն ավելի արագ ստեղծելու և կառավարելու համար։ Այն ինքնաբերաբար կարող է թարգմանել և գեներացնել նկարագրություններ։' },
      { h2: 'AI նկարագրություններ', body: 'Ստեղծեք ապրանքների ախորժալի նկարագրություններ AI-ի օգնությամբ՝ մեկ սեղմումով, խնայելով ժամանակ և ստանալով պրոֆեսիոնալ տեքստեր։' },
      { h2: 'AI թարգմանություն', body: 'Թարգմանեք ձեր ամբողջ մենյուն հայերեն, ռուսերեն և անգլերեն ավտոմատ՝ առանց ձեռքով թարգմանելու։ Ձեր օտարերկրյա հյուրերը միշտ կհասկանան մենյուն։' },
      { h2: 'Խելացի կառավարում', body: 'Հասանելիության վերահսկում, ակնթարթային թարմացումներ և վիճակագրություն՝ մեկ ադմին վահանակից։ Դուք վերահսկում եք ամեն ինչ իրական ժամանակում։' },
    ],
    faq: [
      { q: 'Ինչո՞վ է Smart Menu-ն տարբերվում սովորական մենյուից։', a: 'Smart Menu-ն ավելացնում է AI թարգմանություն, AI նկարագրություններ և խելացի կառավարում՝ խնայելով ձեր ժամանակը։' },
      { q: 'AI-ն ինքնաբերաբա՞ր է թարգմանում։', a: 'Այո, AI թարգմանությունը մեկ սեղմումով թարգմանում է ձեր մենյուն 3 լեզվով։' },
      { q: 'Կարո՞ղ եմ խմբագրել AI-ի ստեղծած տեքստը։', a: 'Այո, ցանկացած AI-ի ստեղծած նկարագրություն կամ թարգմանություն կարող եք խմբագրել ձեռքով։' },
    ],
    i18n: {
      ru: {
        title: 'Smart Menu — умное цифровое меню с AI | menus.am',
        description:
          'Умное меню с AI-переводом и AI-описаниями на армянском, русском и английском. Всё управление — из одной панели. 30 дней бесплатно на menus.am.',
        h1: 'Smart Menu — умное цифровое меню',
        intro:
          'Smart Menu — это больше, чем просто меню: AI-перевод, AI-описания, многоязычная подача и умное управление из одной панели. Оно помогает вам экономить время и создавать профессиональное меню.',
        sections: [
          { h2: 'Что такое Smart Menu', body: 'Smart Menu — это цифровое меню, использующее автоматизацию и AI, чтобы создавать и управлять меню быстрее. Оно может автоматически переводить и генерировать описания.' },
          { h2: 'AI-описания', body: 'Создавайте аппетитные описания товаров с помощью AI в один клик, экономя время и получая профессиональные тексты.' },
          { h2: 'AI-перевод', body: 'Переводите всё меню на армянский, русский и английский автоматически, без ручного перевода. Ваши иностранные гости всегда поймут меню.' },
          { h2: 'Умное управление', body: 'Контроль наличия, мгновенные обновления и статистика из одной админ-панели. Вы контролируете всё в реальном времени.' },
        ],
        faq: [
          { q: 'Чем Smart Menu отличается от обычного меню?', a: 'Smart Menu добавляет AI-перевод, AI-описания и умное управление, экономя ваше время.' },
          { q: 'AI переводит автоматически?', a: 'Да, AI-перевод в один клик переводит ваше меню на 3 языка.' },
          { q: 'Могу ли я редактировать текст, созданный AI?', a: 'Да, любое созданное AI описание или перевод можно отредактировать вручную.' },
        ],
      },
      en: {
        title: 'Smart Menu — AI-Powered Digital Menu for Restaurants | menus.am',
        description:
          'A smart digital menu with AI translation and AI descriptions in Armenian, Russian and English, managed from one panel. Free for 30 days on menus.am.',
        h1: 'Smart Menu — a smart digital menu',
        intro:
          'A Smart Menu is more than a plain menu: AI translation, AI descriptions, multilingual presentation and smart management from one panel. It helps you save time and create a professional menu.',
        sections: [
          { h2: 'What is a Smart Menu', body: 'A Smart Menu is a digital menu that uses automation and AI to create and manage the menu faster. It can automatically translate and generate descriptions.' },
          { h2: 'AI descriptions', body: 'Create appetizing product descriptions with AI in one click, saving time and getting professional copy.' },
          { h2: 'AI translation', body: 'Translate your entire menu into Armenian, Russian and English automatically, with no manual translation. Your foreign guests will always understand the menu.' },
          { h2: 'Smart management', body: 'Availability control, instant updates and analytics from one admin panel. You control everything in real time.' },
        ],
        faq: [
          { q: 'How is a Smart Menu different from a regular menu?', a: 'A Smart Menu adds AI translation, AI descriptions and smart management, saving you time.' },
          { q: 'Does the AI translate automatically?', a: 'Yes, AI translation translates your menu into 3 languages in one click.' },
          { q: 'Can I edit the AI-generated text?', a: 'Yes, any AI-generated description or translation can be edited manually.' },
        ],
      },
    },
  },
  'qr-menu-armenia': {
    slug: 'qr-menu-armenia',
    keyword: 'QR Menu Armenia',
    title: 'QR Menu Armenia — QR մենյու Հայաստանում | menus.am',
    description:
      'QR մենյու Հայաստանի ռեստորանների, սրճարանների և բարերի համար՝ հայերեն, ռուսերեն, անգլերեն, գներ դրամով, տեղական աջակցություն։ 30 օր անվճար։',
    h1: 'QR Menu Armenia — QR մենյու Հայաստանում',
    intro:
      'menus.am-ը հայկական QR Menu հարթակ է՝ ստեղծված Հայաստանի ռեստորանների, սրճարանների և սննդի բիզնեսների համար՝ հայերեն ինտերֆեյսով, գներով դրամով և տեղական աջակցությամբ։ Գրանցվեք ինքնուրույն և օգտվեք 30 օր անվճար։',
    sections: [
      { h2: 'QR Menu Հայաստանում', body: 'Երևանում և մարզերում QR մենյուն արագ դառնում է ստանդարտ ռեստորանների, սրճարանների և բարերի համար։ Զբոսաշրջության աճը, գների հաճախակի փոփոխությունը և բազմալեզու հյուրերը թղթային մենյուն դարձնում են անհարմար, իսկ QR Menu-ն լուծում է այս բոլոր խնդիրները միանգամից։' },
      { h2: 'Տեղական հարթակ հայկական բիզնեսների համար', body: 'Հայերեն կառավարման վահանակ, գներ դրամով, հայերեն աջակցություն և հայերեն տառատեսակներին հարմարեցված պրեմիում դիզայններ։ Չկա արտարժույթի փոխարկում և օտար լեզվով ինտերֆեյս. ամեն ինչ հարմարեցված է տեղական շուկային։' },
      { h2: 'Բազմալեզու մենյու զբոսաշրջիկների համար', body: 'Ցուցադրեք մենյուն հայերեն, ռուսերեն և անգլերեն. հյուրը ընտրում է լեզուն մեկ սեղմումով։ AI թարգմանությունը մի քանի վայրկյանում թարգմանում է ամբողջ մենյուն, իսկ դուք կարող եք ձեռքով ճշգրտել ցանկացած տեքստ։' },
      { h2: 'QR մենյուի գները Հայաստանում', body: 'Առաջին 30 օրն անվճար է՝ Professional փաթեթի բոլոր հնարավորություններով և առանց բանկային քարտի։ Հետո՝ Starter՝ 4 900 ֏/ամիս, Professional՝ 9 900 ֏/ամիս, Business՝ 29 900 ֏/ամսից։ Տարեկան վճարելիս մոտ 2 ամիսն անվճար է։ Բոլոր գները դրամով են։' },
      { h2: 'Ինչ հաստատությունների համար', body: 'Ռեստորաններ և սրճարաններ, հացատներ և հրուշակագործարաններ, գինու բարեր, հյուրանոցներ և հյուրատներ, ֆասթֆուդ և ամպային խոհանոցներ։ Business փաթեթում կարելի է միացնել սեփական դոմեն և ունենալ մի քանի օգտատեր։' },
      { h2: 'Ինչով է menus.am-ը տարբերվում արտասահմանյան հարթակներից', body: 'Արտասահմանյան ծառայությունները հաճախ ունեն անգլերեն ինտերֆեյս, գներ դոլարով կամ եվրոյով և աջակցություն այլ ժամային գոտում։ menus.am-ում ամեն ինչ հայերեն է, գները՝ դրամով, աջակցությունը՝ Երևանից, իսկ մենյուն նախագծված է հայերեն, ռուսերեն և անգլերեն միաժամանակ։' },
      { h2: 'Ինչպես սկսել Հայաստանում', body: 'Գրանցվեք menus.am-ում, ընտրեք դիզայն, ավելացրեք մենյուն և ներբեռնեք QR կոդը։ Փորձաշրջանից հետո ձեր մենյուն հյուրերի համար չի անջատվում, իսկ մեր թիմը կօգնի ամեն քայլում։' },
    ],
    faq: [
      { q: 'QR Menu-ն հասանելի՞ է Հայաստանում։', a: 'Այո, menus.am-ը հայկական հարթակ է՝ տեղական աջակցությամբ և գներով դրամով։' },
      { q: 'Ի՞նչ արժե QR Menu-ն Հայաստանում', a: 'Առաջին 30 օրն անվճար է։ Հետո՝ Starter՝ 4 900 ֏/ամիս, Professional՝ 9 900 ֏/ամիս, Business՝ 29 900 ֏/ամսից։' },
      { q: 'Կա՞ անվճար փորձաշրջան', a: 'Այո, 30 օր՝ Professional փաթեթի բոլոր հնարավորություններով և առանց բանկային քարտի։' },
      { q: 'Մենյուն կարո՞ղ է լինել հայերեն, ռուսերեն և անգլերեն', a: 'Այո, Professional և Business փաթեթներում մենյուն աշխատում է 3 լեզվով, իսկ AI-ը կօգնի թարգմանել այն։' },
      { q: 'Աջակցությունը հայերե՞ն է։', a: 'Այո, տեղական թիմը աջակցում է հայերեն, ռուսերեն և անգլերեն։' },
      { q: 'Menus.am-ը և Menu.am-ը նույն կայքն ե՞ն', a: 'Ոչ։ Menu.am-ը սննդի առաքման ծառայություն է, իսկ menus.am-ը (s տառով) QR և օնլայն մենյուների հարթակ է ռեստորանների համար։ Դրանք կապված չեն։' },
    ],
    i18n: {
      ru: {
        title: 'QR-меню в Армении и Ереване — QR Menu Armenia | menus.am',
        description:
          'Армянская платформа QR-меню для ресторанов, кафе и баров Еревана: армянский, русский, английский, цены в драмах, местная поддержка. 30 дней бесплатно.',
        h1: 'QR-меню в Армении',
        intro:
          'menus.am — армянская платформа QR-меню, созданная для ресторанов, кафе и заведений питания Армении: интерфейс на армянском, цены в драмах и местная поддержка. Зарегистрируйтесь сами и пользуйтесь 30 дней бесплатно.',
        sections: [
          { h2: 'QR-меню в Армении', body: 'В Ереване и регионах QR-меню быстро становится стандартом для ресторанов, кафе и баров. Рост туризма, частые изменения цен и гости, говорящие на разных языках, делают бумажное меню неудобным, а QR-меню решает все эти задачи сразу.' },
          { h2: 'Локальная платформа для армянского бизнеса', body: 'Панель управления на армянском, цены в драмах, поддержка на армянском и русском и премиум-дизайны, адаптированные под армянские шрифты. Никакой конвертации валют и интерфейса на чужом языке — всё под местный рынок.' },
          { h2: 'Многоязычное меню для туристов', body: 'Показывайте меню на армянском, русском и английском — гость выбирает язык одним нажатием. AI-перевод переводит всё меню за несколько секунд, а любой текст можно поправить вручную.' },
          { h2: 'Цены на QR-меню в Армении', body: 'Первые 30 дней — бесплатно со всеми возможностями Professional и без банковской карты. Далее: Starter — 4 900 ֏/мес, Professional — 9 900 ֏/мес, Business — от 29 900 ֏/мес. При оплате за год около 2 месяцев бесплатно. Все цены — в драмах.' },
          { h2: 'Для каких заведений', body: 'Рестораны и кафе, пекарни и кондитерские, винные бары, отели и гостевые дома, фастфуд и dark kitchen. На тарифе Business можно подключить собственный домен и нескольких пользователей.' },
          { h2: 'Чем menus.am отличается от зарубежных сервисов', body: 'У зарубежных сервисов обычно английский интерфейс, цены в долларах или евро и поддержка в другом часовом поясе. На menus.am всё на армянском и русском, цены в драмах, поддержка — из Еревана, а меню изначально рассчитано на три языка.' },
          { h2: 'Как начать', body: 'Зарегистрируйтесь на menus.am, выберите дизайн, добавьте меню и скачайте QR-код. После пробного периода меню не отключается для гостей, а наша команда поможет на каждом шаге.' },
        ],
        faq: [
          { q: 'Доступно ли QR-меню в Армении?', a: 'Да, menus.am — армянская платформа с местной поддержкой и ценами в драмах.' },
          { q: 'Сколько стоит QR-меню в Армении?', a: 'Первые 30 дней бесплатно. Далее: Starter — 4 900 ֏/мес, Professional — 9 900 ֏/мес, Business — от 29 900 ֏/мес.' },
          { q: 'Есть ли бесплатный период?', a: 'Да, 30 дней со всеми возможностями Professional и без банковской карты.' },
          { q: 'Может ли меню быть на армянском, русском и английском?', a: 'Да, на тарифах Professional и Business меню работает на 3 языках, а AI поможет его перевести.' },
          { q: 'Есть ли поддержка на русском?', a: 'Да, местная команда помогает на армянском, русском и английском.' },
          { q: 'Menus.am и Menu.am — это один сайт?', a: 'Нет. Menu.am — сервис доставки еды, а menus.am (с буквой s) — платформа QR- и онлайн-меню для ресторанов. Они не связаны.' },
        ],
      },
      en: {
        title: 'QR Menu Armenia — QR Code Menus for Restaurants in Yerevan | menus.am',
        description:
          'The Armenian QR menu platform for restaurants, cafés and bars in Yerevan: Armenian, Russian and English, prices in AMD, local support. Free for 30 days.',
        h1: 'QR Menu Armenia — QR menus in Armenia',
        intro:
          'menus.am is an Armenian QR Menu platform built for Armenia’s restaurants, cafés and food businesses, with an Armenian interface, prices in dram and local support. Sign up yourself and use it free for 30 days.',
        sections: [
          { h2: 'QR Menu in Armenia', body: 'In Yerevan and across the regions, the QR menu is quickly becoming the standard for restaurants, cafés and bars. Growing tourism, frequent price changes and guests speaking different languages make paper menus impractical, and a QR Menu solves all of that at once.' },
          { h2: 'A local platform for Armenian businesses', body: 'An Armenian admin panel, prices in dram, support in Armenian and premium designs tuned for Armenian typography. No currency conversion and no foreign-language interface — everything fits the local market.' },
          { h2: 'A multilingual menu for tourists', body: 'Show the menu in Armenian, Russian and English — the guest switches language in one tap. AI translation translates the whole menu in seconds, and you can fine-tune any text by hand.' },
          { h2: 'QR menu prices in Armenia', body: 'The first 30 days are free with everything in Professional and no credit card. Then Starter is 4,900 ֏/month, Professional 9,900 ֏/month and Business from 29,900 ֏/month. Paying yearly gives about 2 months free. All prices are in dram.' },
          { h2: 'Which venues it’s for', body: 'Restaurants and cafés, bakeries and patisseries, wine bars, hotels and guesthouses, fast food and dark kitchens. The Business plan adds your own domain and multiple users.' },
          { h2: 'How menus.am differs from foreign platforms', body: 'Foreign services usually have an English-only interface, prices in dollars or euros and support in another time zone. On menus.am everything is in Armenian, prices are in dram, support is in Yerevan and menus are built for three languages from day one.' },
          { h2: 'How to get started', body: 'Sign up on menus.am, choose a design, add your menu and download the QR code. After the trial your menu stays live for guests, and our team helps at every step.' },
        ],
        faq: [
          { q: 'Is QR Menu available in Armenia?', a: 'Yes, menus.am is an Armenian platform with local support and prices in dram.' },
          { q: 'How much does a QR menu cost in Armenia?', a: 'The first 30 days are free. Then Starter is 4,900 ֏/month, Professional 9,900 ֏/month and Business from 29,900 ֏/month.' },
          { q: 'Is there a free trial?', a: 'Yes — 30 days with everything in Professional and no credit card.' },
          { q: 'Can the menu be in Armenian, Russian and English?', a: 'Yes, on Professional and Business the menu works in 3 languages, and AI helps translate it.' },
          { q: 'Is support available in English?', a: 'Yes, the local team helps in Armenian, Russian and English.' },
          { q: 'Are Menus.am and Menu.am the same site?', a: 'No. Menu.am is a food delivery service, while menus.am (with an s) is a QR and online menu platform for restaurants. They are not related.' },
        ],
      },
    },
  },
}

/** Return the page in the chosen language (base Armenian page for `hy`). */
export const localizeSeoPage = (p: SeoPage, lang: SeoLang): SeoPage =>
  lang === 'hy' || !p.i18n?.[lang] ? p : { ...p, ...p.i18n[lang] }

export const seoPageSlugs = Object.keys(seoPages)
