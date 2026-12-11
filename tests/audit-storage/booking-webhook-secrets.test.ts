/**
 * Вебхуки оплати броні: токен/секрет, що є в базі, але не розшифровується
 * (інший або змінений BOOKING_SECRETS_KEY), — це 503, щоб банк повторив
 * сповіщення. Інакше оплачений слот лишався «booked», і погодинний крон
 * звільняв його як неоплачений.
 */
import assert from 'node:assert/strict'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { before, describe, mock, test } from 'node:test'

const root = path.resolve(__dirname, '..', '..')
const modUrl = (rel: string) => pathToFileURL(path.join(root, rel)).href
const BROKEN = 'enc:v1:AAAAAAAAAAAAAAAA:AAAAAAAAAAAAAAAAAAAAAA:AAAA'

type Row = Record<string, unknown>
const tables: Record<string, Row[]> = { booking_slots: [], booking_settings: [] }
const updates: Row[] = []

function query(table: string) {
  const filters: [string, unknown][] = []
  let patch: Row | null = null
  const api = {
    select: () => api,
    eq: (c: string, v: unknown) => (filters.push([c, v]), api),
    update: (p: Row) => ((patch = p), api),
    single: async () => {
      const row = tables[table].find((r) => filters.every(([c, v]) => r[c] === v))
      return { data: row ?? null, error: null }
    },
    then: (ok: (v: unknown) => unknown) => {
      if (patch) updates.push(patch)
      return Promise.resolve({ data: null, error: null }).then(ok)
    },
  }
  return api
}

let monoPOST: (req: Request) => Promise<Response>
let wfpPOST: (req: Request) => Promise<Response>

before(async () => {
  mock.module(modUrl('src/lib/supabase/admin.ts'), {
    namedExports: { createSupabaseAdminClient: () => ({ from: (t: string) => query(t) }) },
  })
  mock.module(modUrl('src/lib/sentry/server.ts'), {
    namedExports: { reportServerError: () => undefined },
  })
  monoPOST = (await import('@/app/api/booking/webhook/mono/route')).POST as unknown as typeof monoPOST
  wfpPOST = (await import('@/app/api/booking/webhook/wfp/route')).POST as unknown as typeof wfpPOST
})

describe('вебхуки броні: нерозшифровний секрет → 503 (банк повторить)', () => {
  test('monobank', async () => {
    tables.booking_slots = [{ id: 's1', owner_id: 'u1', status: 'booked', invoice_id: 'inv-1', payment_method: 'mono' }]
    tables.booking_settings = [{ user_id: 'u1', mono_token: BROKEN }]
    const res = await monoPOST(
      new Request('http://x/api/booking/webhook/mono', { method: 'POST', body: JSON.stringify({ invoiceId: 'inv-1' }) })
    )
    assert.equal(res.status, 503)
    assert.equal(updates.length, 0, 'слот не змінено')
  })

  test('monobank: секрету немає взагалі → 200, як і раніше (оплата не налаштована)', async () => {
    tables.booking_settings = [{ user_id: 'u1', mono_token: null }]
    const res = await monoPOST(
      new Request('http://x/api/booking/webhook/mono', { method: 'POST', body: JSON.stringify({ invoiceId: 'inv-1' }) })
    )
    assert.equal(res.status, 200)
  })

  test('WayForPay', async () => {
    tables.booking_slots = [{ id: 's2', owner_id: 'u2', status: 'booked', payment_method: 'wfp' }]
    tables.booking_settings = [{ user_id: 'u2', wfp_merchant: 'm', wfp_secret: BROKEN }]
    const res = await wfpPOST(
      new Request('http://x/api/booking/webhook/wfp', { method: 'POST', body: JSON.stringify({ orderReference: 's2' }) })
    )
    assert.equal(res.status, 503)
  })
})
