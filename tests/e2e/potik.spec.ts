import { expect, test } from '@playwright/test'
import { cardSuite } from './card-checks'

/** «Потік», through the test-only route /uk/e2e/themes/potik. */
const PAGE = '/uk/e2e/themes/potik'

cardSuite('potik')

test.describe('тема «Потік»: своє', () => {
  test('перший екран: коридор із кадрів фотографа на двох рейках, декоративний', async ({ page }) => {
    await page.goto(PAGE)
    const corridor = page.locator('header [aria-hidden="true"]').first()
    const frames = corridor.locator('img')
    expect(await frames.count()).toBe(18) // 9 карток × 2 рейки
    const src = await frames.first().getAttribute('src')
    expect(src).toMatch(/-(480|828)\.webp$/) // легкі копії, не оригінали
    for (const alt of await frames.evaluateAll((els) => els.map((e) => e.getAttribute('alt')))) expect(alt).toBe('')
  })

  test('коридор рухається, а з reduced motion — стоїть на місці', async ({ browser }) => {
    for (const reducedMotion of ['no-preference', 'reduce'] as const) {
      const context = await browser.newContext({ reducedMotion, viewport: { width: 1280, height: 900 } })
      const page = await context.newPage()
      await page.goto(PAGE)
      const card = page.locator('header [aria-hidden="true"] img').first().locator('..')
      const a = await card.evaluate((el) => getComputedStyle(el).transform)
      await page.waitForTimeout(600)
      const b = await card.evaluate((el) => getComputedStyle(el).transform)
      if (reducedMotion === 'reduce') expect(b).toBe(a)
      else expect(b).not.toBe(a)
      await context.close()
    }
  })

  test('шрифт Inter із нашого сервера', async ({ page }) => {
    const fonts: string[] = []
    page.on('request', (r) => {
      if (r.resourceType() === 'font') fonts.push(new URL(r.url()).pathname)
    })
    await page.goto(PAGE)
    await page.evaluate(() => document.fonts.ready)
    expect(fonts.some((f) => f.startsWith('/fonts/potik/inter-'))).toBe(true)
    expect(await page.locator('h1').evaluate((el) => getComputedStyle(el).fontFamily)).toContain('Stream Sans')
  })
})
