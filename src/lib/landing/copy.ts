import type { Locale } from '@/lib/i18n/config'
import type { GalleryPlanId } from '@/lib/plans'

/**
 * Marketing landing copy. Kept apart from the app dictionaries — this text
 * is long-form and changes with campaigns, not with UI.
 */

export interface LandingCopy {
  nav: { features: string; galleries: string; pricing: string; blog: string; signIn: string; ctaShort: string; dashboard: string }
  hero: {
    chips: string[]
    titleBefore: string
    titleAccent: string
    titleAfter: string
    /** Keyword-bearing line right under the H1. */
    subtitle: string
    lede: string
    cta: string
    ctaNote: string
    statNumber: string
    statText: string
    mockName: string
    mockTitle: string
  }
  strip: { label: string }
  products: {
    label: string
    titleBefore: string
    titleAccent: string
    lede: string
    items: { no: string; title: string; text: string; tagStrong: string; tagRest: string }[]
  }
  bento: {
    label: string
    titleBefore: string
    titleAccent: string
    cards: {
      selection: { label: string; text: string }
      galleryPhoto: string
      protection: { label: string; text: string }
      archive: { label: string; text: string }
      brand: { label: string; text: string }
      stats: { label: string; number: string; text: string }
      themes: { label: string; text: string; chips: string[] }
      previewPhoto: string
      importZip: { label: string; text: string }
      video: { label: string; text: string }
      language: { label: string; text: string }
    }
  }
  principles: {
    huge: string
    title: string
    lede: string
    items: { title: string; text: string }[]
  }
  pricing: {
    label: string
    titleBefore: string
    titleAccent: string
    lede: string
    perMonth: string
    freeLabel: string
    yearHint: (year: string) => string
    storage: (gb: number) => string
    popular: string
    fineprint: string
    plans: Record<GalleryPlanId, { name: string; note: string; bullets: string[] }>
    planCta: string
  }
  referral: {
    label: string
    title: string
    lede: string
    steps: string[]
    cta: string
  }
  faq: { label: string; title: string; items: { q: string; a: string }[] }
  final: { label: string; titleBefore: string; titleAccent: string; cta: string }
  footer: { tagline: string; blog: string; terms: string; privacy: string }
}

