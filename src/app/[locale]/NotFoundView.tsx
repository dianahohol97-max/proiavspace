'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect } from 'react'
import { defaultLocale, isLocale, type Locale } from '@/lib/i18n/config'

export interface NotFoundCopy {
  title: string
  text: string
  home: string
  demo: string
}

export function NotFoundView({ copy }: { copy: Record<Locale, NotFoundCopy> }) {
  const params = useParams<{ locale?: string }>()
  const locale: Locale = params?.locale && isLocale(params.locale) ? params.locale : defaultLocale
  const t = copy[locale]

  useEffect(() => {
    document.title = `${t.title} — проЯв`
    document.documentElement.lang = locale
  }, [t.title, locale])

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 py-20 text-center">
      <p className="font-display text-7xl font-semibold tracking-tight text-accent" aria-hidden="true">
        404
      </p>
      <h1 className="mt-6 font-display text-3xl font-semibold tracking-tight sm:text-4xl">{t.title}</h1>
      <p className="mt-4 text-base leading-relaxed text-muted">{t.text}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href={`/${locale}`}
          className="inline-flex min-h-[46px] items-center rounded-full bg-fg px-6 font-medium text-bg transition-opacity hover:opacity-85"
        >
          {t.home}
        </Link>
        <Link
          href={`/${locale}/gallery-demo`}
          className="inline-flex min-h-[46px] items-center rounded-full border border-line px-6 font-medium transition-colors hover:border-fg"
        >
          {t.demo}
        </Link>
      </div>
    </main>
  )
}
