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

  test('ціна «від» і найближчий місяць з вільними датами — під кнопкою на першому екрані', async ({ page }) => {
    await page.goto(PAGE)
    await expect(page.locator('header#top')).toContainText('Пакети від 4 000 ₴')
    await expect(page.locator('header#top')).toContainText(/: \d+ вільн/)
  })

  test('питання й відповіді розгортаються', async ({ page }) => {
    await page.goto(PAGE)
    await waitHydrated(page, '#portfolio [aria-pressed]')
    const items = page.locator('#faq details')
    await expect(items).toHaveCount(6)
    await items.first().locator('summary').click()
    await expect(items.first()).toHaveAttribute('open', '')
    await expect(items.first()).toContainText('6–10 місяців')
  })

  test('«Що буде далі»: час відповіді і кроки; форма з місцем, способом відповіді й згодою', async ({ page }) => {
    await page.goto(PAGE)
    await waitHydrated(page, '#portfolio [aria-pressed]')
    const contact = page.locator('#contact')
    await expect(contact.getByRole('heading', { name: 'Що буде далі' })).toBeVisible()
    await expect(contact).toContainText('Відповідаю протягом доби')
    await expect(contact.locator('ol li')).toHaveCount(4)
    await expect(contact.getByLabel('Місце (необов’язково)')).toBeVisible()
    await expect(contact.getByLabel('Як вам зручніше відповісти')).toContainText('Telegram')
    await expect(contact.getByLabel('Дата ще не точна')).toBeVisible()
    await expect(contact.locator('input[name=consent]')).toHaveAttribute('required', '')
    await expect(contact.getByRole('link', { name: /Написати в Telegram/ })).toHaveAttribute('href', /t\.me\/marta_svitlo/)
  })

  test('відгук: місце й дата, посилання відкриває альбом пари', async ({ page }) => {
    await page.goto(PAGE)
    await waitHydrated(page, '#portfolio [aria-pressed]')
    await expect(page.locator('#reviews')).toContainText('Карпати · серпень 2026')
    await page.locator('#reviews').getByRole('link', { name: 'Відкрити альбом' }).first().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('heading', { name: 'Юлія і Сергій' })).toBeVisible()
  })

  test('«Де знімаю» — у фактах «Про мене»; питання й відповіді — в самому кінці', async ({ page }) => {
    await page.goto(PAGE)
    await expect(page.locator('#about')).toContainText('Львів, Карпати, виїзд по Україні та Європі')
    const order = await page.evaluate(() => [...document.querySelectorAll('section[id]')].map((e) => e.id))
    expect(order[order.length - 1]).toBe('faq')
  })

  test('телефон: смужка «Забронювати дату» внизу зʼявляється після першого екрана й ховається біля форми', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    const page = await context.newPage()
    await page.goto(PAGE)
    await waitHydrated(page, '#portfolio [aria-pressed]')
    const bar = page.locator('[data-show]').filter({ hasText: 'Забронювати дату' })
    await expect(bar).toHaveCount(0)
    await page.locator('#pricing').scrollIntoViewIfNeeded()
    await expect(bar).toBeVisible()
    await expect(bar.getByRole('link')).toHaveAttribute('href', /#(dates|booking)$/)
    await page.locator('#contact form').scrollIntoViewIfNeeded()
    await expect(bar).toHaveCount(0)
    await context.close()
  })

  test('подарунки та друк: сертифікат, фотокнига, друк; «Замовити» підставляє тему в заявку', async ({ page }) => {
    await page.goto(PAGE)
    await waitHydrated(page, '#portfolio [aria-pressed]')
    const gifts = page.locator('#gifts [data-gift]')
    await expect(gifts).toHaveCount(3)
    await gifts.filter({ hasText: 'Фотокнига' }).getByRole('link', { name: /Замовити/ }).click()
    await expect(page.locator('#contact select').first()).toHaveValue('Фотокнига')
  })
})
