import { NextResponse, type NextRequest } from 'next/server'
import { defaultLocale, locales } from '@/lib/i18n/config'
import { captureRefParam } from '@/lib/referrals'
import { updateSession } from '@/lib/supabase/middleware'

/**
 * Client-facing pages that keep every language: the client gallery (/g), its
 * demo, and the photographer's booking page and site (/b, /s). Everything
 * else — landing, blog, pricing, legal texts, login, the dashboard — is
 * Ukrainian only.
 */
const MULTILINGUAL = /^\/(g|b|s|gallery-demo)(\/|$)/

/**
 * Two jobs:
 *   1. Locale routing — every page URL is prefixed with a locale. Bare paths
 *      redirect to /uk; a non-uk prefix survives only on the client-facing
 *      pages above, elsewhere it redirects permanently to the /uk page.
 *   2. Supabase session refresh on every matched request.
 * API routes and the auth callback are excluded from locale handling
 * by the matcher below.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // NB: host canonicalization (www ↔ apex) is handled at the Vercel/DNS domain
  // level, NOT here — doing it in middleware collided with Vercel's own apex↔www
  // redirect and produced an infinite redirect loop.

  const hasLocale = locales.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`)
  )

  if (!hasLocale) {
    const url = request.nextUrl.clone()
    url.pathname = `/${defaultLocale}${pathname === '/' ? '' : pathname}`
    const redirect = NextResponse.redirect(url)
    captureRefParam(request, redirect)
    return redirect
  }

  // /en/tsiny → /uk/tsiny: the site itself is Ukrainian only. 308 keeps the
  // method and tells search engines the old English URLs have moved.
  const prefix = pathname.split('/')[1]
  const rest = pathname.slice(prefix.length + 1)
  if (prefix !== defaultLocale && !MULTILINGUAL.test(rest)) {
    const url = request.nextUrl.clone()
    url.pathname = `/${defaultLocale}${rest}`
    const redirect = NextResponse.redirect(url, 308)
    captureRefParam(request, redirect)
    return redirect
  }

  const response = NextResponse.next({ request })

  // Referral link (?ref=code) on any page → 30-day cookie, so the signup that
  // happens later (Google, magic link, after a detour) still links the inviter.
  captureRefParam(request, response)

  // Anonymous client identity for public galleries: an unguessable token in
  // an httpOnly cookie scopes favorites/retouch picks without registration.
  const isPublicGallery = locales.some((locale) => pathname.startsWith(`/${locale}/g/`))
  if (isPublicGallery && !request.cookies.get('ct')) {
    response.cookies.set('ct', crypto.randomUUID(), {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 365,
      path: '/',
    })
  }

  return updateSession(request, response)
}

export const config = {
  matcher: [
    // Everything except API routes, auth callback, the /vistela app served by
    // another project, Next internals and files.
    '/((?!api|auth|vistela|_next/static|_next/image|favicon.ico|.*\\..*).*)',
  ],
}
