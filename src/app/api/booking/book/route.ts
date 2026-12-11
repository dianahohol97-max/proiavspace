import { NextResponse, type NextRequest } from 'next/server'
import { viewerCanSeeSites } from '@/lib/features/sites-server'
import { waitUntil } from '@vercel/functions'
import { sendEmail } from '@/lib/email'
import { formatSlot } from '@/lib/booking/types'
import { emailCopy, emailLocale, emailMoney } from '@/lib/emails'
import { insertCalendarEvent, refreshAccessToken } from '@/lib/booking/googleCalendar'
import { notifyBooking } from '@/lib/push/events'
import { checkSlotWithGoogle } from '@/lib/booking/availability'
import { parseCalendarConfig } from '@/lib/booking/calendarConfig'
import { reportServerError } from '@/lib/sentry/server'
import { readSecret } from '@/lib/booking/secrets'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

interface BookBody {
  slotId: string
  name: string
  phone: string
  email: string
}

function isBookBody(value: unknown): value is BookBody {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    typeof v.slotId === 'string' &&
    typeof v.name === 'string' &&
    typeof v.phone === 'string' &&
    typeof v.email === 'string'
  )
}

/**
 * Books a slot. All contact fields are required (validated here AND in the
 * RPC). The booking is race-safe: the security-definer RPC flips the slot
 * free -> booked atomically; a second simultaneous client gets 409.
 * The booking does not wait for payment.
 *
 * Google Calendar: right before booking, the photographer's calendars are
 * asked (fresh, no cache) whether this exact time became busy; if so → 409
 * slot_unavailable. If Google cannot answer, the booking proceeds as before.
 */
export async function POST(request: NextRequest) {
  // Shelved (src/lib/features/sites.ts): 404 unless sites are on or it is the owner.
  if (!(await viewerCanSeeSites())) return new NextResponse('Not found', { status: 404 })
  const body: unknown = await request.json().catch(() => null)
  if (!isBookBody(body) || !body.name.trim() || !body.phone.trim() || !body.email.trim()) {
    return NextResponse.json({ error: 'missing_fields' }, { status: 400 })
  }

  const admin = createSupabaseAdminClient()
  if (admin) {
    const { data: candidate } = await admin
      .from('booking_slots')
      .select('owner_id, starts_at, duration_minutes, status')
      .eq('id', body.slotId)
      .maybeSingle()
    if (candidate?.status === 'free') {
      const verdict = await checkSlotWithGoogle(admin, candidate)
      if (verdict === 'busy') {
        return NextResponse.json({ error: 'slot_unavailable' }, { status: 409 })
      }
    }
  }

  const supabase = createSupabaseServerClient()
  const { data: token, error } = await supabase.rpc('book_slot', {
    p_slot: body.slotId,
    p_name: body.name,
    p_phone: body.phone,
    p_email: body.email,
  })
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  if (!token) {
    return NextResponse.json({ error: 'slot_taken' }, { status: 409 })
  }

  // Notify the photographer immediately with the client's contacts.
  // Uses the service-role client (settings are owner-only under RLS);
  // silently skipped when email or the admin key is not configured.
  if (admin) {
    const { data: slot } = await admin
      .from('booking_slots')
      .select('owner_id, starts_at, duration_minutes, price_uah')
      .eq('id', body.slotId)
      .single()
    if (slot) {
      // «Нова заявка» on the photographer's phone (if they turned it on).
      waitUntil(
        notifyBooking({ id: body.slotId, owner_id: slot.owner_id, starts_at: slot.starts_at }, body.name).catch(() => null)
      )
      const { data: settings } = await admin
        .from('booking_settings')
        .select('notify_email, google_refresh_token, google_calendar_id')
        .eq('user_id', slot.owner_id)
        .single()
      if (settings?.notify_email) {
        // In the photographer's language (profiles.locale, 0072).
        const { data: owner } = await admin
          .from('profiles')
          .select('locale')
          .eq('user_id', slot.owner_id)
          .maybeSingle<{ locale: string | null }>()
        const locale = emailLocale(owner?.locale)
        const letter = emailCopy(locale).bookingNotify({
          slot: formatSlot(slot.starts_at),
          minutes: slot.duration_minutes,
          price: locale === 'uk' ? `${slot.price_uah} грн` : emailMoney(Number(slot.price_uah), locale),
          clientName: body.name.trim(),
          clientPhone: body.phone.trim(),
          clientEmail: body.email.trim(),
        })
        await sendEmail({ to: settings.notify_email, subject: letter.subject, text: letter.lines.join('\n'), locale })
      }

      // Google Calendar sync (best-effort): push the booking into the
      // photographer's calendar. A calendar failure must never fail the
      // booking, so everything here is wrapped and swallowed.
      const refreshToken = readSecret(settings?.google_refresh_token, 'google_refresh_token', (e) =>
        reportServerError(e, { area: 'booking.secrets' })
      )
      if (settings && refreshToken) {
        try {
          const accessToken = await refreshAccessToken(refreshToken)
          const eventId = await insertCalendarEvent(
            accessToken,
            parseCalendarConfig(settings.google_calendar_id).write,
            {
              slotId: body.slotId,
              startsAt: slot.starts_at,
              durationMinutes: slot.duration_minutes,
              summary: `Зйомка · ${body.name.trim()}`,
              description: [
                `Клієнт: ${body.name.trim()}`,
                `Телефон: ${body.phone.trim()}`,
                `Пошта: ${body.email.trim()}`,
                Number(slot.price_uah) > 0 ? `Вартість: ${slot.price_uah} грн` : null,
                'Бронювання через проЯв.',
              ]
                .filter(Boolean)
                .join('\n'),
            }
          )
          if (eventId) {
            await admin
              .from('booking_slots')
              .update({ google_event_id: eventId })
              .eq('id', body.slotId)
          }
        } catch (calendarError) {
          // calendar is optional; keep the booking, just make the failure visible
          reportServerError(calendarError, { area: 'booking.calendar.insert' })
        }
      }
    }
  }

  return NextResponse.json({ bookingToken: token })
}
