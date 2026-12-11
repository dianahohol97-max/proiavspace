# CLAUDE.md

## Як ми випускаємо зміни

- **Vercel збирає лише `main`**, тож кожен мерж у `main` — це платна збірка. Мерджимо в `main` лише цілим релізом, не окремими дрібними PR.
- **Уся робота йде в релізній гілці `release/<номер>`** або в гілках від неї. Пушити в ці гілки можна скільки завгодно: збірок вони не запускають.
- **Перед тим як пропонувати мерж у `main`:**
  1. `npx tsc --noEmit`
  2. `npx tsx --experimental-test-module-mocks --test tests/audit-storage/*.test.ts` (або `npm run test:audit`; без прапорця падає блок «Тариф і оплата (рендер)», бо `mock.module` вимагає `--experimental-test-module-mocks`)
  3. Коротко українською: що змінилося, що перевірено, що треба перевірити руками після деплою.
- **Ніколи не мерджити в `main` без прямого «мерджимо»** від власниці репозиторію.
- **Міграції Supabase:** доступ до бази є, але міграції накочує **лише Claude у чаті і тільки після прямого «так» від власниці** на конкретну міграцію. В інших сесіях (Claude Code, гілки, CI) міграції не накочувати: лише складати файли в `supabase/migrations/` і писати в PR, які з них треба застосувати до мержу і в якому порядку.
  - **Реєстр номерів міграцій.** Хто бере номер, дописує себе сюди у своїй гілці, щоб дві сесії не взяли той самий:
    - `0053`–`0055` — db/1, застосовані 7.11.2026
    - `0056`–`0057` — db/1 (PR-01, LC-02), чекають релізу `release/4`: накочуються безпосередньо перед мержем у `main`; код релізу від них не залежить
    - `0058` — бронювання (`release/6`, `0058_booking_all_day_slots.sql`), не застосована
    - `0059` — AI-відбір кадрів (`release/7`, `0059_culling_decisions.sql`: рішення відбору в акаунті), не застосована; код `release/7` без неї працює (IndexedDB)
    - `0060` — захист БД (`feat/db-hardening` → `release/4`, `0060_db_hardening.sql`): search_path для `normalize_email`/`plan_storage_bytes`; без EXECUTE для anon: `profiles_clear_free_expiry` (також authenticated), `owner_has_paid_plan`; `release_expired_slots` лише власнику; не застосована
    - `0061`–`0062` — альбоми, етап 1 (`release/8`), не застосовані
    - `0063` — завантаження й докачування (`release/5`, `0063_upload_reservations.sql`), не застосована
    - `0064` — теми сайтів v2 (`release/4`, `0064_site_themes_v2.sql`: розширює `sites_theme_check` 13 новими id тем), не застосована; без неї збереження нової теми в редакторі падає на CHECK, решта коду працює
    - `0065` — альбоми, етап 1.1 (`release/8`, `0065_album_texts_rotation_cover_retention.sql`: тексти/поворот/обкладинка/зберігання службової галереї; перейменовано з 0064 через конфлікт із темами), не застосована; без неї код альбомів не створить проєкт і не збереже текст/поворот, решта сайту працює; порядок для альбомів: 0061 → 0062 → 0065
    - `0066` — обране для Lightroom + лист «Ваші фото готові» (`feat/client-picks` → `release/4`, `0066_client_picks_ready_email.sql`; замовлено як 0064, перейменовано через конфлікт із темами): `assets.source_file_name`; `galleries.client_email`/`client_email_consent_at`/`ready_email_sent_at` без грантів для anon/authenticated; не застосована; код без неї працює (завантаження без назви, блок листа пише «після оновлення бази»)
    - `0067` — дата зйомки (`feat/gallery-grid` → `release/4`, `0067_asset_taken_at.sql`): `assets.taken_at` + `sort_gallery_assets(uuid, text)` для «Порядок: за часом зйомки»; не застосована (замовлено як 0061, потім 0066 — обидва номери зайняли інші гілки); без неї код працює (завантаження пише фото без дати, кнопка сортування каже, що потрібна міграція)
    - `0068` — застосунок фотографа на телефоні (`feat/photographer-app` → `release/4`, `0068_push_notifications.sql`): `push_subscriptions`, `push_preferences` (RLS лише власник), `push_deliveries` (лише service role); не застосована; без неї кабінет працює, блок «Сповіщення» пише «після оновлення бази», сповіщення не надсилаються
    - `0069` — підтримка (`feat/support` → `release/4`, `0069_support_requests.sql`; замовлено як 0068, той номер зайняв застосунок фотографа): таблиця `support_requests` (звернення з кабінету «Допомога» і /contact), RLS: вставка лише service role, власник читає свої; не застосована; код без неї працює (лист на hello@ іде, insert падає в Sentry, ліміт на IP — лише в памʼяті інстансу)
    - `0070` — перемикач завантажень (`feat/download-toggle` → `release/4`, `0070_gallery_downloads_enabled.sql`; замовлено як 0068, перейменовано: 0068 зайняв застосунок фотографа, 0069 — підтримка): `galleries.downloads_enabled boolean not null default true` + `grant select` для anon/authenticated; не застосована; без неї код працює (завантаження дозволені, перемикач у кабінеті каже, що потрібне оновлення бази)
    - `0071` — режим порядку галереї (`feat/gallery-sort-mode` → `release/4`, `0071_gallery_sort_mode.sql`; `0069` — підтримка, `0070` — перемикач завантажень): `galleries.sort_mode` (`manual`/`taken_at`, дефолт `manual`, select для anon/authenticated) + `sort_gallery_assets` (та сама сигнатура) запамʼятовує режим; накочувати **після `0067`**; не застосована; без неї код працює (усе `manual`, нові фото в кінець, кнопки сортують, але режим не запамʼятовують)
    - `0072` — мови листів (`feat/i18n-emails` → `release/4`, `0072_email_locales.sql`): `profiles.locale` — усі 9 мов + `grant update (locale)` для authenticated; `galleries.share_locale` (мова посилання з «Поділитися», без грантів для anon/authenticated); не застосована; без неї листи йдуть як зараз (uk, або en для тих, у кого вже en), кабінет працює
    - `0073` — безпека (`release/10`, `0073_security_hardening.sql`): revoke `update(logo_url)` у authenticated; check схеми `contact_url` (not valid); тригер статусу власного домену сайту; `set_selection`/`list_selections` лише service role. Код `release/10` працює і з нею, і без неї, але **старий код прода з нею ламає** збереження логотипа й вибір фото — накочувати одразу **після** деплою
    - `0074` — службова галерея альбому на Free (`release/11`, `0074_album_service_gallery_free.sql`): `galleries_album_service_keep` знімає строк Free лише на платному тарифі; на Free — звичайні 30 днів. `create or replace` з тією ж сигнатурою, безпечна для коду прода; накочувати після `0065`
    - `0075` — тема сайту «Потік» (`release/11`, `0075_site_theme_potik.sql`): розширює `sites_theme_check` id `potik`; накочувати після `0064`; без неї збереження «Потік» у редакторі падає на CHECK, решта працює
    - **наступний вільний номер — `0076`**
  - Нова міграція має бути безпечною для коду, що зараз на проді (нові колонки з дефолтами, `create or replace` з тими самими сигнатурами). Якщо код без міграції падає, написати це в PR явно.

