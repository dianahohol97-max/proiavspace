import { expect, test } from '@playwright/test'

/**
 * 404 inside a language: our own page in that language (not Next's default
 * one, which nested a second <html> and crashed on the client), and the
 * language switch on a Ukrainian-only page never leads to a 404.
 */
test.describe('сторінка 404 і перемикач мов', () => {
  for (const [path, lang, heading] of [
    ['/en/tsiny', 'en', 'Page not found'],
    ['/uk/nema-takoi-storinky/zovsim', 'uk', 'Сторінку не знайдено'],
    ['/de/porivniannia/pixieset', 'de', 'Seite nicht gefunden'],
  ] as const) {
    test(`${path} → 404 мовою ${lang}, без помилок`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      const response = await page.goto(path)
      expect(response?.status()).toBe(404)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading)
      await expect(page.locator('html')).toHaveAttribute('lang', lang)
      await expect(page).toHaveTitle(new RegExp(heading))
      await expect(page.getByRole('link', { name: /.+/ }).filter({ has: page.locator(`xpath=self::a[@href="/${lang}"]`) })).toHaveCount(1)
      expect(errors).toEqual([])
    })
  }

  test('сторінка лише українською: інші мови в перемикачі ведуть на їхню головну', async ({ page }) => {
    await page.goto('/uk/porivniannia/pixieset')
    const hrefs = await page.locator('a[hreflang]').evaluateAll((els) =>
      els.map((e) => [e.getAttribute('hreflang'), e.getAttribute('href')])
    )
    expect(hrefs.length).toBeGreaterThan(0)
    for (const [lang, href] of hrefs) {
      if (lang === 'uk') expect(href).toBe('/uk/porivniannia/pixieset')
      else expect(href).toBe(`/${lang}`)
    }
  })
})
