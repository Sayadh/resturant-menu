// Admin-panel UI translations (separate from the public menu language).
// The admin can view the panel in Armenian / Russian / English.
export type AdminLang = 'hy' | 'ru' | 'en'

type Dict = Record<string, Record<AdminLang, string>>

const T: Dict = {
  // AI (Professional/Business)
  aiTranslate: { hy: 'Թարգմանել', ru: 'Перевести', en: 'Translate' },
  aiDescribe: { hy: 'AI նկարագրություն', ru: 'AI-описание', en: 'AI description' },
  aiWorking: { hy: 'Կատարվում է…', ru: 'Обработка…', en: 'Working…' },
  aiDone: { hy: 'Պատրաստ է ✓', ru: 'Готово ✓', en: 'Done ✓' },
  aiFailed: { hy: 'AI-ը ձախողվեց', ru: 'Ошибка AI', en: 'AI failed' },
  aiNeedText: { hy: 'Նախ լրացրու գոնե մեկ լեզվով', ru: 'Сначала заполните хотя бы один язык', en: 'Fill at least one language first' },
  aiNeedName: { hy: 'Նախ լրացրու անվանումը', ru: 'Сначала заполните название', en: 'Fill the name first' },
  plan: { hy: 'Փաթեթ', ru: 'Тариф', en: 'Plan' },
  iconImage: { hy: 'Փոքր նկար', ru: 'Иконка', en: 'Icon image' },
  bannerImage: { hy: 'Մեծ նկար', ru: 'Баннер', en: 'Banner image' },
  sectionImage: { hy: 'Բաժնի նկար', ru: 'Изображение раздела', en: 'Section image' },
  upload: { hy: 'Վերբեռնել', ru: 'Загрузить', en: 'Upload' },
  remove: { hy: 'Հեռացնել', ru: 'Удалить', en: 'Remove' },
  bannerDesktop: { hy: 'Դեսքթոփ նկար', ru: 'Десктоп', en: 'Desktop' },
  bannerMobile: { hy: 'Մոբայլ նկար', ru: 'Мобильный', en: 'Mobile' },
  qrColor: { hy: 'Գույն', ru: 'Цвет', en: 'Color' },
  qrBackground: { hy: 'Ֆոն', ru: 'Фон', en: 'Background' },
  qrStyle: { hy: 'Ոճ', ru: 'Стиль', en: 'Style' },
  qrCorners: { hy: 'Անկյուններ', ru: 'Углы', en: 'Corners' },
  qrLogo: { hy: 'Ցուցադրել լոգոն կենտրոնում', ru: 'Показать лого в центре', en: 'Show logo in center' },
  qrSquare: { hy: 'Քառակուսի', ru: 'Квадрат', en: 'Square' },
  qrRounded: { hy: 'Կլորացված', ru: 'Скруглённый', en: 'Rounded' },
  qrDots: { hy: 'Կետեր', ru: 'Точки', en: 'Dots' },
  qrClassy: { hy: 'Էլեգանտ', ru: 'Элегантный', en: 'Classy' },
  qrExtraRounded: { hy: 'Շատ կլոր', ru: 'Очень круглый', en: 'Extra rounded' },
  qrHint: { hy: 'Հղումը մնում է նույնը՝ փոխվում է միայն դիզայնը։ Բարձր հակադրություն պահպանիր՝ սկանավորումը չկտրվի։', ru: 'Ссылка остаётся прежней — меняется только дизайн. Сохраняйте высокий контраст, чтобы код сканировался.', en: 'The link stays the same — only the design changes. Keep high contrast so the code stays scannable.' },
  downloadPng: { hy: 'Ներբեռնել PNG', ru: 'Скачать PNG', en: 'Download PNG' },
  downloadSvg: { hy: 'Ներբեռնել SVG', ru: 'Скачать SVG', en: 'Download SVG' },

  // nav
  dashboard: { hy: 'Վահանակ', ru: 'Панель', en: 'Dashboard' },
  restaurantInfo: { hy: 'Հաստատության մասին', ru: 'О заведении', en: 'About' },
  menuBuilder: { hy: 'Մենյուի կառուցում', ru: 'Конструктор меню', en: 'Menu Builder' },
  products: { hy: 'Ապրանքներ', ru: 'Товары', en: 'Products' },
  design: { hy: 'Դիզայն', ru: 'Дизайн', en: 'Design' },
  customization: { hy: 'Կարգավորում', ru: 'Кастомизация', en: 'Customization' },
  languages: { hy: 'Լեզուներ', ru: 'Языки', en: 'Languages' },
  qrCode: { hy: 'QR կոդ', ru: 'QR-код', en: 'QR Code' },
  settings: { hy: 'Կարգավորումներ', ru: 'Настройки', en: 'Settings' },

  // header
  adminSubtitle: { hy: 'QR Մենյու · ադմին', ru: 'QR Меню · админ', en: 'QR Menu Admin' },
  viewMenu: { hy: 'Տեսնել մենյուն', ru: 'Открыть меню', en: 'View menu' },
  logout: { hy: 'Ելք', ru: 'Выход', en: 'Log out' },

  // dashboard
  totalProducts: { hy: 'Ընդհանուր ապրանքներ', ru: 'Всего товаров', en: 'Total products' },
  categoriesCount: { hy: 'Կատեգորիաներ', ru: 'Категории', en: 'Categories' },
  available: { hy: 'Հասանելի', ru: 'Доступно', en: 'Available' },
  activeTheme: { hy: 'Ակտիվ թեմա', ru: 'Активная тема', en: 'Active theme' },
  qrMenuLink: { hy: 'QR մենյուի հղում', ru: 'Ссылка QR-меню', en: 'QR menu link' },
  copy: { hy: 'Պատճենել', ru: 'Копировать', en: 'Copy' },
  quickActions: { hy: 'Արագ գործողություններ', ru: 'Быстрые действия', en: 'Quick actions' },
  changeTheme: { hy: 'Փոխել թեման', ru: 'Сменить тему', en: 'Change theme' },

  // common
  addSection: { hy: '+ Բաժին', ru: '+ Раздел', en: '+ Section' },
  addCategory: { hy: '+ Կատեգորիա', ru: '+ Категория', en: '+ Category' },
  addProduct: { hy: '+ Ապրանք', ru: '+ Товар', en: '+ Product' },
  // Plan-limit upgrade dialog
  limitTitle: { hy: 'Հասել եք փաթեթի սահմանին', ru: 'Достигнут лимит тарифа', en: 'Plan limit reached' },
  limitLead: { hy: 'Starter փաթեթով հասանելի է առավելագույնը', ru: 'На тарифе Starter доступно максимум', en: 'The Starter plan allows up to' },
  limitProductsWord: { hy: 'ապրանք', ru: 'товаров', en: 'products' },
  limitCategoriesWord: { hy: 'կատեգորիա', ru: 'категорий', en: 'categories' },
  limitUpsell: { hy: 'Ավելին ավելացնելու համար անցեք Professional փաթեթին։', ru: 'Чтобы добавить больше, перейдите на тариф Professional.', en: 'Upgrade to Professional to add more.' },
  limitUpgradeCta: { hy: 'Անցնել Professional-ի', ru: 'Перейти на Professional', en: 'Upgrade to Professional' },
  limitUsage: { hy: 'Օգտագործված', ru: 'Использовано', en: 'Used' },
  cartSettings: { hy: 'Զամբյուղ / պատվեր', ru: 'Корзина / заказ', en: 'Cart / ordering' },
  showCartTotalLabel: { hy: 'Ցույց տալ ընդհանուր գումարը', ru: 'Показывать общую сумму', en: 'Show total amount' },
  serviceChargeLabel: { hy: 'Ավելացնել սպասարկման վճար', ru: 'Добавить плату за обслуживание', en: 'Add service charge' },
  serviceModePercentLabel: { hy: 'Տոկոսով (%)', ru: 'В процентах (%)', en: 'Percent (%)' },
  serviceModeTextLabel: { hy: 'Միայն նշում (առանց թվի)', ru: 'Только пометка (без числа)', en: 'Note only (no number)' },
  servicePercentLabel: { hy: 'Սպասարկման տոկոս', ru: 'Процент обслуживания', en: 'Service %' },
  cartSettingsHint: { hy: 'Այս կարգավորումները ազդում են զամբյուղի (պատվերի) պատուհանի վրա։', ru: 'Эти настройки влияют на окно корзины (заказа).', en: 'These settings affect the cart (order) panel.' },
  bannerTextColorLabel: { hy: 'Banner-ի տեքստի գույն', ru: 'Цвет текста баннера', en: 'Banner text color' },
  textLight: { hy: 'Բաց (սպիտակ)', ru: 'Светлый (белый)', en: 'Light (white)' },
  textDark: { hy: 'Մուգ', ru: 'Тёмный', en: 'Dark' },
  bannerTextHint: { hy: 'Ընտրիր մուգ՝ եթե banner-ի նկարը բաց է, որ վերնագիրը կարդացվի։', ru: 'Выберите тёмный, если фото баннера светлое — чтобы заголовок читался.', en: 'Pick dark if the banner photo is light so the title stays readable.' },
  removeImageTitle: { hy: 'Հեռացնե՞լ նկարը', ru: 'Удалить изображение?', en: 'Remove image?' },
  removeImageMsg: { hy: 'Նկարը կհեռացվի և կջնջվի պահեստից։ Այս գործողությունն անշրջելի է։', ru: 'Изображение будет удалено и стёрто из хранилища. Действие необратимо.', en: 'The image will be removed and deleted from storage. This cannot be undone.' },
  designLockedHint: { hy: 'Starter փաթեթում դիզայնը կողպված է՝ հասանելի է միայն ձեզ նշանակված թեման։ Բոլոր դիզայնները բացելու համար անցեք Professional փաթեթին։', ru: 'На тарифе Starter дизайн заблокирован — доступна только назначенная вам тема. Для всех дизайнов перейдите на Professional.', en: 'On Starter the design is locked to your assigned theme. Upgrade to Professional to unlock all designs.' },
  qrLockedTitle: { hy: 'QR դիզայնը հասանելի է Professional-ում', ru: 'Дизайн QR доступен в Professional', en: 'QR design is available on Professional' },
  qrLockedHint: { hy: 'Starter փաթեթում QR կոդը սև-սպիտակ է։ Գունավոր դիզայնի, ոճերի և լոգոյի համար անցեք Professional փաթեթին։', ru: 'На тарифе Starter QR-код чёрно-белый. Для цветного дизайна, стилей и логотипа перейдите на Professional.', en: 'On Starter the QR code is black & white. Upgrade to Professional for color, styles and a logo.' },
  // Plan-upgrade request form
  upgradeReqTitle: { hy: 'Փաթեթի փոփոխման հայտ', ru: 'Заявка на смену тарифа', en: 'Plan upgrade request' },
  upgradeReqHint: { hy: 'Լրացրեք տվյալները՝ մենք կկապվենք ձեզ հետ փաթեթը փոխելու համար։', ru: 'Заполните данные — мы свяжемся с вами для смены тарифа.', en: 'Fill in your details and we will contact you to change the plan.' },
  orgName: { hy: 'Կազմակերպության անվանում', ru: 'Название организации', en: 'Organization name' },
  phone: { hy: 'Հեռախոսահամար', ru: 'Номер телефона', en: 'Phone number' },
  planChange: { hy: 'Փաթեթի փոփոխություն', ru: 'Смена тарифа', en: 'Plan change' },
  sendRequest: { hy: 'Ուղարկել հայտ', ru: 'Отправить заявку', en: 'Send request' },
  phoneRequired: { hy: 'Հեռախոսահամարը պարտադիր է', ru: 'Телефон обязателен', en: 'Phone is required' },
  upgradeSent: { hy: 'Հայտն ուղարկված է ✅', ru: 'Заявка отправлена ✅', en: 'Request sent ✅' },
  upgradeFailed: { hy: 'Չհաջողվեց ուղարկել հայտը', ru: 'Не удалось отправить заявку', en: 'Could not send the request' },
  save: { hy: 'Պահպանել', ru: 'Сохранить', en: 'Save' },
  saving: { hy: 'Պահպանում…', ru: 'Сохранение…', en: 'Saving…' },
  cancel: { hy: 'Չեղարկել', ru: 'Отмена', en: 'Cancel' },
  delete: { hy: 'Ջնջել', ru: 'Удалить', en: 'Delete' },
  deleting: { hy: 'Ջնջում…', ru: 'Удаление…', en: 'Deleting…' },
  edit: { hy: 'Խմբագրել', ru: 'Изменить', en: 'Edit' },
  active: { hy: 'Ակտիվ', ru: 'Активно', en: 'Active' },
  search: { hy: 'Որոնել…', ru: 'Поиск…', en: 'Search…' },
  all: { hy: 'Բոլորը', ru: 'Все', en: 'All' },
  optional: { hy: 'ըստ ցանկության', ru: 'необязательно', en: 'optional' },

  // menu builder / lists
  noSections: { hy: 'Բաժին չկա — ավելացրու «+ Բաժին»', ru: 'Нет разделов — добавьте «+ Раздел»', en: 'No sections — add “+ Section”' },
  noCategories: { hy: 'Կատեգորիա չկա', ru: 'Нет категорий', en: 'No categories' },
  noProducts: { hy: 'Ապրանք չկա', ru: 'Нет товаров', en: 'No products' },
  itemsWord: { hy: 'ապրանք', ru: 'товаров', en: 'items' },

  // products table
  colProduct: { hy: 'Ապրանք', ru: 'Товар', en: 'Product' },
  colCategory: { hy: 'Կատեգորիա', ru: 'Категория', en: 'Category' },
  colPrice: { hy: 'Գին', ru: 'Цена', en: 'Price' },
  colStatus: { hy: 'Կարգավիճակ', ru: 'Статус', en: 'Status' },
  inStock: { hy: 'Առկա է', ru: 'В наличии', en: 'Available' },
  outOfStock: { hy: 'Առկա չէ', ru: 'Нет в наличии', en: 'Sold out' },

  // fields / modals
  icon: { hy: 'Իկոն', ru: 'Иконка', en: 'Icon' },
  sectionField: { hy: 'Բաժին', ru: 'Раздел', en: 'Section' },
  nameTranslations: { hy: 'Անվանում · թարգմանություններ', ru: 'Название · переводы', en: 'Name · translations' },
  descTranslations: { hy: 'Նկարագրություն · թարգմանություններ', ru: 'Описание · переводы', en: 'Description · translations' },
  category: { hy: 'Կատեգորիա', ru: 'Категория', en: 'Category' },
  price: { hy: 'Գին', ru: 'Цена', en: 'Price' },
  moveLeft: { hy: 'Ձախ տեղափոխել', ru: 'Переместить влево', en: 'Move left' },
  moveRight: { hy: 'Աջ տեղափոխել', ru: 'Переместить вправо', en: 'Move right' },
  badges: { hy: 'Պիտակներ', ru: 'Бейджи', en: 'Badges' },
  badgesHint: {
    hy: 'Քարտի վրա ցուցադրվում է առավելագույնը 2 պիտակ՝ ցուցակի հերթականությամբ, իսկ ուտեստի էջին՝ մինչև 4։',
    ru: 'На карточке показываются максимум 2 бейджа — в порядке этого списка, а на странице блюда — до 4.',
    en: 'A card shows at most 2 badges, in the order of this list; a dish page shows up to 4.',
  },
  image: { hy: 'Նկար', ru: 'Изображение', en: 'Image' },
  showImage: { hy: 'Ցուցադրել նկար', ru: 'Показывать изображение', en: 'Show image' },
  showImageHint: {
    hy: 'Անջատելու դեպքում այս ուտեստը մենյուում կցուցադրվի առանց նկարի',
    ru: 'Если выключить, блюдо будет показано в меню без изображения',
    en: 'When off, this dish is shown on the menu without any image',
  },
  coverImage: { hy: 'Հետին ֆոն', ru: 'Фоновое изображение', en: 'Background image' },
  uploadCoverImage: { hy: 'Վերբեռնել ֆոն', ru: 'Загрузить фон', en: 'Upload background' },
  changeCoverImage: { hy: 'Փոխել ֆոնը', ru: 'Изменить фон', en: 'Change background' },
  coverImageHint: {
    hy: 'Ցուցադրվում է Opaline դիզայնի գլխավոր էջին՝ վերնագրի հետևում։ Չվերբեռնելու դեպքում այդ հատվածը մնում է առանց նկարի՝ մաքուր տարբերակով։',
    ru: 'Показывается на главном экране дизайна Opaline, позади названия. Если не загружено, этот блок остаётся без фото — в чистом варианте.',
    en: 'Shown on the Opaline design\'s home screen, behind the restaurant name. If none is uploaded, that section stays plain, with no photo.',
  },
  coverImageHintSide: {
    hy: 'Ցուցադրվում է գլխավոր էջում՝ անվան կողքին։ Չվերբեռնելու դեպքում այնտեղ երևում է մենյուի առաջին ապրանքի նկարը։',
    ru: 'Показывается на главном экране, рядом с названием. Если не загружено, там видно фото первого блюда из меню.',
    en: 'Shown on the home screen, next to the restaurant name. If none is uploaded, the first dish photo from the menu is shown there.',
  },
  newSection: { hy: 'Նոր բաժին', ru: 'Новый раздел', en: 'New section' },
  editSection: { hy: 'Խմբագրել բաժինը', ru: 'Изменить раздел', en: 'Edit section' },
  newCategory: { hy: 'Նոր կատեգորիա', ru: 'Новая категория', en: 'New category' },
  editCategory: { hy: 'Խմբագրել կատեգորիան', ru: 'Изменить категорию', en: 'Edit category' },
  newProduct: { hy: 'Նոր ապրանք', ru: 'Новый товар', en: 'New product' },
  editProduct: { hy: 'Խմբագրել ապրանքը', ru: 'Изменить товар', en: 'Edit product' },

  // toasts
  saved: { hy: 'Պահպանված է', ru: 'Сохранено', en: 'Saved' },
  deleted: { hy: 'Ջնջված է', ru: 'Удалено', en: 'Deleted' },
  // undo after delete
  deletedWord: { hy: 'ջնջվեց', ru: 'удалено', en: 'deleted' },
  undo: { hy: 'Վերադարձնել', ru: 'Вернуть', en: 'Undo' },
  restoring: { hy: 'Վերադարձվում է…', ru: 'Возвращаем…', en: 'Restoring…' },
  restored: { hy: 'Վերադարձվեց', ru: 'Восстановлено', en: 'Restored' },
  restoreExpired: { hy: 'Վերադարձնելու ժամկետն անցել է', ru: 'Время для отмены истекло', en: 'Too late to undo' },
  restoreFailed: { hy: 'Չհաջողվեց վերադարձնել', ru: 'Не удалось вернуть', en: 'Could not restore' },
  close: { hy: 'Փակել', ru: 'Закрыть', en: 'Close' },
  loadFailed: { hy: 'Չհաջողվեց բեռնել', ru: 'Не удалось загрузить', en: 'Failed to load' },
  createFailed: { hy: 'Չհաջողվեց ստեղծել', ru: 'Не удалось создать', en: 'Failed to create' },

  // super-admin · restaurants
  restaurants: { hy: 'Հաստատություններ', ru: 'Заведения', en: 'Businesses' },
  restaurantsHint: {
    hy: 'Կառավարեք հարթակի բոլոր հաստատությունները և ավելացրեք նորերը',
    ru: 'Управляйте всеми заведениями платформы и добавляйте новые',
    en: 'Manage all businesses on the platform and add new ones',
  },
  addRestaurant: { hy: '+ Ավելացնել հաստատություն', ru: '+ Добавить заведение', en: '+ Add business' },
  creating: { hy: 'Ստեղծվում է…', ru: 'Создание…', en: 'Creating…' },
  name: { hy: 'Անվանում', ru: 'Название', en: 'Name' },
  slogan: { hy: 'Կարգախոս', ru: 'Слоган', en: 'Slogan' },
  workingHoursLabel: { hy: 'Աշխատանքային ժամեր', ru: 'Часы работы', en: 'Working hours' },
  addressLabel: { hy: 'Հասցե', ru: 'Адрес', en: 'Address' },
  ratingLabel: { hy: 'Գնահատական', ru: 'Рейтинг', en: 'Rating' },
  wifiNameLabel: { hy: 'Wi-Fi ցանցի անուն', ru: 'Название сети Wi-Fi', en: 'Wi-Fi network name' },
  wifiPasswordLabel: { hy: 'Wi-Fi գաղտնաբառ', ru: 'Пароль Wi-Fi', en: 'Wi-Fi password' },
  wifiHint: {
    hy: 'Ցուցադրվում է հաճախորդներին հրապարակային մենյուում՝ floating կոճակով։ Դատարկ թողնելու դեպքում կոճակը չի երևում։',
    ru: 'Показывается гостям на публичном меню плавающей кнопкой. Если оставить пустым, кнопка не отображается.',
    en: 'Shown to guests on the public menu via a floating button. Leave empty to hide it.',
  },
  // Public language switcher: letters or flags.
  languageDisplayLabel: { hy: 'Լեզուների ցուցադրման տեսքը', ru: 'Вид переключателя языков', en: 'Language switcher style' },
  languageDisplayText: { hy: 'Տառերով', ru: 'Буквами', en: 'Letters' },
  languageDisplayFlag: { hy: 'Դրոշներով', ru: 'Флагами', en: 'Flags' },
  languageDisplayHint: {
    hy: 'Ընտրում է, թե հրապարակային մենյուում լեզուները ինչպես երևան՝ AM / EN / RU տառերով, թե երկրների դրոշներով։',
    ru: 'Определяет, как языки показываются в публичном меню: буквами AM / EN / RU или флагами стран.',
    en: 'Sets how languages appear on the public menu: as the letters AM / EN / RU, or as country flags.',
  },
  // Language names shown inside labels, in the admin's current language.
  langHy: { hy: 'Հայերեն', ru: 'Армянский', en: 'Armenian' },
  langRu: { hy: 'Ռուսերեն', ru: 'Русский', en: 'Russian' },
  langEn: { hy: 'Անգլերեն', ru: 'Английский', en: 'English' },
  namePlaceholder: { hy: 'Իմ սրճարանը', ru: 'Моё кафе', en: 'My Cafe' },
  slug: { hy: 'Հասցե (slug)', ru: 'Адрес (slug)', en: 'Slug' },
  theme: { hy: 'Թեմա', ru: 'Тема', en: 'Theme' },
  defaultLang: { hy: 'Հիմնական լեզու', ru: 'Язык по умолчанию', en: 'Default language' },
  ownerEmail: { hy: 'Սեփականատիրոջ էլ. հասցե', ru: 'Email владельца', en: 'Owner email' },
  ownerPassword: { hy: 'Սեփականատիրոջ գաղտնաբառ', ru: 'Пароль владельца', en: 'Owner password' },
  slugInvalid: {
    hy: 'Հասցեն պետք է լինի փոքրատառ, թվեր կամ գծիկ (2–40)',
    ru: 'Адрес: строчные буквы, цифры или дефис (2–40)',
    en: 'Slug must be lowercase letters, numbers or dashes (2–40)',
  },
  nameRequired: { hy: 'Անվանումը պարտադիր է', ru: 'Название обязательно', en: 'Name is required' },
  restaurantCreated: { hy: 'Հաստատությունը հաջողությամբ ստեղծվել է', ru: 'Заведение успешно создано', en: 'Business created successfully' },
  publicUrl: { hy: 'Հանրային հղում', ru: 'Публичная ссылка', en: 'Public URL' },
  ownerLogin: { hy: 'Մուտք', ru: 'Вход', en: 'Login' },
  ownerCredentials: { hy: 'Մուտքի տվյալներ (հաճախորդ)', ru: 'Данные для входа (клиент)', en: 'Login credentials (client)' },
  passwordKeepHint: { hy: 'Թողեք դատարկ՝ գաղտնաբառը չփոխելու համար', ru: 'Оставьте пустым, чтобы не менять пароль', en: 'Leave blank to keep the current password' },
  passwordTooShort: { hy: 'Գաղտնաբառը պետք է լինի առնվազն 6 նիշ', ru: 'Пароль должен быть не менее 6 символов', en: 'Password must be at least 6 characters' },
  newPasswordPlaceholder: { hy: 'Նոր գաղտնաբառ', ru: 'Новый пароль', en: 'New password' },
  sectionsCount: { hy: 'Բաժիններ', ru: 'Разделы', en: 'Sections' },
  productsCount: { hy: 'Ապրանքներ', ru: 'Товары', en: 'Products' },
  view: { hy: 'Դիտել', ru: 'Открыть', en: 'View' },
  noRestaurants: { hy: 'Հաստատություններ դեռ չկան', ru: 'Пока нет заведений', en: 'No businesses yet' },
  editRestaurant: { hy: 'Խմբագրել հաստատությունը', ru: 'Редактировать заведение', en: 'Edit business' },
  activeRestaurant: { hy: 'Ակտիվ (հասանելի է հանրության համար)', ru: 'Активен (виден публично)', en: 'Active (publicly visible)' },
  deleteRestaurant: { hy: 'Ջնջե՞լ հաստատությունը', ru: 'Удалить заведение?', en: 'Delete business?' },
  deleteRestaurantConfirm: {
    hy: '«{name}» հաստատությունը և դրա բոլոր բաժինները, կատեգորիաները, մենյուի տարրերը և հարակից տվյալները մշտապես կհեռացվեն։ Այս գործողությունը հնարավոր չէ հետարկել։',
    ru: 'Заведение «{name}» и все его разделы, категории, позиции меню и связанные данные будут удалены навсегда. Это действие нельзя отменить.',
    en: 'The business “{name}” and all of its sections, categories, menu items, and related data will be permanently deleted. This action cannot be undone.',
  },

  // image crop editor
  cropPhoto: { hy: 'Կադրել նկարը', ru: 'Кадрирование фото', en: 'Crop photo' },
  cropHint: { hy: 'Քաշիր և մեծացրու/փոքրացրու, որպեսզի ուզած մասը մնա կադրում։ «Կիրառել»-ից հետո նկարը միանգամից պահպանվում է (նոր ապրանքի/կատեգորիայի դեպքում՝ ձևի «Պահպանել»-ով)։', ru: 'Перетаскивайте и масштабируйте, чтобы нужная часть осталась в кадре. После «Применить» фото сразу сохраняется (для нового товара/категории — кнопкой «Сохранить» в форме).', en: 'Drag and zoom so the part you want stays in the frame. “Apply” saves the photo right away (for a new product/category, with the form’s “Save”).' },
  imageSaved: { hy: 'Նկարը պահպանվեց', ru: 'Фото сохранено', en: 'Photo saved' },
  imageRemoved: { hy: 'Նկարը հեռացվեց', ru: 'Фото удалено', en: 'Photo removed' },
  cropZoom: { hy: 'Քանակացում', ru: 'Масштаб', en: 'Zoom' },
  cropReset: { hy: 'Վերարկել', ru: 'Сброс', en: 'Reset' },
  cropSave: { hy: 'Կիրառել', ru: 'Применить', en: 'Apply' },
  cropSaving: { hy: 'Կիրառվում է…', ru: 'Применение…', en: 'Applying…' },
  cropCancel: { hy: 'Չեղարկել', ru: 'Отмена', en: 'Cancel' },
  cropEdit: { hy: 'Փոխել կադրումը', ru: 'Изменить кадр', en: 'Edit crop' },
  cropFrameBanner: { hy: 'Կադրը 16:5 է՝ ճիշտ այնպես, ինչպես երևում է դեսքթոփ բաններում', ru: 'Кадр 16:5 — ровно так, как баннер выглядит на десктопе', en: 'The frame is 16:5 — exactly how the desktop banner shows it' },
  cropFrameMobile: { hy: 'Կադրը 4:3 է՝ ճիշտ այնպես, ինչպես երևում է հեռախոսի բաններում', ru: 'Кадр 4:3 — ровно так, как баннер выглядит на телефоне', en: 'The frame is 4:3 — exactly how the mobile banner shows it' },
  replaceImage: { hy: 'Փոխել', ru: 'Заменить', en: 'Replace' },
  cropFailed: { hy: 'Չհաջողվեց մշակել նկարը', ru: 'Не удалось обработать фото', en: 'Could not process the photo' },

  // subscription payments (super-admin)
  payment: { hy: 'Վճարում', ru: 'Оплата', en: 'Payment' },
  paymentTitle: { hy: 'Վճարում', ru: 'Оплата', en: 'Payment' },
  paymentMark: { hy: 'Նշել վճարում', ru: 'Отметить оплату', en: 'Record payment' },
  paymentUntil: { hy: 'մինչև', ru: 'до', en: 'until' },
  paymentDaysLeft: { hy: 'օր մնաց', ru: 'дн. осталось', en: 'days left' },
  paymentEndsToday: { hy: 'այսօր ավարտվում է', ru: 'заканчивается сегодня', en: 'ends today' },
  paymentExpired: { hy: 'Ժամկետանց', ru: 'Просрочено', en: 'Expired' },
  paymentFrom: { hy: 'սկսած', ru: 'с', en: 'from' },
  paymentStepDay: { hy: 'Վճարման օրը', ru: 'День оплаты', en: 'Payment day' },
  paymentStepPeriod: { hy: 'Ժամկետը', ru: 'Срок', en: 'Period' },
  paymentToday: { hy: 'Այսօր', ru: 'Сегодня', en: 'Today' },
  paymentMonths1: { hy: '1 ամիս', ru: '1 месяц', en: '1 month' },
  paymentMonths3: { hy: '3 ամիս', ru: '3 месяца', en: '3 months' },
  paymentMonths6: { hy: '6 ամիս', ru: '6 месяцев', en: '6 months' },
  paymentMonths12: { hy: '1 տարի', ru: '1 год', en: '1 year' },
  paymentSave: { hy: 'Նշել վճարումը', ru: 'Сохранить оплату', en: 'Save payment' },
  paymentSaved: { hy: 'Վճարումը նշվեց', ru: 'Оплата сохранена', en: 'Payment saved' },
  paymentHistory: { hy: 'Վճարումների պատմություն', ru: 'История оплат', en: 'Payment history' },
  paymentHistoryEmpty: { hy: 'Վճարումներ դեռ չկան', ru: 'Оплат пока нет', en: 'No payments yet' },
  paymentDeleteConfirm: { hy: 'Այո, ջնջել', ru: 'Да, удалить', en: 'Yes, delete' },

  // activate / deactivate a restaurant (super-admin)
  activate: { hy: 'Ակտիվացնել', ru: 'Активировать', en: 'Activate' },
  deactivate: { hy: 'Ապաակտիվացնել', ru: 'Деактивировать', en: 'Deactivate' },
  inactiveBadge: { hy: 'Ապաակտիվ', ru: 'Отключён', en: 'Inactive' },
  deactivateTitle: { hy: 'Ապաակտիվացնե՞լ «{name}»-ը', ru: 'Деактивировать «{name}»?', en: 'Deactivate “{name}”?' },
  deactivateConfirm: {
    hy: 'Հյուրերի համար մենյուն այլևս չի բացվի, իսկ սեփականատերը չի կարողանա աշխատել ադմին-պանելում։ Ոչինչ չի ջնջվում․ ցանկացած պահի կարող եք նորից ակտիվացնել։',
    ru: 'Меню перестанет открываться для гостей, а владелец не сможет работать в админ-панели. Ничего не удаляется — включить снова можно в любой момент.',
    en: 'Guests will no longer be able to open the menu, and the owner will be locked out of the admin panel. Nothing is deleted — you can activate it again at any time.',
  },
  restaurantActivated: { hy: 'Հաստատությունը ակտիվացվեց', ru: 'Заведение активировано', en: 'Business activated' },
  restaurantDeactivated: { hy: 'Հաստատությունը ապաակտիվացվեց', ru: 'Заведение деактивировано', en: 'Business deactivated' },
  actionFailed: { hy: 'Չհաջողվեց', ru: 'Не удалось', en: 'Something went wrong' },

  // the owner's subscription (dashboard card + warning banner)
  subscription: { hy: 'Բաժանորդագրություն', ru: 'Подписка', en: 'Subscription' },
  subPaidUntil: { hy: 'Վճարված է մինչև', ru: 'Оплачено до', en: 'Paid until' },
  subStatusActive: { hy: 'Ակտիվ', ru: 'Активна', en: 'Active' },
  subStatusSoon: { hy: 'Շուտով ավարտվում է', ru: 'Скоро истекает', en: 'Ending soon' },
  subStatusExpired: { hy: 'Ժամկետանց', ru: 'Просрочена', en: 'Expired' },
  subStatusUpcoming: { hy: 'Սկսվում է {date}-ին', ru: 'Начинается {date}', en: 'Starts on {date}' },
  subNoPayment: { hy: 'Վճարման ժամկետը դեռ նշված չէ', ru: 'Срок оплаты ещё не указан', en: 'No payment period recorded yet' },

  // self-signup free trial
  trialBadge: { hy: 'Անվճար փորձաշրջան', ru: 'Бесплатный период', en: 'Free trial' },
  trialShort: { hy: 'Փորձաշրջան', ru: 'Пробный период', en: 'Trial' },
  trialUntil: { hy: 'Փորձաշրջանը՝ մինչև', ru: 'Пробный период до', en: 'Trial until' },
  trialInfo: {
    hy: 'Դուք օգտվում եք Professional փաթեթի բոլոր հնարավորություններից՝ {days} օր անվճար։ Ժամկետից հետո մենյուն կշարունակի աշխատել հյուրերի համար, իսկ խմբագրելու համար անհրաժեշտ կլինի ընտրել փաթեթ։',
    ru: 'Вам доступны все возможности Professional — {days} дней бесплатно. После этого меню продолжит работать для гостей, а для редактирования нужно будет выбрать тариф.',
    en: 'You have everything in Professional — {days} days free. Afterwards the menu keeps working for guests; to edit it you’ll choose a plan.',
  },
  trialSoonMsg: {
    hy: 'Անվճար փորձաշրջանն ավարտվում է {date}-ին։ Ընտրեք փաթեթ, որ շարունակեք խմբագրել մենյուն։',
    ru: 'Бесплатный период заканчивается {date}. Выберите тариф, чтобы продолжить редактировать меню.',
    en: 'Your free trial ends on {date}. Choose a plan to keep editing your menu.',
  },
  trialEnded: { hy: 'Փորձաշրջանն ավարտվել է', ru: 'Пробный период закончился', en: 'Trial has ended' },
  trialEndsToday: { hy: 'Ավարտվում է այսօր', ru: 'Заканчивается сегодня', en: 'Ends today' },
  trialChoosePlan: { hy: 'Ընտրել փաթեթ', ru: 'Выбрать тариф', en: 'Choose a plan' },
  trialLockTitle: { hy: 'Անվճար փորձաշրջանն ավարտվել է', ru: 'Бесплатный период закончился', en: 'Your free trial has ended' },
  trialLockSub: { hy: 'Ձեր {days} օրը Professional-ով ավարտվեց', ru: 'Ваши {days} дней Professional закончились', en: 'Your {days} days of Professional are over' },
  trialLockMenuLive: {
    hy: 'Ձեր մենյուն շարունակում է աշխատել․ հյուրերը QR կոդով տեսնում են այն ինչպես նախկինում։',
    ru: 'Ваше меню продолжает работать — гости по-прежнему открывают его по QR-коду.',
    en: 'Your menu is still live — guests keep opening it from the QR code as before.',
  },
  trialLockBody: {
    hy: 'Մենյուն խմբագրելու համար (ապրանքներ, գներ, նկարներ, դիզայն) ընտրեք փաթեթ․ թողեք հայտ կամ զանգահարեք մեզ, և մենք կակտիվացնենք այն նույն օրը։ Ձեր բոլոր տվյալները պահպանված են։',
    ru: 'Чтобы редактировать меню (товары, цены, фото, дизайн), выберите тариф — оставьте заявку или позвоните нам, и мы активируем его в тот же день. Все ваши данные сохранены.',
    en: 'To edit your menu (items, prices, photos, design) choose a plan — leave a request or call us and we’ll activate it the same day. All your data is kept.',
  },
  trialSaUntil: { hy: 'Փորձ․ մինչև', ru: 'Проба до', en: 'Trial till' },
  trialSaExpired: { hy: 'Փորձ․ ավարտված', ru: 'Проба истекла', en: 'Trial ended' },
  trialEndLabel: { hy: 'Փորձաշրջանի ավարտ', ru: 'Конец пробного периода', en: 'Trial end' },
  trialEndClear: { hy: 'Հանել', ru: 'Убрать', en: 'Clear' },
  trialEndHint: {
    hy: 'Ներառյալ այդ օրը։ Դատարկ՝ փորձաշրջան չկա։ Վճարում նշելիս ադմինն ինքնին բացվում է։',
    ru: 'Включая этот день. Пусто — без пробного периода. Запись оплаты сама открывает админку.',
    en: 'Inclusive. Empty = no trial. Recording a payment unlocks the admin by itself.',
  },
  subSoonMsg: {
    hy: 'Բաժանորդագրության ժամկետն ավարտվում է {date}-ին։ Երկարացնելու համար կապվեք մեզ հետ։',
    ru: 'Подписка заканчивается {date}. Чтобы продлить, свяжитесь с нами.',
    en: 'Your subscription ends on {date}. Contact us to renew.',
  },
  subExpiredMsg: {
    hy: 'Բաժանորդագրության ժամկետն ավարտվել է {date}-ին։ Երկարացնելու համար կապվեք մեզ հետ։',
    ru: 'Подписка закончилась {date}. Чтобы продлить, свяжитесь с нами.',
    en: 'Your subscription ended on {date}. Contact us to renew.',
  },
}

export const ADMIN_LANGS: { code: AdminLang; label: string }[] = [
  { code: 'hy', label: 'ՀԱՅ' },
  { code: 'ru', label: 'РУС' },
  { code: 'en', label: 'ENG' },
]

export const useAdminI18n = () => {
  const lang = useState<AdminLang>('admin-lang', () => 'hy')

  // Restore persisted choice on the client.
  if (import.meta.client) {
    const saved = localStorage.getItem('admin-lang') as AdminLang | null
    if (saved && saved !== lang.value) lang.value = saved
  }

  const setLang = (l: AdminLang) => {
    lang.value = l
    if (import.meta.client) localStorage.setItem('admin-lang', l)
  }

  const t = (key: keyof typeof T): string => T[key]?.[lang.value] ?? String(key)

  return { lang, setLang, t, langs: ADMIN_LANGS }
}
