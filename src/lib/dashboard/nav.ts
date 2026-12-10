import type { Dictionary } from '@/lib/i18n'
import { sitesEnabled } from '@/lib/features/sites'
import { folderLabels } from '@/lib/folder-cull/i18n'

export interface DashboardNavItem {
  href: string
  label: string
  /** Match children too (e.g. /dashboard matches /dashboard/galleries/...). */
  prefix?: boolean
}

/**
 * Founder-only sections. Each of these pages also re-checks the allowlist on
 * the server (isAdminEmail → notFound), so hiding them here is about a clean
 * menu for photographers, not access control.
 */
export const ADMIN_ONLY_SECTIONS = ['stats', 'blog', 'hub', 'content', 'stories', 'threads'] as const

/**
 * The dashboard menu: photographer sections for everyone, admin ones only for
 * the owner. «Сайт» and «Бронювання» only while sites are switched on
 * (NEXT_PUBLIC_SITES_ENABLED=1) or for the owner — src/lib/features/sites.ts.
 */
/** «Відбір із папки» is visible only with NEXT_PUBLIC_FOLDER_CULLING=1. */
export function folderCullingEnabled(): boolean {
  return process.env.NEXT_PUBLIC_FOLDER_CULLING === '1'
}

export function dashboardNavItems(
  locale: string,
  dict: Dictionary,
  isAdmin: boolean,
  showSites: boolean = isAdmin || sitesEnabled()
): DashboardNavItem[] {
  const base = `/${locale}/dashboard`
  const items: DashboardNavItem[] = [
    { href: base, label: dict.billing.galleryPlansTitle, prefix: true },
    ...(showSites
      ? [
          { href: `${base}/site`, label: dict.site.navLink },
          { href: `${base}/booking`, label: dict.booking.navLink },
        ]
      : []),
    // «Відбір із папки» (RAW culling, release 7) waits for its own release:
    // hidden unless NEXT_PUBLIC_FOLDER_CULLING=1 (the page checks it too).
    ...(folderCullingEnabled() ? [{ href: `${base}/cull`, label: folderLabels(locale).title }] : []),
    { href: `${base}/offline`, label: dict.app.offlineTitle },
    { href: `${base}/albums`, label: dict.dashboard.albumsLink },
    { href: `${base}/billing`, label: dict.dashboard.billingLink },
    { href: `${base}/referrals`, label: dict.referrals.navLink },
    { href: `${base}/settings`, label: dict.dashboard.settingsLink },
  ]
  if (!isAdmin) return items
  const adminLabels: Record<(typeof ADMIN_ONLY_SECTIONS)[number], string> = {
    stats: dict.dashboard.statsLink,
    blog: 'Блог',
    hub: 'Хаб',
    content: 'Контент',
    stories: 'Сторіс',
    threads: 'Threads',
  }
  for (const section of ADMIN_ONLY_SECTIONS) {
    items.push({ href: `${base}/${section}`, label: adminLabels[section] })
  }
  return items
}
