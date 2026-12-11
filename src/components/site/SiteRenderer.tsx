import type { CSSProperties } from 'react'
import { resolveSiteTheme, siteCssVars, type SiteMode, type ThemeId } from '@/lib/site/themes'
import type { SiteContent } from '@/lib/site/content'
import type { Locale } from '@/lib/i18n/config'
import { BookingWidget, type PublicSlot } from '@/components/BookingWidget'
import { LeadForm, type LeadFormLabels } from './LeadForm'
import { SiteLangSwitch } from './SiteLangSwitch'
import { ThemeGallery } from './ThemeGallery'
import { ThemeSilence } from './ThemeSilence'
import { AIR_FONT_VARS } from './air/fonts'
import { ThemePovitria } from './air/ThemePovitria'
import { JOURNAL_FONT_VARS } from './journal/fonts'
import { ThemeZhurnal } from './journal/ThemeZhurnal'
import { MIDNIGHT_FONT_VARS } from './midnight/fonts'
import { START_FONT_VARS } from './start/fonts'
import { ThemeStart } from './start/ThemeStart'
import { TENDER_FONT_VARS } from './nizhnist/fonts'
import { ThemeNizhnist } from './nizhnist/ThemeNizhnist'
import { FEED_FONT_VARS } from './kontent/fonts'
import { ThemeKontent } from './kontent/ThemeKontent'
import { LETTER_FONT_VARS } from './lyst/fonts'
import { ThemeLyst } from './lyst/ThemeLyst'
import { STUDIO_FONT_VARS } from './portret/fonts'
import { ThemePortret } from './portret/ThemePortret'
import { PARTY_FONT_VARS } from './sviato/fonts'
import { ThemeSviato } from './sviato/ThemeSviato'
import { SPREAD_FONT_VARS } from './rozvorot/fonts'
import { ThemeRozvorot } from './rozvorot/ThemeRozvorot'
import { INDEX_FONT_VARS } from './indeks/fonts'
import { ThemeIndeks } from './indeks/ThemeIndeks'
import { MAT_FONT_VARS } from './paspartu/fonts'
import { ThemePaspartu } from './paspartu/ThemePaspartu'
import { SHEET_FONT_VARS } from './kontakt/fonts'
import { ThemeKontakt } from './kontakt/ThemeKontakt'
import { LAB_FONT_VARS } from './temna/fonts'
import { ThemeTemna } from './temna/ThemeTemna'
import { FINDER_FONT_VARS } from './vydoshukach/fonts'
import { ThemeVydoshukach } from './vydoshukach/ThemeVydoshukach'
import { ROUTE_FONT_VARS } from './marshrut/fonts'
import { ThemeMarshrut } from './marshrut/ThemeMarshrut'
import { STREAM_FONT_VARS } from './potik/fonts'
import { ThemePotik } from './potik/ThemePotik'
import { TYSHA_FONT_VARS } from './tysha/fonts'
import {
  ThemeArchive,
  ThemeFilm,
  ThemeProduction,
  type ThemeProps,
} from './ThemeVariants'

/**
 * Booking as a first-class site section: the photographer's own open dates and
 * payment methods, rendered inline on the site (not a separate tab) and linked
 * from every theme's nav. The widget is the same one the standalone /b page
 * uses; a token bridge (see bookingSection) re-skins its app-level Tailwind
 * classes to the current site theme so it looks native in all 8 designs.
 */
export interface SiteBooking {
  handle: string
  locale: Locale
  slots: PublicSlot[]
  methods: { mono: boolean; wfp: boolean; manualLink: string | null; cardDetails: string | null }
  /** Nav wording, e.g. «Бронювання». */
  navLabel: string
  /** Section heading, e.g. «Забронювати зйомку». */
  sectionTitle: string
  widgetLabels: React.ComponentProps<typeof BookingWidget>['labels']
}

/** Small nav entry a theme renders when booking is on: a link to `#booking`. */
export interface BookingNav {
  href: string
  label: string
}

