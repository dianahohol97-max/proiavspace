/**
 * release/10 — безпека: логотип (чужі ключі), посилання (javascript:),
 * розмір файлів портфоліо, вибір фото в галереї з паролем, міграція 0073.
 * Юніт-тести хелперів + перевірка коду маршрутів + RLS/гранти на локальному
 * Postgres (пропускаються, якщо немає бінарників).
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { after, before, describe, test } from 'node:test'
import { safeHref } from '@/lib/safe-href'
import { parseSiteContent } from '@/lib/site/content'
import { brandPrefix, isOwnBrandKey } from '@/lib/storage/keys'
import { startLocalPg, type LocalPg } from './helpers/local-pg'

const ROOT = join(__dirname, '..', '..')
const src = (path: string) => readFileSync(join(ROOT, path), 'utf8')

const UID = '11111111-1111-4111-8111-111111111111'
const OTHER = '22222222-2222-4222-8222-222222222222'

describe('isOwnBrandKey: підписуємо й видаляємо лише власні файли бренду', () => {
  test('власний ключ бренду — так', () => {
    assert.equal(isOwnBrandKey(UID, `${brandPrefix(UID)}abc-logo.png`), true)
  })
  test('чуже фото, чужий бренд, сам префікс, обхід через .. — ні', () => {
    for (const key of [
      `u/${OTHER}/g/gal/o/photo.jpg`,
      `u/${OTHER}/brand/x-logo.png`,
      brandPrefix(UID),
      `u/${UID}/brand/../g/gal/o/photo.jpg`,
      `u/${UID}/brand//x.png`,
      `u/${UID}/brand/a\\..\\b.png`,
      '',
      null,
      undefined,
    ]) {
      assert.equal(isOwnBrandKey(UID, key), false, String(key))
    }
  })
  test('saveLogoKey видаляє попередній логотип лише після isOwnBrandKey і пише через service role', () => {
    const code = src('src/lib/actions/profile.ts')
    const fn = code.slice(code.indexOf('export async function saveLogoKey'))
    assert.match(fn, /isOwnBrandKey\(user\.id, previous\)/)
    assert.match(fn, /storage\.head\(key\)/)
    assert.match(fn, /admin\s*\n?\s*\.from\('profiles'\)\s*\n?\s*\.update\(\{ logo_url: key \}\)/)
  })
  test('усі сторінки, що підписують logo_url, перевіряють власника', () => {
    for (const page of [
      'src/app/[locale]/dashboard/settings/page.tsx',
      'src/app/[locale]/dashboard/site/page.tsx',
      'src/app/[locale]/site-preview/page.tsx',
      'src/app/[locale]/g/[slug]/page.tsx',
    ]) {
      assert.match(src(page), /isOwnBrandKey\(/, page)
    }
  })
  test('посилання на завантаження логотипа підписує розмір', () => {
    assert.match(src('src/app/api/profile/logo/route.ts'), /sizeBytes: body\.sizeBytes/)
  })
})

describe('safeHref: лише http(s) / mailto / tel', () => {
  test('скрипти й data: — відкидаються', () => {
    for (const bad of [
      'javascript:alert(1)',
      ' JaVaScRiPt:alert(1)',
      'java\nscript:alert(1)',
      'java\tscript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox',
      'file:///etc/passwd',
    ]) {
      assert.equal(safeHref(bad), null, JSON.stringify(bad))
    }
  })
  test('звичайні посилання проходять, голий домен отримує https://', () => {
    assert.equal(safeHref('https://studio.com/book'), 'https://studio.com/book')
    assert.equal(safeHref('mailto:a@b.c'), 'mailto:a@b.c')
    assert.equal(safeHref('tel:+380671234567'), 'tel:+380671234567')
    assert.equal(safeHref('studio.com/book'), 'https://studio.com/book')
    assert.equal(safeHref('@studio'), 'https://instagram.com/studio')
    assert.equal(safeHref('#contact'), '#contact')
    assert.equal(safeHref(''), null)
    assert.equal(safeHref(null), null)
  })
  test('bookingUrl сайту чиститься при розборі контенту', () => {
    const content = parseSiteContent({ contact: { bookingUrl: 'javascript:fetch(1)' } })
    assert.equal(content.contact.bookingUrl, '')
    const ok = parseSiteContent({ contact: { bookingUrl: 'cal.com/me' } })
    assert.equal(ok.contact.bookingUrl, 'https://cal.com/me')
  })
  test('публічна галерея пропускає contact_url і tip_link через safeHref', () => {
    const page = src('src/app/[locale]/g/[slug]/page.tsx')
    assert.match(page, /contactUrl=\{safeHref\(branding\?\.contact_url\)\}/)
    assert.match(page, /safeHref\(branding\?\.tip_link\)/)
  })
})

describe('портфоліо: розмір і тип — зі сховища, не від клієнта', () => {
  test('complete читає head() і пише stored.sizeBytes', () => {
    const code = src('src/app/api/portfolio/complete/route.ts')
    assert.match(code, /storage\.head\(body\.key\)/)
    assert.match(code, /size_bytes: stored\.sizeBytes/)
    assert.doesNotMatch(code, /size_bytes: body\.sizeBytes/)
  })
  test('SVG заборонено для фото галерей і портфоліо', () => {
    assert.match(src('src/lib/uploads.ts'), /!== 'image\/svg\+xml'/)
    assert.match(src('src/app/api/portfolio/presign/route.ts'), /=== 'image\/svg\+xml'/)
  })
})

describe('вибір фото: лише після перевірки пароля', () => {
  test('маршрут і сторінка викликають RPC через selectionsClient після isGalleryUnlocked', () => {
    const route = src('src/app/api/galleries/[slug]/selections/route.ts')
    assert.ok(route.indexOf('isGalleryUnlocked(') < route.indexOf("selectionsClient(supabase).rpc('set_selection'"))
    const page = src('src/app/[locale]/g/[slug]/page.tsx')
    assert.ok(page.indexOf('isGalleryUnlocked(') < page.indexOf("selectionsClient(supabase).rpc('list_selections'"))
  })
})

// ---------------------------------------------------------------------------
// 0073 на справжньому Postgres
// ---------------------------------------------------------------------------

let pg: LocalPg | null = null
before(() => {
  pg = startLocalPg()
  // The stub has no Supabase default grants (prod: every table is granted to
  // anon/authenticated and narrowed by RLS + later revokes). Give back only
  // what these tests need: reading own rows (WHERE needs SELECT) and writing
  // sites. profiles UPDATE stays exactly as 0040 + 0073 left it.
  pg?.sql(`grant select on public.profiles, public.sites to authenticated;
    grant insert, update on public.sites to authenticated;`)
})
after(() => pg?.stop())
const skip = () => (pg ? false : 'немає Postgres-бінарників (initdb/pg_ctl/psql)')

function newUser(): string {
  return pg!.sql(`insert into auth.users (email) values ('u' || gen_random_uuid() || '@t.test') returning id`)
}

function asUser(userId: string, query: string): { ok: boolean; out: string } {
  return pg!.trySql(`begin;
    set local role authenticated;
    select set_config('request.jwt.claim.sub', '${userId}', true);
    ${query};
    commit;`)
}

describe('0073 у БД', () => {
  test('міграція накочується', { skip: skip() }, () => {
    assert.equal(pg!.failedMigrations['0073_security_hardening.sql'], undefined)
  })

  test('користувач не може записати logo_url, але може display_name', { skip: skip() }, () => {
    const uid = newUser()
    pg!.sql(`insert into public.profiles (user_id) values ('${uid}') on conflict do nothing`)
    const logo = asUser(uid, `update public.profiles set logo_url = 'u/${OTHER}/g/x/o/photo.jpg' where user_id = '${uid}'`)
    assert.equal(logo.ok, false, 'logo_url має бути недоступним для authenticated')
    assert.match(logo.out, /permission denied/)
    const name = asUser(uid, `update public.profiles set display_name = 'Studio' where user_id = '${uid}'`)
    assert.equal(name.ok, true, name.out)
  })

  test('contact_url з javascript: відхиляється, https — ні', { skip: skip() }, () => {
    const uid = newUser()
    pg!.sql(`insert into public.profiles (user_id) values ('${uid}') on conflict do nothing`)
    const bad = asUser(uid, `update public.profiles set contact_url = 'javascript:alert(1)' where user_id = '${uid}'`)
    assert.equal(bad.ok, false)
    const good = asUser(uid, `update public.profiles set contact_url = 'https://instagram.com/x' where user_id = '${uid}'`)
    assert.equal(good.ok, true, good.out)
  })

  test('статус домену сайту: користувач не ставить active', { skip: skip() }, () => {
    const uid = newUser()
    const ins = asUser(uid, `insert into public.sites (user_id, custom_domain, custom_domain_status)
      values ('${uid}', 'studio-${uid.slice(0, 8)}.com', 'active')`)
    assert.equal(ins.ok, true, ins.out)
    assert.equal(pg!.sql(`select custom_domain_status from public.sites where user_id = '${uid}'`), 'pending')
    pg!.sql(`update public.sites set custom_domain_status = 'active' where user_id = '${uid}'`)
    asUser(uid, `update public.sites set custom_domain_status = 'pending' where user_id = '${uid}'`)
    assert.equal(pg!.sql(`select custom_domain_status from public.sites where user_id = '${uid}'`), 'active')
    asUser(uid, `update public.sites set custom_domain = 'other-${uid.slice(0, 8)}.com' where user_id = '${uid}'`)
    assert.equal(pg!.sql(`select custom_domain_status from public.sites where user_id = '${uid}'`), 'pending')
  })

  test('set_selection / list_selections недоступні anon і authenticated', { skip: skip() }, () => {
    for (const role of ['anon', 'authenticated']) {
      for (const fn of [
        'public.set_selection(text, uuid, text, boolean, text)',
        'public.list_selections(uuid, text)',
      ]) {
        assert.equal(pg!.sql(`select has_function_privilege('${role}', '${fn}', 'execute')`), 'f', `${role} ${fn}`)
      }
    }
    assert.equal(
      pg!.sql(`select has_function_privilege('service_role', 'public.set_selection(text, uuid, text, boolean, text)', 'execute')`),
      't'
    )
  })
})
