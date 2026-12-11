import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getDictionary } from '@/lib/i18n'
import { isLocale, localeLabels, type Locale } from '@/lib/i18n/config'
import { sitesEnabled } from '@/lib/features/sites'
import { jsonLdScript } from '@/lib/jsonld'
import { localizedSiteContent, parseSiteContent } from '@/lib/site/content'
import { mobilePreviewSrcSet } from '@/lib/images/srcset'
import { leadFormLabelsFromDict, siteLabelsFromDict } from '@/lib/site/labels'
import { loadSiteOwnerExtras } from '@/lib/site/owner'
import { isThemeId } from '@/lib/site/themes'
import { getStorage } from '@/lib/storage'
import { isBrandKey } from '@/lib/storage/keys'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { SiteRenderer, type PortfolioItem, type SiteBooking } from '@/components/site/SiteRenderer'
import type { PublicSlot } from '@/components/BookingWidget'
import { hideBusySlots } from '@/lib/booking/availability'
import { resolveBookHref } from '@/lib/booking/siteCta'

export const dynamic = 'force-dynamic'

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'

interface SiteRow {
  theme: string
  mode: string
  content: unknown
  display_name: string | null
  logo_key: string | null
}

interface PortfolioRow {
  id: string
  preview_key: string | null
  /** Pixel size stored at upload — get_site_portfolio returns it since 0015. */
  width: number | null
  height: number | null
  category: string | null
  caption: string | null
}

/** Shape of get_booking_profile — payment flags gate which methods show. */
interface BookingProfileRow {
  display_name: string | null
  logo_key: string | null
  has_mono: boolean
  has_wfp: boolean
  manual_link: string | null
  card_details: string | null
}

/**
 * Photographer sites ARE meant to rank (unlike client galleries): the title
 * and description come from the photographer's own content, and — true to
 * the zero-branding principle — the platform's title template is escaped
 * with an absolute title, so «проЯв» never appears in their tab or snippet.
 */