export interface PortfolioItem {
  id: string
  previewUrl: string | null
  /** Editor-only: the public RPC already filters hidden photos out. */
  visible?: boolean
  /** Collection this photo is grouped under; null/empty = untagged. */
  category?: string | null
  /** Optional short title shown as the photo's caption; null/empty = none. */
  caption?: string | null
  /** Pixel size recorded at upload (portfolio_assets.width/height); lets
   *  themes put portrait frames in portrait slots. Absent → theme fallback. */
  width?: number | null
  height?: number | null
  /** Optional responsive sources (demo assets / a future image CDN):
   *  `srcSet` in WebP/JPEG, `avifSrcSet` in AVIF, both «url 828w, …». */
  srcSet?: string
  avifSrcSet?: string
  /** Optional short vertical clip (MP4, muted) — themes that play video
   *  («Контент») show it, with previewUrl as the poster; others ignore it. */
  videoUrl?: string
  /** Optional camera line, e.g. «35 мм · f/2 · 1/250 · ISO 400» — themes that
   *  show EXIF («Видошукач») print it under the frame; others ignore it. */
  exif?: string
  /** Optional album (a shoot inside a category, e.g. «Юлія і Сергій»); themes
   *  with albums («Потік») group by it, others ignore it. */
  album?: PortfolioAlbumRef
  /** Marked by the photographer as one of the best: goes to «Усі». */
  featured?: boolean
}

export interface PortfolioAlbumRef {
  id: string
  title: string
  /** Free text, e.g. «червень 2026». */
  date?: string
  place?: string
}

/** Portfolio grouped into labeled collections, preserving first-seen order. */
export interface PortfolioGroup {
  category: string | null
  items: PortfolioItem[]
}

export function groupPortfolio(items: PortfolioItem[]): PortfolioGroup[] {
  const order: string[] = []
  const map = new Map<string, PortfolioItem[]>()
  for (const item of items) {
    const key = item.category?.trim() ? item.category.trim() : ''
    if (!map.has(key)) {
      map.set(key, [])
      order.push(key)
    }
    map.get(key)!.push(item)
  }
  // Untagged photos sort last when named categories exist.
  order.sort((a, b) => (a === '' ? 1 : 0) - (b === '' ? 1 : 0))
  return order.map((key) => ({ category: key || null, items: map.get(key)! }))
}

export interface SiteLabels {
  portfolio: string
  about: string
  pricing: string
  contacts: string
  book: string
  /** Album photo count: a {n} template, plural-aware (e.g. «{n} фото»), and the close action. */
  photos: string
  /** Page language (plural rules, dates). */
  locale?: string
  close: string
  /** «Дивитись серію» — opens an album. */
  viewSeries: string
  /* Optional wording used by themes with richer layouts («Тиша»). */
  bookDate?: string
  scrollHint?: string
  menu?: string
  process?: string
  selectedWork?: string
  series?: string
  testimonials?: string
  popular?: string
  choosePack?: string
  madeOn?: string
  allPortfolio?: string
  bookEvening?: string
  filmStrip?: string
  swipeHint?: string
  prev?: string
  next?: string
  inThisIssue?: string
  /** «Зима,Весна,Літо,Осінь» — «Журнал»'s issue line. */
  seasons?: string
  editorLetter?: string
  spread?: string
  pageShort?: string
  bookShoot?: string
  dayInLight?: string
  photographer?: string
  termsTitle?: string
  termsPrepayment?: string
  termsDelivery?: string
  termsTravel?: string
  termsBring?: string
  giftsTitle?: string
  giftCertificate?: string
  giftCertificateText?: string
  giftBook?: string
  giftBookText?: string
  giftPrints?: string
  giftPrintsText?: string
  order?: string
  before?: string
  after?: string
  howToPrepare?: string
  compareRetouch?: string
  freeDates?: string
  freeShort?: string
  projectWord?: string
  framesWord?: string
  nextStops?: string
  filterAll?: string
  perHour?: string
  backToPortfolio?: string
  openAlbum?: string
  contactLead?: string
  moreWork?: string
  datesHint?: string
  fromPrice?: string
  datesLeft?: string
  faqTitle?: string
  areasLabel?: string
  nextTitle?: string
  replyIn?: string
  orTelegram?: string
  orWord?: string
  privacyLink?: string
}

/** One selectable language in a site's switcher. */
export interface LangSwitchOption {
  locale: string
  href: string
  label: string
  current: boolean
}

/** Multilingual switcher for sites offered in more than one language. */
export interface LangSwitch {
  options: LangSwitchOption[]
}

/**
 * The shared block set of the constructor: header, hero, portfolio, about,
 * pricing, contact. Every theme renders THESE blocks — themes only change
 * the CSS custom properties (see lib/site/themes.ts). No platform branding
 * anywhere on the page — with one exception: on the FREE site plan
 * ('site_trial') «Тиша», «Опівніч», «Журнал» and «Повітря» print a small «Сайт на проЯв» credit
 * in their footer (`platformCredit`). Paid sites never show it.
 */
