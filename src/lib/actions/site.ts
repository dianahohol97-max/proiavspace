'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { isSiteTrialExpired } from '@/lib/plans'
import { GIFT_KINDS } from '@/lib/site/content'
import type {
  PricingItem,
  ProcessStep,
  SiteContent,
  SiteTextBlocks,
  Testimonial,
} from '@/lib/site/content'
import { THEME_CATALOG } from '@/lib/site/themes'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { locales, type Locale } from '@/lib/i18n/config'
import { safeHrefOrEmpty } from '@/lib/safe-href'

/** Every language a site can be offered in besides the Ukrainian base. */
const EXTRA_LOCALES = locales.filter((l): l is Locale => l !== 'uk')

async function requireUser() {
  const supabase = createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/uk/login')
  return { supabase, user }
}

function str(formData: FormData, name: string): string {
  return String(formData.get(name) ?? '').trim()
}

/** Parses a JSON array of objects from a form field; anything else → []. */
function jsonArray(raw: string): Record<string, unknown>[] {
  try {
    const parsed = JSON.parse(raw || '[]')
    return Array.isArray(parsed)
      ? parsed.filter((p): p is Record<string, unknown> => !!p && typeof p === 'object')
      : []
  } catch {
    return []
  }
}

export async function saveSite(locale: Locale, formData: FormData): Promise<void> {
  const { supabase, user } = await requireUser()

  const handle = str(formData, 'handle').toLowerCase() || null
  if (handle && !/^[a-z0-9][a-z0-9-]{2,31}$/.test(handle)) {
    throw new Error('Handle must be 3-32 chars: latin letters, digits, dashes')
  }

  // Optional custom domain. Normalise: strip scheme/path/leading www, lowercase.
  // Changing it (re)sets status to pending so the domain gets re-verified.
  let customDomain = str(formData, 'custom_domain')
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/^www\./, '')
    .trim()
  if (customDomain && !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(customDomain)) {
    throw new Error('Enter a valid domain, e.g. studio.com')
  }
  const customDomainValue = customDomain || null

  // The editor exposes the 8-entry catalog; «Опівніч» maps to tysha+night.
  const catalogEntry =
    THEME_CATALOG.find((entry) => entry.value === str(formData, 'theme')) ?? THEME_CATALOG[0]

  // Pricing packages arrive as a JSON array (unbounded count); tolerate bad input.
  let items: PricingItem[] = []
  try {
    const parsed = JSON.parse(str(formData, 'pricing_json') || '[]')
    if (Array.isArray(parsed)) {
      items = parsed
        .filter((p): p is Record<string, unknown> => !!p && typeof p === 'object')
        .map((p) => ({
          name: String(p.name ?? '').trim(),
          price: String(p.price ?? '').trim(),
          includes: Array.isArray(p.includes)
            ? p.includes.map((l) => String(l).trim()).filter(Boolean)
            : String(p.includes ?? '')
                .split('\n')
                .map((l) => l.trim())
                .filter(Boolean),
          ...(p.featured === true ? { featured: true } : {}),
        }))
        .filter((item) => item.name)
    }
  } catch {
    items = []
  }

  // «Як ми працюємо» steps and «Відгуки» arrive as JSON arrays too (jsonb
  // content — no schema change); both are optional and tolerate bad input.
  const process: ProcessStep[] = jsonArray(str(formData, 'process_json'))
    .map((p) => ({ title: String(p.title ?? '').trim(), text: String(p.text ?? '').trim() }))
    .filter((p) => p.title || p.text)
    .slice(0, 8)
  const testimonials: Testimonial[] = jsonArray(str(formData, 'testimonials_json'))
    .map((p) => ({
      names: String(p.names ?? '').trim(),
      text: String(p.text ?? '').trim(),
      photoId: String(p.photoId ?? '').trim(),
    }))
    .filter((p) => p.text)
    .slice(0, 6)

  // Enabled languages + their per-language text blocks. Translation fields are
  // kept even for a language that is momentarily unchecked, so toggling a
  // language off never silently discards text the photographer already typed.
  const languages = EXTRA_LOCALES.filter((l) => formData.get(`lang_${l}`) === 'on')
  const translations: Record<string, SiteTextBlocks> = {}
  for (const l of EXTRA_LOCALES) {
    const block: SiteTextBlocks = {
      hero: {
        title: str(formData, `t_${l}_hero_title`),
        subtitle: str(formData, `t_${l}_hero_subtitle`),
      },
      about: { text: str(formData, `t_${l}_about_text`) },
    }
    if (block.hero.title || block.hero.subtitle || block.about.text) translations[l] = block
  }

  // Album covers arrive as a JSON map {category: assetId}; tolerate bad input.
  let albumCovers: Record<string, string> = {}
  try {
    const parsed = JSON.parse(str(formData, 'album_covers') || '{}')
    if (parsed && typeof parsed === 'object') {
      for (const [cat, id] of Object.entries(parsed)) {
        if (typeof id === 'string' && id) albumCovers[cat] = id
      }
    }
  } catch {
    albumCovers = {}
  }

  // «Подарунки та друк»: the three kinds, each with its own switch.
  const giftRows = jsonArray(str(formData, 'gifts_json'))
  const gifts = GIFT_KINDS.map((kind) => {
    const g = giftRows.find((row) => row.kind === kind) ?? {}
    return {
      kind,
      enabled: g.enabled === true,
      title: String(g.title ?? '').trim().slice(0, 80),
      text: String(g.text ?? '').trim().slice(0, 240),
      price: String(g.price ?? '').trim().slice(0, 40),
      imageId: String(g.imageId ?? '').trim(),
    }
  })

  const content: SiteContent = {
    hero: {
      title: str(formData, 'hero_title'),
      subtitle: str(formData, 'hero_subtitle'),
      imageId: str(formData, 'hero_image_id'),
      role: str(formData, 'hero_role').slice(0, 60),
      city: str(formData, 'hero_city').slice(0, 80),
      // «Весілля, Хрестини, Love story» → ['Весілля', 'Хрестини', 'Love story']
      directions: str(formData, 'hero_directions')
        .split(/[,;·\n]+/)
        .map((d) => d.trim())
        .filter(Boolean)
        .slice(0, 8),
    },
    about: { text: str(formData, 'about_text'), imageId: str(formData, 'about_image_id') },
    pricing: { items },
    moment: { text: str(formData, 'moment_text').slice(0, 160), imageId: str(formData, 'moment_image_id') },
    process: { steps: process },
    testimonials: { items: testimonials },
    terms: {
      prepayment: str(formData, 'terms_prepayment').slice(0, 160),
      delivery: str(formData, 'terms_delivery').slice(0, 160),
      travel: str(formData, 'terms_travel').slice(0, 160),
      bring: str(formData, 'terms_bring').slice(0, 160),
    },
    gifts: { enabled: formData.get('opt_gifts') === 'on', items: gifts },
    contact: {
      email: str(formData, 'contact_email'),
      phone: str(formData, 'contact_phone'),
      instagram: str(formData, 'contact_instagram'),
      telegram: str(formData, 'contact_telegram').replace(/^https?:\/\/t\.me\//, '').replace(/^@/, ''),
      bookingUrl: safeHrefOrEmpty(str(formData, 'contact_booking_url')),
    },
    albumCovers,
    translations,
    settings: {
      languages,
      leadForm: formData.get('opt_lead_form') === 'on',
      booking: formData.get('opt_booking') === 'on',
    },
  }

  // Publishing is gated by the 30-day site trial: once it lapses (still on
  // site_trial), the site can only stay a draft until the photographer upgrades.
  // Saving content is always allowed — only the publish flag is forced off.
  let isPublished = formData.get('is_published') === 'on'
  if (isPublished) {
    const { data: prof } = await supabase
      .from('profiles')
      .select('site_plan, created_at')
      .eq('user_id', user.id)
      .single<{ site_plan: string; created_at: string }>()
    if (prof && isSiteTrialExpired(prof.site_plan, prof.created_at)) {
      isPublished = false
    }
  }

  // Preserve an 'active' status only while the domain is unchanged; any edit
  // (or a newly entered domain) drops back to 'pending' for re-verification.
  const { data: existingSite } = await supabase
    .from('sites')
    .select('custom_domain, custom_domain_status')
    .eq('user_id', user.id)
    .maybeSingle<{ custom_domain: string | null; custom_domain_status: string }>()
  const domainStatus =
    customDomainValue && existingSite?.custom_domain === customDomainValue
      ? existingSite.custom_domain_status
      : 'pending'

  const { error } = await supabase.from('sites').upsert(
    {
      user_id: user.id,
      handle,
      theme: catalogEntry.theme,
      mode: catalogEntry.mode,
      is_published: isPublished,
      content,
      custom_domain: customDomainValue,
      custom_domain_status: domainStatus,
    },
    { onConflict: 'user_id' }
  )
  if (error) throw new Error(`Failed to save site: ${error.message}`)

  revalidatePath(`/${locale}/dashboard/site`)
  if (handle) revalidatePath(`/${locale}/s/${handle}`)
}

/** Removes one lead from the dashboard list; RLS limits it to the owner. */
export async function deleteSiteLead(locale: Locale, leadId: string): Promise<void> {
  const { supabase } = await requireUser()
  const { error } = await supabase.from('site_leads').delete().eq('id', leadId)
  if (error) throw new Error(`Failed to delete lead: ${error.message}`)
  revalidatePath(`/${locale}/dashboard/site`)
}
