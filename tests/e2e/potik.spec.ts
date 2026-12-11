import { expect, test } from '@playwright/test'
import { cardSuite, waitHydrated } from './card-checks'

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

  test('шрифти Spectral (заголовки) та Inter (текст) із нашого сервера', async ({ page }) => {
    const fonts: string[] = []
    page.on('request', (r) => {
      if (r.resourceType() === 'font') fonts.push(new URL(r.url()).pathname)
    })
    await page.goto(PAGE)
    await page.evaluate(() => document.fonts.ready)
    expect(fonts.some((f) => f.startsWith('/fonts/potik/spectral-'))).toBe(true)
    expect(fonts.some((f) => f.startsWith('/fonts/potik/inter-'))).toBe(true)
    expect(await page.locator('h1').evaluate((el) => getComputedStyle(el).fontFamily)).toContain('Stream Serif')
  })

  test('портфоліо: «Усі» — 8 найкращих; розділ — альбоми; альбом за адресою, Esc закриває', async ({ page }) => {
    await page.goto(PAGE)
    await waitHydrated(page, '#portfolio [aria-pressed]')
    await expect(page.locator('#portfolio [data-cat]')).toHaveCount(8)
    await expect(page.locator('#portfolio')).not.toContainText('Вибрані кадри')

    await page.getByRole('button', { name: 'Весілля', exact: true }).click()
    const covers = page.locator('#portfolio [data-cat="Весілля"] button')
    await expect(covers).toHaveCount(2)
    await covers.first().click()
    const sheet = page.getByRole('dialog')
    await expect(sheet.getByRole('heading', { name: 'Юлія і Сергій' })).toBeVisible()
    await expect(page).toHaveURL(/#album-yulia-serhii$/)
    expect(await sheet.locator('img').count()).toBe(8)
    await page.keyboard.press('Escape')
    await expect(sheet).toBeHidden()
    expect(new URL(page.url()).hash).not.toContain('album')
  })

  test('альбом відкривається за посиланням, «До портфоліо» закриває', async ({ page }) => {
    await page.goto(`${PAGE}#album-maisternia`)
    const sheet = page.getByRole('dialog')
    await expect(sheet.getByRole('heading', { name: 'Майстерня' })).toBeVisible()
    await sheet.getByRole('button', { name: 'До портфоліо' }).click()
    await expect(sheet).toBeHidden()
  })

  test('напрямок на першому екрані відкриває свій розділ', async ({ page }) => {
    await page.goto(PAGE)
    await waitHydrated(page, '#portfolio [aria-pressed]')
    await page.locator('[data-card=directions] a', { hasText: 'Сімейні' }).click()
    await expect(page.getByRole('button', { name: 'Сімейні', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('#portfolio [data-cat="Сімейні"]')).toHaveCount(3)
  })

  test('пакети: чотири, без «популярного», погодинні з «/ год»; кнопки й вкладки однієї форми', async ({ page }) => {
    await page.goto(PAGE)
    await expect(page.locator('#pricing [data-pack]')).toHaveCount(4)
    await expect(page.locator('#pricing [data-popular]')).toHaveCount(0)
    await expect(page.locator('#pricing [data-pack="Година"]')).toContainText('/ год')
    const radius = (sel: string) => page.locator(sel).first().evaluate((el) => getComputedStyle(el).borderTopLeftRadius)
    const book = await radius('[data-card=book]')
    expect(await radius('[data-card=directions] a')).toBe(book)
    expect(await radius('#portfolio [aria-pressed]')).toBe(book)
  })

  test('кадр в «Усі» відкриває свій альбом; фокус лишається у вікні', async ({ page }) => {
    await page.goto(PAGE)
    await waitHydrated(page, '#portfolio [aria-pressed]')
    await page.locator('#stream-grid figure button').first().click()
    const sheet = page.getByRole('dialog')
    await expect(sheet.getByRole('heading', { level: 2 })).toBeVisible()
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab')
      expect(await page.evaluate(() => !!document.activeElement?.closest('[role=dialog]'))).toBe(true)
    }
    expect(await page.locator('#portfolio [aria-pressed]').first().evaluate((el) => !!el.closest('[inert]'))).toBe(true)
  })

  test('«Про мене» має заголовок; смуги відгуків і пакетів доступні з клавіатури', async ({ page }) => {
    await page.goto(PAGE)
    await expect(page.locator('#about h2')).toHaveText('Про мене')
    await expect(page.locator('#reviews [role=region][tabindex="0"]')).toHaveCount(1)
    await expect(page.locator('#pricing [role=region][tabindex="0"]')).toHaveCount(1)
  })

  test('«Більше кадрів» відкриває всі найкращі (до 25) за адресою #album-best', async ({ page }) => {
    await page.goto(PAGE)
    await waitHydrated(page, '#portfolio [aria-pressed]')
    await page.getByRole('button', { name: /Більше кадрів/ }).click()
    const sheet = page.getByRole('dialog')
    await expect(sheet.getByRole('heading', { name: 'Вибрані кадри' })).toBeVisible()
    await expect(page).toHaveURL(/#album-best$/)
    expect(await sheet.locator('img').count()).toBe(25)
  })

  test('вільні дати: календар, дата переходить у заявку', async ({ page }) => {
    await page.goto(PAGE)
    await expect(page.locator('#dates h2')).toHaveText('Вільні дати')
    await expect(page.locator('nav a[href="#dates"]').first()).toBeAttached()
    await waitHydrated(page, '#contact form')
    await waitHydrated(page, '#dates a[href="#contact"][aria-label]')
    const day = page.locator('#dates a[href="#contact"][aria-label]').first()
    await day.click()
    await expect(page.locator('#contact input[type=date]')).toHaveValue(/^\d{4}-\d{2}-\d{2}$/)
  })
})