export function SiteRenderer({
  theme: storedTheme,
  mode: storedMode,
  content,
  displayName,
  logoUrl,
  portfolio,
  labels,
  langSwitch,
  leadForm,
  booking,
  footer,
  platformCredit = false,
  freeDates: demoFreeDates,
}: {
  theme: ThemeId
  mode: SiteMode
  content: SiteContent
  displayName: string | null
  logoUrl: string | null
  portfolio: PortfolioItem[]
  labels: SiteLabels
  /** Present only for bilingual sites. */
  langSwitch?: LangSwitch
  /** Present only when the lead form option is on; handle null in preview. */
  leadForm?: { handle: string | null; labels: LeadFormLabels }
  /** Present only when the booking section is enabled and has open dates. */
  booking?: SiteBooking
  /** Brand footer with client-facing legal links; only on published sites. */
  footer?: { brand: string; year: number; links: { href: string; label: string }[] }
  /** Free site plan only: «Тиша» shows a small «Сайт на проЯв» credit. */
  platformCredit?: boolean
  /** Theme demos only: sample free dates (real sites take them from booking). */
  freeDates?: string[]
}) {
  // Pre-v2 themes («Плівка», «Галерея», «Архів», «Продакшн») render with the
  // nearest v2 theme; galleries keep their old styles separately.
  const { theme, mode } = resolveSiteTheme(storedTheme, storedMode)
  const vars = siteCssVars(theme, mode)
  // Free dates (yyyy-mm-dd, Kyiv time) for themes that show a calendar.
  const freeDates = booking
    ? Array.from(
        new Set(booking.slots.map((slot) => new Date(slot.starts_at).toLocaleDateString('sv-SE', { timeZone: 'Europe/Kyiv' })))
      ).sort()
    : (demoFreeDates ?? [])
  const bookingNav: BookingNav | undefined = booking
    ? { href: '#booking', label: booking.navLabel }
    : undefined

  // Inline booking section, rendered after every theme's own content. The
  // custom-property overrides bridge the app's Tailwind tokens (--color-*,
  // --font-display) to the site theme, so the shared BookingWidget adopts the
  // photographer's palette instead of the dashboard's.
  const bookingSectionEl = booking ? (
    <section
      id="booking"
      style={
        {
          background: 'var(--site-bg)',
          color: 'var(--site-fg)',
          borderTop: '1px solid var(--site-line)',
          fontFamily: 'var(--site-font-body)',
          '--color-bg': 'var(--site-bg)',
          '--color-fg': 'var(--site-fg)',
          '--color-muted': 'var(--site-muted)',
          '--color-accent': 'var(--site-accent)',
          '--color-border': 'var(--site-line)',
          '--font-display': 'var(--site-font-display)',
        } as CSSProperties
      }
    >
      <div style={{ maxWidth: 760, margin: '0 auto', padding: 'clamp(48px, 8vw, 96px) 24px' }}>
        <p
          style={{
            fontFamily: 'var(--site-font-label)',
            fontSize: 11,
            letterSpacing: '.18em',
            textTransform: 'uppercase',
            color: 'var(--site-muted)',
            textAlign: 'center',
            marginBottom: 12,
          }}
        >
          {booking.navLabel}
        </p>
        <h2
          style={{
            fontFamily: 'var(--site-font-display)',
            fontSize: 'clamp(26px, 4vw, 40px)',
            textAlign: 'center',
            margin: '0 0 32px',
            textWrap: 'balance' as never,
          }}
        >
          {booking.sectionTitle}
        </h2>
        <BookingWidget
          handle={booking.handle}
          locale={booking.locale}
          slots={booking.slots}
          methods={booking.methods}
          labels={booking.widgetLabels}
        />
      </div>
    </section>
  ) : null

  const footerEl = footer ? (
    <footer
      style={{
        borderTop: '1px solid var(--site-line)',
        padding: '28px 24px',
        display: 'flex',
        flexWrap: 'wrap',
        gap: '10px 22px',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontFamily: 'var(--site-font-label)',
        fontSize: 11,
        letterSpacing: '.12em',
        textTransform: 'uppercase',
        color: 'var(--site-muted)',
      }}
    >
      <span>© {footer.year} {footer.brand}</span>
      <span style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 18px' }}>
        {footer.links.map((l) => (
          <a key={l.href} href={l.href} style={{ color: 'inherit', textDecoration: 'none' }}>
            {l.label}
          </a>
        ))}
      </span>
    </footer>
  ) : null

  // Themes with their own distinct layout dispatch here; the rest still use
  // the shared block layout below until each gets its own design.
  if (theme === 'tysha') {
    const day = mode !== 'night'
    return (
      <div style={{ ...vars, ...(day ? TYSHA_FONT_VARS : MIDNIGHT_FONT_VARS) } as CSSProperties}>
        <ThemeSilence
          content={content}
          displayName={displayName}
          logoUrl={logoUrl}
          portfolio={portfolio}
          labels={labels}
          langSwitch={langSwitch}
          leadForm={leadForm}
          bookingNav={bookingNav}
          night={mode === 'night'}
          platformCredit={platformCredit}
        />
        {bookingSectionEl}
        {footerEl}
      </div>
    )
  }
  if (theme === 'povitria') {
    return (
      <div style={{ ...vars, ...AIR_FONT_VARS } as CSSProperties}>
        <ThemePovitria
          content={content}
          displayName={displayName}
          logoUrl={logoUrl}
          portfolio={portfolio}
          labels={labels}
          langSwitch={langSwitch}
          leadForm={leadForm}
          bookingNav={bookingNav}
          platformCredit={platformCredit}
        />
        {bookingSectionEl}
        {footerEl}
      </div>
    )
  }
  if (theme === 'zhurnal') {
    return (
      <div style={{ ...vars, ...JOURNAL_FONT_VARS } as CSSProperties}>
        <ThemeZhurnal
          content={content}
          displayName={displayName}
          logoUrl={logoUrl}
          portfolio={portfolio}
          labels={labels}
          langSwitch={langSwitch}
          leadForm={leadForm}
          bookingNav={bookingNav}
          platformCredit={platformCredit}
        />
        {bookingSectionEl}
        {footerEl}
      </div>
    )
  }
  // v2 one-page «візитка» themes: same props, own layout and type.
  type CardThemeProps = Parameters<typeof ThemeStart>[0] & { freeDates?: string[]; booking?: SiteBooking }
  const cardThemes: Partial<Record<ThemeId, { Component: (p: CardThemeProps) => React.ReactElement; fonts: object }>> = {
    start: { Component: ThemeStart, fonts: START_FONT_VARS },
    nizhnist: { Component: ThemeNizhnist, fonts: TENDER_FONT_VARS },
    kontent: { Component: ThemeKontent, fonts: FEED_FONT_VARS },
    lyst: { Component: ThemeLyst, fonts: LETTER_FONT_VARS },
    portret: { Component: ThemePortret, fonts: STUDIO_FONT_VARS },
    sviato: { Component: ThemeSviato, fonts: PARTY_FONT_VARS },
    rozvorot: { Component: ThemeRozvorot, fonts: SPREAD_FONT_VARS },
    indeks: { Component: ThemeIndeks, fonts: INDEX_FONT_VARS },
    paspartu: { Component: ThemePaspartu, fonts: MAT_FONT_VARS },
    kontakt: { Component: ThemeKontakt, fonts: SHEET_FONT_VARS },
    temna: { Component: ThemeTemna, fonts: LAB_FONT_VARS },
    vydoshukach: { Component: ThemeVydoshukach, fonts: FINDER_FONT_VARS },
    marshrut: { Component: ThemeMarshrut, fonts: ROUTE_FONT_VARS },
    potik: { Component: ThemePotik, fonts: STREAM_FONT_VARS },
  }
  const cardTheme = cardThemes[theme]
  if (cardTheme) {
    const { Component, fonts } = cardTheme
    return (
      <div style={{ ...vars, ...fonts } as CSSProperties}>
        <Component
          content={content}
          displayName={displayName}
          logoUrl={logoUrl}
          portfolio={portfolio}
          labels={labels}
          langSwitch={langSwitch}
          leadForm={leadForm}
          bookingNav={bookingNav}
          platformCredit={platformCredit}
          freeDates={freeDates}
          booking={booking}
        />
        {/* «Потік» places the booking inside its own page, in its own style. */}
        {theme === 'potik' ? null : bookingSectionEl}
        {footerEl}
      </div>
    )
  }
  if (theme === 'galereia') {
    return (
      <div style={vars}>
        <ThemeGallery
          content={content}
          displayName={displayName}
          logoUrl={logoUrl}
          portfolio={portfolio}
          labels={labels}
          langSwitch={langSwitch}
          leadForm={leadForm}
          bookingNav={bookingNav}
        />
        {bookingSectionEl}
        {footerEl}
      </div>
    )
  }
  const variant: Partial<Record<ThemeId, (p: ThemeProps) => React.ReactElement>> = {
    plivka: ThemeFilm,
    arkhiv: ThemeArchive,
    prodakshn: ThemeProduction,
  }
  const Variant = variant[theme]
  if (Variant) {
    return (
      <div style={vars}>
        <Variant
          content={content}
          displayName={displayName}
          logoUrl={logoUrl}
          portfolio={portfolio}
          labels={labels}
          langSwitch={langSwitch}
          leadForm={leadForm}
          bookingNav={bookingNav}
        />
        {bookingSectionEl}
        {footerEl}
      </div>
    )
  }

  const label: React.CSSProperties = {
    fontFamily: 'var(--site-font-label)',
    fontSize: '11px',
    letterSpacing: '.18em',
    textTransform: 'uppercase',
    color: 'var(--site-muted)',
  }
  const display: React.CSSProperties = {
    fontFamily: 'var(--site-font-display)',
    fontWeight: 'var(--site-display-weight)' as unknown as number,
    textTransform: 'var(--site-display-transform)' as React.CSSProperties['textTransform'],
    letterSpacing: 'var(--site-display-tracking)',
    lineHeight: 1.1,
    margin: 0,
  }

  const brand = displayName ?? ''
  const portfolioGroups = groupPortfolio(portfolio)

  return (
    <div
      style={{
        ...vars,
        background: 'var(--site-bg)',
        color: 'var(--site-fg)',
        fontFamily: 'var(--site-font-body)',
        minHeight: '100vh',
      }}
    >
      <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px' }}>
        {/* ---- header ---- */}
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            gap: 16,
            padding: '26px 0',
            borderBottom: '1px solid var(--site-line)',
          }}
        >
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt={brand} style={{ maxHeight: 34, width: 'auto' }} />
          ) : (
            <span style={{ ...display, fontSize: 15, letterSpacing: '.24em', textTransform: 'uppercase' }}>
              {brand}
            </span>
          )}
          <nav style={{ ...label, display: 'flex', gap: 22, alignItems: 'baseline' }}>
            <a href="#portfolio" style={{ color: 'inherit', textDecoration: 'none' }}>{labels.portfolio}</a>
            <a href="#about" style={{ color: 'inherit', textDecoration: 'none' }}>{labels.about}</a>
            {content.pricing.items.length > 0 && (
              <a href="#pricing" style={{ color: 'inherit', textDecoration: 'none' }}>{labels.pricing}</a>
            )}
            <a href="#contact" style={{ color: 'inherit', textDecoration: 'none' }}>{labels.contacts}</a>
            {bookingNav && (
              <a href={bookingNav.href} style={{ color: 'inherit', textDecoration: 'none' }}>{bookingNav.label}</a>
            )}
            {langSwitch && <SiteLangSwitch langSwitch={langSwitch} />}
          </nav>
        </header>

        {/* ---- hero ---- */}
        <section style={{ padding: 'clamp(56px, 10vw, 120px) 0 clamp(40px, 7vw, 80px)', textAlign: 'center' }}>
          <h1 style={{ ...display, fontSize: 'clamp(34px, 6.5vw, 72px)', textWrap: 'balance' as never }}>
            {content.hero.title || brand}
          </h1>
          {content.hero.subtitle && (
            <p style={{ ...label, marginTop: 22 }}>{content.hero.subtitle}</p>
          )}
        </section>

        {/* ---- portfolio (grouped into labeled collections) ---- */}
        {portfolio.length > 0 && (
          <section id="portfolio" style={{ paddingBottom: 'clamp(48px, 8vw, 96px)' }}>
            <p style={{ ...label, marginBottom: 20 }}>{labels.portfolio}</p>
            {portfolioGroups.map((group) => {
              const showHeading = portfolioGroups.some((g) => g.category !== null)
              return (
                <div key={group.category ?? '_'} style={{ marginBottom: 36 }}>
                  {showHeading && (
                    <h2
                      style={{
                        ...display,
                        fontSize: 'clamp(18px, 2.6vw, 24px)',
                        marginBottom: 16,
                      }}
                    >
                      {group.category ?? labels.portfolio}
                    </h2>
                  )}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                      gap: 22,
                    }}
                  >
                    {group.items.map((item) => (
                      <span
                        key={item.id}
                        style={{
                          display: 'block',
                          aspectRatio: '4 / 5',
                          borderRadius: 'var(--site-radius)',
                          background: item.previewUrl
                            ? `center / cover no-repeat url("${item.previewUrl}")`
                            : 'var(--site-line)',
                        }}
                      />
                    ))}
                  </div>
                </div>
              )
            })}
          </section>
        )}

        {/* ---- about ---- */}
        {content.about.text && (
          <section
            id="about"
            style={{
              borderTop: '1px solid var(--site-line)',
              padding: 'clamp(40px, 7vw, 80px) 0',
              display: 'grid',
              gridTemplateColumns: 'minmax(120px, 1fr) minmax(0, 2fr)',
              gap: 32,
            }}
          >
            <p style={label}>{labels.about}</p>
            <p
              style={{
                fontFamily: 'var(--site-font-display)',
                fontSize: 'clamp(17px, 2.2vw, 21px)',
                lineHeight: 1.7,
                margin: 0,
                maxWidth: '56ch',
                whiteSpace: 'pre-line',
              }}
            >
              {content.about.text}
            </p>
          </section>
        )}

        {/* ---- pricing ---- */}
        {content.pricing.items.length > 0 && (
          <section
            id="pricing"
            style={{ borderTop: '1px solid var(--site-line)', padding: 'clamp(40px, 7vw, 80px) 0' }}
          >
            <p style={{ ...label, marginBottom: 24 }}>{labels.pricing}</p>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 24,
              }}
            >
              {content.pricing.items.map((item) => (
                <div
                  key={item.name}
                  style={{ borderLeft: '1px solid var(--site-line)', paddingLeft: 18 }}
                >
                  <h3 style={{ ...display, fontSize: 19, marginBottom: 6 }}>{item.name}</h3>
                  {item.price && <p style={{ margin: '0 0 10px', fontSize: 15 }}>{item.price}</p>}
                  {item.includes.length > 0 && (
                    <ul
                      style={{
                        margin: 0,
                        padding: 0,
                        listStyle: 'none',
                        fontSize: 13.5,
                        color: 'var(--site-muted)',
                        lineHeight: 1.8,
                      }}
                    >
                      {item.includes.map((line) => (
                        <li key={line}>— {line}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ---- contact ---- */}
        <section
          id="contact"
          style={{
            borderTop: '1px solid var(--site-line)',
            padding: 'clamp(40px, 7vw, 80px) 0 clamp(56px, 9vw, 100px)',
            textAlign: 'center',
          }}
        >
          <p style={{ ...label, marginBottom: 18 }}>{labels.contacts}</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
            {content.contact.email && (
              <a
                href={`mailto:${content.contact.email}`}
                style={{ fontFamily: 'var(--site-font-display)', fontSize: 'clamp(19px, 3vw, 26px)', color: 'inherit', textDecoration: 'none' }}
              >
                {content.contact.email}
              </a>
            )}
            {content.contact.phone && (
              <a href={`tel:${content.contact.phone}`} style={{ color: 'inherit', textDecoration: 'none', fontSize: 15 }}>
                {content.contact.phone}
              </a>
            )}
            {content.contact.instagram && (
              <a
                href={`https://instagram.com/${content.contact.instagram.replace(/^@/, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ ...label, color: 'var(--site-fg)', textDecoration: 'underline', textUnderlineOffset: 3 }}
              >
                @{content.contact.instagram.replace(/^@/, '')}
              </a>
            )}
            {content.contact.bookingUrl && (
              <a
                href={content.contact.bookingUrl}
                style={{
                  marginTop: 18,
                  display: 'inline-block',
                  border: '1px solid var(--site-fg)',
                  padding: '13px 32px',
                  fontFamily: 'var(--site-font-label)',
                  fontSize: 11,
                  letterSpacing: '.2em',
                  textTransform: 'uppercase',
                  color: 'inherit',
                  textDecoration: 'none',
                  borderRadius: 'var(--site-radius)',
                }}
              >
                {labels.book}
              </a>
            )}
          </div>
          {leadForm && <LeadForm handle={leadForm.handle} labels={leadForm.labels} />}
        </section>
      </div>
      {bookingSectionEl}
      {footerEl}
    </div>
  )
}
