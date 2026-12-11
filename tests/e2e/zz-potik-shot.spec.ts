// TEMP (not committed): visual check of «Потік».
import { test } from '@playwright/test'
test('shots', async ({ page }, info) => {
  test.skip(info.project.name === 'android')
  const dir = '/private/tmp/claude-501/s/397603628095/scratchpad/shots'
  await page.goto('/uk/e2e/themes/potik')
  await page.waitForTimeout(2500)
  await page.screenshot({ path: `${dir}/potik-hero-${info.project.name}.png` })
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)) } })
  await page.waitForTimeout(800)
  await page.screenshot({ path: `${dir}/potik-full-${info.project.name}.png`, fullPage: true })
})