export async function generateMetadata({
  params,
}: {
  params: { locale: string; handle: string }
}): Promise<Metadata> {
  // Shelved (src/lib/features/sites.ts): never indexed while sites are off.
  if (!sitesEnabled()) return { robots: { index: false, follow: false } }
  const supabase = createSupabaseServerClient()
  const { data } = await supabase.rpc('get_site', { p_handle: params.handle })
  const site = (data as SiteRow[] | null)?.[0]
  if (!site) return { robots: { index: false, follow: false } }

  const raw = parseSiteContent(site.content)
  const content = localizedSiteContent(raw, params.locale)
  const title = content.hero.title || site.display_name || params.handle
  const description =
    (content.about.text || content.hero.subtitle || title).replace(/\s+/g, ' ').slice(0, 160)

  // hreflang: every language this site is offered in points at the same page in
  // its locale, so Google clusters the translations instead of reading them as
  // duplicate content. Ukrainian is the base and the x-default.
  const siteLocales = ['uk', ...raw.settings.languages].filter(isLocale)
  const languages: Record<string, string> = { 'x-default': `/uk/s/${params.handle}` }
  for (const l of siteLocales) languages[l] = `/${l}/s/${params.handle}`

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/${params.locale}/s/${params.handle}`, languages },
    openGraph: {
      type: 'website',
      title,
      description,
      url: `/${params.locale}/s/${params.handle}`,
      locale: ogLocale(params.locale),
    },
    twitter: { card: 'summary_large_image', title, description },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, 'max-image-preview': 'large' },
    },
  }
}

/** BCP-47-ish locale for Open Graph (`og:locale` wants language_TERRITORY). */
function ogLocale(locale: string): string {
  const map: Record<string, string> = {
    uk: 'uk_UA',
    en: 'en_US',
    pl: 'pl_PL',
    de: 'de_DE',
    es: 'es_ES',
    fr: 'fr_FR',
    it: 'it_IT',
    ro: 'ro_RO',
    pt: 'pt_PT',
  }
  return map[locale] ?? 'uk_UA'
}

/**
 * Published photographer site. Everything on this page belongs to the
 * photographer's brand — the platform is invisible. Data comes through
 * security-definer RPCs; media through short-lived presigned R2 URLs.
 */
export default async function PublicSitePage({
  params,
}: {
  params: { locale: string; handle: string }
}) {
  if (!isLocale(params.locale)) notFound()
  const locale = params.locale
  const dict = await getDictionary(locale)

  const supabase = createSupabaseServerClient()
  const [{ data: siteData }, { data: portfolioData }] = await Promise.all([
    supabase.rpc('get_site', { p_handle: params.handle }),
    supabase.rpc('get_site_portfolio', { p_handle: params.handle }),
  ])

  const site = (siteData as SiteRow[] | null)?.[0]
  if (!site || !isThemeId(site.theme)) notFound()

  const storage = getStorage()
  const logoUrl = isBrandKey(site.logo_key)
    ? await storage.getSignedReadUrl(site.logo_key, { expiresInSeconds: 60 * 60 })
    : null

  // The owner's site plan (for the free-plan credit) and the light `mobile`
  // renditions are read with the service role — see loadSiteOwnerExtras.
  const portfolioRows = (portfolioData as PortfolioRow[] | null) ?? []
  const owner = await loadSiteOwnerExtras(
    params.handle,
    portfolioRows.map((row) => row.id)
  )
  const portfolio: PortfolioItem[] = await Promise.all(
    portfolioRows.map(async (row) => {
      const previewUrl = row.preview_key
        ? await storage.getSignedReadUrl(row.preview_key, { expiresInSeconds: 60 * 60 })
        : null
      const mobileKey = owner.mobileKeys[row.id]
      const mobileUrl = mobileKey
        ? await storage.getSignedReadUrl(mobileKey, { expiresInSeconds: 60 * 60 })
        : null
      return {
        id: row.id,
        previewUrl,
        category: row.category,
        caption: row.caption,
        width: row.width,
        height: row.height,
        // «mobile 1080w, preview 2048w»; photos uploaded before the mobile
        // rendition existed keep just the preview.
        srcSet: previewUrl
          ? mobilePreviewSrcSet({ mobileUrl, previewUrl, width: row.width, height: row.height })
          : undefined,
      }
    })
  )

  // Structured data for the PHOTOGRAPHER (their business, not ours). A richer
  // ProfessionalService node earns better rich-result eligibility: stable @id,
  // canonical url, offer catalogue from real prices, service area and language.
  const rawContent = parseSiteContent(site.content)
  const content = localizedSiteContent(rawContent, locale)

  // Booking as an integrated site section: when enabled, pull the
  // photographer's open dates + payment methods so the booking widget renders
  // inline on the site (same page, reachable from the same nav) instead of
  // sending the visitor off to a separate /b page.
  let booking: SiteBooking | undefined
  if (rawContent.settings.booking) {
    const [{ data: profileData }, { data: slotsData }] = await Promise.all([
      supabase.rpc('get_booking_profile', { p_handle: params.handle }),
      supabase.rpc('get_free_slots', { p_handle: params.handle }),
    ])
    const profile = (profileData as BookingProfileRow[] | null)?.[0] ?? null
    const slots = profile
      ? await hideBusySlots(params.handle, (slotsData as PublicSlot[] | null) ?? [])
      : []
    // The inline section (and its nav link) appears only when there is
    // something to book; otherwise the CTA leads to the inquiry form.
    if (profile && slots.length > 0) {
      booking = {
        handle: params.handle,
        locale,
        slots,
        methods: {
          mono: profile.has_mono,
          wfp: profile.has_wfp,
          manualLink: profile.manual_link,
          cardDetails: profile.card_details,
        },
        navLabel: dict.publicSite.bookingNav,
        sectionTitle: dict.publicSite.bookingTitle,
        widgetLabels: {
          noSlots: dict.publicBooking.noSlots,
          minutes: dict.publicBooking.minutes,
          free: dict.publicBooking.free,
          nameLabel: dict.publicBooking.nameLabel,
          phoneLabel: dict.publicBooking.phoneLabel,
          emailLabel: dict.publicBooking.emailLabel,
          bookButton: dict.publicBooking.bookButton,
          booking: dict.publicBooking.booking,
          slotTaken: dict.publicBooking.slotTaken,
          slotUnavailable: dict.publicBooking.slotUnavailable,
          bookedTitle: dict.publicBooking.bookedTitle,
          bookedText: dict.publicBooking.bookedText,
          payMono: dict.publicBooking.payMono,
          payWfp: dict.publicBooking.payWfp,
          payManual: dict.publicBooking.payManual,
          payCard: dict.publicBooking.payCard,
          payRedirect: dict.publicBooking.payRedirect,
          payError: dict.publicBooking.payError,
        },
      }
    }
  }
  // «Забронювати дату» in every theme: open dates → the inline #booking
  // section; otherwise the inquiry form (see resolveBookHref).
  content.contact.bookingUrl = resolveBookHref({
    bookingActive: !!booking,
    customUrl: content.contact.bookingUrl,
    leadForm: !!rawContent.settings.leadForm,
  })
  const siteUrl = `${BASE_URL}/${locale}/s/${params.handle}`
  const prices = rawContent.pricing.items
    .map((i) => Number(i.price.replace(/[^\d]/g, '')))
    .filter((n) => Number.isFinite(n) && n > 0)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    '@id': `${siteUrl}#business`,
    name: site.display_name ?? content.hero.title,
    url: siteUrl,
    description: content.about.text || content.hero.subtitle || undefined,
    email: content.contact.email || undefined,
    telephone: content.contact.phone || undefined,
    priceRange: prices.length ? `${Math.min(...prices)}–${Math.max(...prices)} UAH` : undefined,
    inLanguage: ['uk', ...rawContent.settings.languages].filter(isLocale),
    // «Де знімаю» → the places the business serves (local search).
    areaServed: content.hero.areas
      ? content.hero.areas.split(/[,·;]/).map((x) => x.trim()).filter(Boolean).slice(0, 12)
      : content.hero.city || undefined,
    makesOffer: rawContent.pricing.items.length
      ? rawContent.pricing.items.map((i) => ({
          '@type': 'Offer',
          name: i.name,
          ...(Number(i.price.replace(/[^\d]/g, '')) > 0
            ? {
                price: Number(i.price.replace(/[^\d]/g, '')),
                priceCurrency: 'UAH',
              }
            : {}),
        }))
      : undefined,
    sameAs: content.contact.instagram
      ? [`https://instagram.com/${content.contact.instagram.replace(/^@/, '')}`]
      : undefined,
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }}
      />
      <SiteRenderer
        theme={site.theme}
        mode={site.mode === 'night' ? 'night' : 'light'}
        content={content}
        displayName={site.display_name}
        logoUrl={logoUrl}
        portfolio={portfolio}
        booking={booking}
        platformCredit={owner.sitePlan === 'site_trial'}
        footer={{
          brand: site.display_name ?? (content.hero.title || params.handle),
          year: new Date().getFullYear(),
          links: [
            {
              href: `/${locale}/s/${params.handle}/legal/privacy`,
              label: dict.pages.sitePrivacy,
            },
            {
              href: `/${locale}/s/${params.handle}/legal/refund`,
              label: dict.pages.siteRefund,
            },
          ],
        }}
        labels={siteLabelsFromDict(dict, locale)}
        langSwitch={
          rawContent.settings.languages.length > 0
            ? {
                options: ['uk', ...rawContent.settings.languages]
                  .filter((l): l is Locale => isLocale(l))
                  .map((l) => ({
                    locale: l,
                    href: `/${l}/s/${params.handle}`,
                    label: localeLabels[l],
                    current: l === locale,
                  })),
              }
            : undefined
        }
        leadForm={
          rawContent.settings.leadForm
            ? {
                handle: params.handle,
                labels: leadFormLabelsFromDict(dict),
              }
            : undefined
        }
      />
    </>
  )
}
