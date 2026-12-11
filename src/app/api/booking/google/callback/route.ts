import { NextResponse, type NextRequest } from 'next/server'
import { viewerCanSeeSites } from '@/lib/features/sites-server'
import { defaultLocale, isLocale } from '@/lib/i18n/config'
import { exchangeCode, getUserEmail, hasBusyScopes, revokeToken } from '@/lib/booking/googleCalendar'
import { canEncryptSecrets, encryptSecret } from '@/lib/booking/secrets'
import { reportServerError } from '@/lib/sentry/server'
import { parseCalendarConfig, serializeCalendarConfig } from '@/lib/booking/calendarConfig'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

/**
 * Google OAuth callback: verifies the CSRF state, swaps the code for a refresh
 * token, and stores it on the photographer's booking_settings (owner-scoped
 * under RLS). Only the refresh token and account email are kept — no access
 * token is persisted; each push mints a fresh one.
 */
export async function GET(request: NextRequest) {
  // Shelved (src/lib/features/sites.ts): 404 unless sites are on or it is the owner.
  if (!(await viewerCanSeeSites())) return new NextResponse('Not found', { status: 404 })
  const url = request.nextUrl
  const localeCookie = request.cookies.get('g_oauth_locale')?.value ?? ''
  const locale = isLocale(localeCookie) ? localeCookie : defaultLocale
  const bookingUrl = new URL(`/${locale}/dashboard/booking`, url.origin)

  const clear = (res: NextResponse) => {
    res.cookies.delete('g_oauth_state')
    res.cookies.delete('g_oauth_locale')
    return res
  }
  const fail = () => {
    bookingUrl.searchParams.set('google', 'error')
    return clear(NextResponse.redirect(bookingUrl))
  }

  const code = url.searchParams.get('code')
  const state = url.searchParams.get('state')
  const savedState = request.cookies.get('g_oauth_state')?.value
  if (url.searchParams.get('error') || !code || !state || !savedState || state !== savedState) {
    return fail()
  }

  const supabase = createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return clear(NextResponse.redirect(new URL(`/${locale}/login`, url.origin)))

  try {
    const tokens = await exchangeCode(code)
    if (!tokens.refresh_token) return fail()
    // No encryption key (production misconfiguration): never store the token
    // in plaintext. Give the grant back to Google and say why.
    if (!canEncryptSecrets()) {
      await revokeToken(tokens.refresh_token).catch((e) =>
        reportServerError(e, { area: 'booking.google.revoke' })
      )
      reportServerError(new Error('BOOKING_SECRETS_KEY missing: Google token not stored'), {
        area: 'booking.secrets',
      })
      bookingUrl.searchParams.set('google', 'secrets_key')
      return clear(NextResponse.redirect(bookingUrl))
    }
    const email = await getUserEmail(tokens.access_token)
    // Keep the photographer's earlier calendar choice on a reconnect. If the
    // free/busy grant was unticked on the consent screen, store the legacy
    // plain form so the dashboard keeps asking to reconnect.
    const { data: previous } = await supabase
      .from('booking_settings')
      .select('google_calendar_id')
      .eq('user_id', user.id)
      .maybeSingle()
    const before = parseCalendarConfig(previous?.google_calendar_id)
    const calendarValue = hasBusyScopes(tokens.scope)
      ? serializeCalendarConfig({
          write: before.write,
          busy: before.busyScopes ? before.busy : ['primary'],
        })
      : before.write
    const { error } = await supabase.from('booking_settings').upsert(
      {
        user_id: user.id,
        google_refresh_token: encryptSecret(tokens.refresh_token, 'google_refresh_token'),
        google_email: email,
        google_calendar_id: calendarValue,
      },
      { onConflict: 'user_id' }
    )
    if (error) throw new Error(error.message)
  } catch {
    return fail()
  }

  bookingUrl.searchParams.set('google', 'connected')
  return clear(NextResponse.redirect(bookingUrl))
}
