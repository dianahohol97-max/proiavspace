/**
 * release/11 — виправлення після рев'ю релізів 4–8: обрізаний файл після
 * докачування, резерв місця при помилці, тарифний годинник у кабінеті оплати.
 */
import './helpers/fake-backend'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, test } from 'node:test'
import type { SupabaseClient } from '@supabase/supabase-js'
import { registerAsset } from '@/lib/uploads'
import { galleryPrefix } from '@/lib/storage'
import { effectiveGalleryPlan } from '@/lib/plans'
import { GB, MB, bucket, db, deletedKeys, putObject, resetBackend, seedAccount, userClient } from './helpers/fake-backend'

const ROOT = join(__dirname, '..', '..')
const client = () => userClient() as unknown as SupabaseClient
const keyFor = (userId: string, galleryId: string, name: string) =>
  `${galleryPrefix(userId, galleryId)}o/${crypto.randomUUID()}-${name}`

beforeEach(resetBackend)

describe('докачування: файл у сховищі має бути рівно заявленого розміру', () => {
  test('бракує частини (обрізаний оригінал) → size_mismatch, об’єкт видалено, рядка немає', async () => {
    const { userId, galleryId } = seedAccount({ plan: 'basic', usedBytes: 1 * GB, limitBytes: 100 * GB })
    const key = keyFor(userId, galleryId, 'wedding.jpg')
    putObject(key, 40 * MB) // заявлено 48 МБ: одна частина по 8 МБ загубилась
    const result = await registerAsset(client(), userId, {
      galleryId,
      key,
      contentType: 'image/jpeg',
      sizeBytes: 48 * MB,
    })
    assert.deepEqual(result, { ok: false, status: 422, error: 'size_mismatch' })
    assert.equal(bucket.has(key), false)
    assert.ok(deletedKeys.includes(key))
    assert.equal(db.assets.length, 0)
  })

  test('розмір збігається → фото зареєстровано', async () => {
    const { userId, galleryId } = seedAccount({ plan: 'basic', usedBytes: 1 * GB, limitBytes: 100 * GB })
    const key = keyFor(userId, galleryId, 'ok.jpg')
    putObject(key, 48 * MB)
    const result = await registerAsset(client(), userId, {
      galleryId,
      key,
      contentType: 'image/jpeg',
      sizeBytes: 48 * MB,
    })
    assert.equal(result.ok, true)
    assert.equal(db.assets.length, 1)
  })

  test('резерв місця звільняється навіть якщо registerAsset кинув помилку', () => {
    const code = readFileSync(join(ROOT, 'src/app/api/uploads/multipart/complete/route.ts'), 'utf8')
    assert.match(code, /try \{\s*result = await registerAsset\([^)]*\)\s*\} finally \{\s*await releaseReservation\(/)
  })
})

describe('кабінет оплати: тариф рахується на той самий «зараз», що й решта', () => {
  test('effectiveGalleryPlan приймає now: до кінця grace — платний, після — Free', () => {
    const grace = '2026-11-11T16:35:00Z'
    const before = Date.parse('2026-11-01T00:00:00Z')
    const after = Date.parse('2026-11-12T00:00:00Z')
    assert.equal(effectiveGalleryPlan('basic', grace, before).id, 'basic')
    assert.equal(effectiveGalleryPlan('basic', grace, after).id, 'free')
  })
})