const uk: LandingCopy = {
  nav: {
    features: 'Можливості',
    galleries: 'Галереї',
    pricing: 'Тарифи',
    blog: 'Блог',
    signIn: 'Увійти',
    ctaShort: 'Почати безкоштовно',
    dashboard: 'Кабінет',
  },
  hero: {
    chips: ['Весілля', "Сім'ї", 'Портрети', 'Студії'],
    titleBefore: 'Усе, що стається ',
    titleAccent: 'після',
    titleAfter: ' зйомки',
    subtitle: 'Онлайн-галерея для фотографа: передайте фото клієнту одним красивим посиланням.',
    lede:
      'Галереї, у яких клієнт одразу розуміє, як забрати фото — без Google Drive і питань «як завантажити». Відбір кадрів сердечками, пароль і термін дії, оригінали без стискання. Скрізь лише ваш бренд.',
    cta: 'Почати безкоштовно',
    ctaNote: '3 ГБ безкоштовно, кожна галерея відкрита 30 днів. Без картки.',
    statNumber: '30 000',
    statText: 'фотографій передано клієнтам через галереї проЯв',
    mockName: 'Олена Романюк',
    mockTitle: 'Весільні історії',
  },
  strip: { label: 'Роботи фотографів' },
  products: {
    label: 'Клієнтські галереї',
    titleBefore: 'Клієнтська галерея для фотографа — ',
    titleAccent: 'під вашим брендом',
    lede:
      'Усе починається з галерей — саме там фотограф щотижня зустрічається з клієнтом.',
    items: [
      {
        no: '01 — Галереї',
        title: 'Передавайте зйомки красиво',
        text: 'Завантажуєте фотографії — клієнт отримує красиве посилання й качає сам, без Google Drive і питань «як завантажити». Обране, пароль, термін дії, архів, статистика.',
        tagStrong: 'Оригінали без стискання.',
        tagRest: ' Файли — як зняли',
      },
    ],
  },
  bento: {
    label: 'Все в одному кабінеті',
    titleBefore: 'Галерея з паролем, відбором і zip — ',
    titleAccent: 'дрібниці спокійної роботи',
    cards: {
      selection: {
        label: 'Відбір',
        text: 'Клієнт сердечком позначає кадри на ретуш — список файлів експортується одним кліком',
      },
      galleryPhoto: 'Галерея',
      protection: { label: 'Захист', text: 'Пароль і термін дії на кожну галерею' },
      archive: { label: 'Архів', text: 'Все однією кнопкою — zip збирається без черг і очікувань' },
      brand: { label: 'Ваш бренд', text: 'Ваше лого в галереї, нашого підпису немає — з Базового' },
      stats: { label: 'Статистика', number: '247', text: 'переглядів галереї цього тижня' },
      themes: {
        label: 'Дизайн галереї',
        text: 'Три настрої й пʼять розкладок',
        chips: ['Мозаїка', 'Колаж', 'Едіторіал', 'Квадрати', 'Портрет 3:4'],
      },
      previewPhoto: 'Превʼю без втрат швидкості',
      importZip: { label: 'Перехід', text: 'Галереї з Pixieset чи Pic-Time — імпортом zip-архіву' },
      video: {
        label: 'Великі відео',
        text: 'Завантаження частинами: обрив мережі на 95% коштує секунд, а не години',
      },
      language: { label: 'Українською', text: 'Інтерфейс для вас і клієнта — українською, тарифи в гривні' },
    },
  },
  principles: {
    huge: 'Принципи',
    title: 'Те, як платформа влаштована зсередини',
    lede: 'Це не список фіч — це рішення, які не переглядаються.',
    items: [
      {
        title: 'Ваш бренд попереду',
        text: 'З першого платного тарифу в галереях немає жодної згадки про нас. Клієнт бачить лише фотографа.',
      },
      {
        title: 'Клієнту — без реєстрації',
        text: 'Клієнт відкриває галерею за посиланням, обирає фото сердечками й завантажує оригінали без жодного акаунта.',
      },
      {
        title: 'Оригінали недоторканні',
        text: 'Файли зберігаються байт у байт. Клієнт переглядає швидкі превʼю, а завантажує повну якість.',
      },
      {
        title: 'Медіа — напряму',
        text: 'Фото й відео йдуть зі сховища просто в браузер клієнта, а не через наш сервер, — тому великі галереї й zip не чекають у черзі.',
      },
    ],
  },
  pricing: {
    label: 'Тарифи',
    titleBefore: 'Тарифи онлайн-галереї: ',
    titleAccent: 'платите лише за місце',
    lede:
      'Відбір фото клієнтом безкоштовний для всіх. Платні тарифи знімають наш брендинг і додають відео та більше місця, а з Плюса — статистику.',
    perMonth: '/ місяць',
    freeLabel: 'без картки',
    yearHint: (year) => `або ${year} ₴ на рік — два місяці в подарунок`,
    storage: (gb) => (gb >= 1024 ? `${gb / 1024} ТБ сховища` : `${gb} ГБ сховища`),
    popular: 'Рекомендуємо',
    fineprint:
      'Оплата карткою будь-якого українського банку. Скасувати можна будь-коли — ще 14 днів усе працює на повному ліміті. Далі, якщо ви понад безкоштовні 3 ГБ, галереї закриваються для клієнтів, а файли зберігаються ще 60 днів.',
    plans: {
      free: {
        name: 'Безкоштовний',
        note: 'Кожна галерея відкрита 30 днів — щоб спробувати',
        bullets: ['Відбір фото клієнтом', 'Галереї з паролем і терміном дії', 'Без обмеження кількості галерей'],
      },
      basic: {
        name: 'Базовий',
        note: 'Ваш бренд — і лише він',
        bullets: ['Без нашого брендингу', 'Ваше лого в галереї', 'Відео в галереях'],
      },
      plus: {
        name: 'Плюс',
        note: 'Для повного робочого сезону',
        bullets: ['Все з Базового', 'Статистика переглядів', '500 ГБ сховища'],
      },
      pro: {
        name: 'Максимальний',
        note: 'Великі архіви та щільний календар',
        bullets: ['Все з Плюса', 'Пріоритетна підтримка', '1 ТБ сховища'],
      },
    },
    planCta: 'Обрати',
  },
  referral: {
    label: 'Реферальна програма',
    title: 'Запрошуйте колег — і отримуйте 10% з кожної їхньої оплати',
    lede: 'Поділіться посиланням із фотографом. Коли він оформить платний тариф, вам нараховується 10% кредитом із кожної його оплати — і далі щомісяця. Кредит автоматично зменшує ваш наступний рахунок.',
    steps: [
      'Берете своє посилання в кабінеті.',
      'Колега реєструється за ним і оформлює платний тариф.',
      'Вам щомісяця капає 10% кредитом — автоматично.',
    ],
    cta: 'Отримати посилання',
  },
  faq: {
    label: 'Питання, які ставлять найчастіше',
    title: 'Питання про онлайн-галереї проЯв',
    items: [
      {
        q: 'Чи бачать клієнти, що галерея зроблена на проЯв?',
        a: "На безкоштовному тарифі внизу галереї стоїть маленький підпис «Створено на проЯв». Уже з Базового його немає: на сторінках — лише ваше ім'я, ваш логотип і ваші фотографії.",
      },
      {
        q: 'Що станеться з файлами, якщо я скасую підписку?',
        a: '14 днів усе працює як раніше. Якщо ви вміщаєтеся в безкоштовні 3 ГБ — акаунт просто стає безкоштовним. Якщо ні — галереї закриваються для клієнтів, а файли зберігаються ще 60 днів: ви бачите все в кабінеті, можете завантажити архівом або продовжити тариф. Перед видаленням попередимо листами за 30, 7 і 1 день.',
      },
      {
        q: 'Чи стискаються мої фотографії?',
        a: 'Оригінали зберігаються байт у байт як завантажені. Для швидкого перегляду клієнт бачить згенеровані превʼю, але кнопка завантаження завжди віддає оригінал.',
      },
    ],
  },
  final: {
    label: 'Почніть із однієї галереї',
    titleBefore: 'Наступну зйомку віддайте клієнту ',
    titleAccent: 'красиво',
    cta: 'Створити безкоштовний акаунт',
  },
  footer: {
    tagline: 'Онлайн-галереї для фотографів України',
    blog: 'Блог',
    terms: 'Публічна оферта',
    privacy: 'Політика конфіденційності',
  },
}

