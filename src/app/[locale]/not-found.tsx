import type { Metadata } from 'next'
import { getDictionary } from '@/lib/i18n'
import { locales, type Locale } from '@/lib/i18n/config'
import { NotFoundView, type NotFoundCopy } from './NotFoundView'

export const metadata: Metadata = {
  robots: { index: false, follow: true },
}

/**
 * Localized «page not found». A not-found boundary gets no route params and
 * is prerendered (headers() would bail it out to an empty error shell), so
 * the four strings of every language go to a tiny client view that picks the
 * one of the current address.
 */
export default async function NotFound() {
  const copy = Object.fromEntries(
    await Promise.all(
      locales.map(async (locale) => {
        const t = (await getDictionary(locale)).pages
        return [locale, { title: t.notFoundTitle, text: t.notFoundText, home: t.notFoundHome, demo: t.notFoundDemo }]
      })
    )
  ) as Record<Locale, NotFoundCopy>
  return <NotFoundView copy={copy} />
}
