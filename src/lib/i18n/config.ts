// The site (landing, blog, pricing, legal texts, login, dashboard) is
// Ukrainian only: the middleware redirects /xx/... to /uk/... everywhere
// except the client-facing pages — the gallery (/g), its demo, booking (/b)
// and photographer sites (/s) — where clients switch between all 9 languages.
// The dictionaries keep every string translated anyway;
// tests/audit-storage/i18n-parity.test.ts keeps them in sync — a new string
// goes into every language. Glossary: docs/i18n/GLOSSARY.md.
export const locales = ['uk', 'en', 'pl', 'de', 'es', 'fr', 'it', 'ro', 'pt'] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = 'uk'

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value)
}

/** Short display labels for the language switchers (client + site). */
export const localeLabels: Record<Locale, string> = {
  uk: 'UA',
  en: 'EN',
  pl: 'PL',
  de: 'DE',
  es: 'ES',
  fr: 'FR',
  it: 'IT',
  ro: 'RO',
  pt: 'PT',
}

/** Full endonyms — shown in the photographer's dashboard language picker. */
export const localeNames: Record<Locale, string> = {
  uk: 'Українська',
  en: 'English',
  pl: 'Polski',
  de: 'Deutsch',
  es: 'Español',
  fr: 'Français',
  it: 'Italiano',
  ro: 'Română',
  pt: 'Português',
}