## Мови (9: uk, en, pl, de, es, fr, it, ro, pt)

- **Новий рядок інтерфейсу — одразу в усі 9 мов**: словники `src/lib/i18n/dictionaries/*.ts`, лендинг `src/lib/landing/locales/`, юридичні тексти `src/lib/legal/locales/`, політики клієнтів `src/lib/legal/client-policies/`, AI-відбір `src/lib/culling/locales/`, довідка «Як це працює» `src/lib/gallery/help-locales/`. Тест `tests/audit-storage/i18n-parity.test.ts` (у `test:audit`) падає, якщо чогось бракує, а `tests/e2e/i18n.spec.ts` ловить англійські фолбеки на сторінках.
- Терміни — за `docs/i18n/GLOSSARY.md`. Не пишіть `locale === 'uk' ? '…' : 'English'` у компонентах — рядок у словник.
- Числа, дати, гривні, множина — через `src/lib/i18n/format.ts` (`formatMessage` з `{n, plural, …}`, `formatDate`, `formatUah`, `intlLocale`).
- **Листи** — теж 9 мовами: тексти в `src/lib/emails/locales/*.ts` (тип `EmailCopy`), логіка листа форматує значення мовою листа (`emailDate`, `emailMoney`, `emailSize`). Лист фотографу — мовою його профілю (`profiles.locale`, кабінет оновлює її сам), лист клієнту «Ваші фото готові» — мовою посилання з «Поділитися» (`galleries.share_locale`). Новий лист чи рядок — в усі 9 файлів; тест `tests/audit-storage/email-i18n.test.ts`.