const en: LandingCopy = {
  nav: { features: 'Features', galleries: 'Galleries', pricing: 'Pricing', blog: 'Blog', signIn: 'Sign in', ctaShort: 'Start for free', dashboard: 'Dashboard' },
  hero: {
    chips: ['Weddings', 'Families', 'Portraits', 'Studios'],
    titleBefore: 'Everything that happens ',
    titleAccent: 'after',
    titleAfter: ' the shutter clicks',
    subtitle: 'An online client gallery for photographers: deliver a shoot with one beautiful link.',
    lede:
      'Galleries where the client instantly knows how to grab their photos — no Google Drive, no "how do I download this?". Favourites, a password and expiry, uncompressed originals. Your brand everywhere.',
    cta: 'Start for free',
    ctaNote: '3 GB free, each gallery stays open 30 days. No card.',
    statNumber: '30 000',
    statText: 'photos delivered to clients through proiav galleries',
    mockName: 'Olena Romaniuk',
    mockTitle: 'Wedding stories',
  },
  strip: { label: 'Photographers’ work' },
  products: {
    label: 'Client galleries',
    titleBefore: 'A client gallery for photographers — ',
    titleAccent: 'under your brand',
    lede:
      'It all starts with galleries — that is where a photographer meets clients every week.',
    items: [
      {
        no: '01 — Galleries',
        title: 'Deliver shoots beautifully',
        text: 'Upload the photos — the client gets a beautiful link and downloads on their own, no Google Drive and no "how do I download this?". Favorites, password, expiry, zip, stats.',
        tagStrong: 'Originals uncompressed.',
        tagRest: ' Files exactly as shot',
      },
    ],
  },
  bento: {
    label: 'All in one dashboard',
    titleBefore: 'The small things that make work ',
    titleAccent: 'calm',
    cards: {
      selection: {
        label: 'Selection',
        text: 'Clients heart the frames for retouching — export the file list in one click',
      },
      galleryPhoto: 'Gallery',
      protection: { label: 'Protection', text: 'Password and expiry on every gallery' },
      archive: { label: 'Archive', text: 'Everything in one click — the zip builds with no queues' },
      brand: { label: 'Your brand', text: 'Your logo in the gallery and no badge of ours — from Basic' },
      stats: { label: 'Stats', number: '247', text: 'gallery views this week' },
      themes: {
        label: 'Gallery design',
        text: 'Three moods, five layouts',
        chips: ['Masonry', 'Collage', 'Editorial', 'Squares', 'Portrait 3:4'],
      },
      previewPhoto: 'Previews with zero speed loss',
      importZip: { label: 'Switching', text: 'Galleries from Pixieset or Pic-Time — import the zip' },
      video: {
        label: 'Large videos',
        text: 'Chunked uploads: a network drop at 95% costs seconds, not hours',
      },
      language: { label: 'In Ukrainian', text: 'Ukrainian for you and your client, prices in hryvnia' },
    },
  },
  principles: {
    huge: 'Principles',
    title: 'How the platform is built inside',
    lede: 'Not a feature list — decisions that do not get revisited.',
    items: [
      {
        title: 'Your brand up front',
        text: 'From the first paid tier, galleries never mention us. The client sees only the photographer.',
      },
      {
        title: 'No sign-up for clients',
        text: 'Clients open the gallery from a link, heart their picks and download originals without any account.',
      },
      {
        title: 'Originals are untouchable',
        text: 'Files are stored byte for byte. Clients browse fast previews and download full quality.',
      },
      {
        title: 'Media goes direct',
        text: 'Photos and videos travel from storage straight to the client’s browser, not through our server — so big galleries and zips never wait in a queue.',
      },
    ],
  },
  pricing: {
    label: 'Pricing',
    titleBefore: 'Online gallery pricing: ',
    titleAccent: 'pay only for storage',
    lede:
      'Client photo selection is free for everyone. Paid tiers remove our branding and add video and more room; Plus adds statistics.',
    perMonth: '/ month',
    freeLabel: 'no card',
    yearHint: (year) => `or ${year} ₴ per year — two months free`,
    storage: (gb) => (gb >= 1024 ? `${gb / 1024} TB of storage` : `${gb} GB of storage`),
    popular: 'Recommended',
    fineprint:
      'Pay with any Ukrainian bank card. Cancel anytime — everything keeps working for 14 more days. After that, if you are over the free 3 GB, galleries close to clients and files are kept for 60 more days.',
    plans: {
      free: {
        name: 'Free',
        note: 'Each gallery stays open 30 days — to try it out',
        bullets: ['Client photo selection', 'Password & expiry on galleries', 'Unlimited galleries'],
      },
      basic: {
        name: 'Basic',
        note: 'Your brand — and only yours',
        bullets: ['No our branding', 'Your logo in galleries', 'Video in galleries'],
      },
      plus: {
        name: 'Plus',
        note: 'For a full working season',
        bullets: ['Everything in Basic', 'View statistics', '500 GB of storage'],
      },
      pro: {
        name: 'Maximum',
        note: 'Large archives and a dense calendar',
        bullets: ['Everything in Plus', 'Priority support', '1 TB of storage'],
      },
    },
    planCta: 'Choose',
  },
  referral: {
    label: 'Referral program',
    title: 'Invite colleagues — earn 10% of every payment they make',
    lede: 'Share your link with a photographer. When they take a paid plan, you earn 10% credit from each of their payments — every month. The credit automatically reduces your next invoice.',
    steps: [
      'Grab your link in the dashboard.',
      'A colleague signs up with it and takes a paid plan.',
      'You earn 10% credit every month — automatically.',
    ],
    cta: 'Get your link',
  },
  faq: {
    label: 'Frequently asked',
    title: 'The important bits, briefly',
    items: [
      {
        q: 'Do clients see the gallery is made on proiav?',
        a: 'On the free tier a small “Made with proiav” note sits at the bottom of the gallery. From Basic up it is gone: pages carry only your name, your logo and your photos.',
      },
      {
        q: 'What happens to files if I cancel?',
        a: 'Everything keeps working for 14 days. If you fit into the free 3 GB, the account simply becomes free. If not, galleries close to clients and files are kept for 60 more days: you still see everything, can download it or renew the plan. We email you 30, 7 and 1 day before deletion.',
      },
      {
        q: 'Are my photos compressed?',
        a: 'Originals are stored byte for byte. Clients browse generated previews, but the download button always serves the original.',
      },
    ],
  },
  final: {
    label: 'Start with one gallery',
    titleBefore: 'Deliver your next shoot ',
    titleAccent: 'beautifully',
    cta: 'Create a free account',
  },
  footer: {
    tagline: 'Online client galleries for photographers in Ukraine',
    blog: 'Blog',
    terms: 'Public offer',
    privacy: 'Privacy policy',
  },
}

export function getLandingCopy(locale: Locale): LandingCopy {
  // Only Ukrainian is fully authored for marketing; every other locale gets
  // English (client languages don't have a translated landing page).
  return locale === 'uk' ? uk : en
}
