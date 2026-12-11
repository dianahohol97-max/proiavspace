import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, devices } from '@playwright/test'

/**
 * Browser tests of the main flows that need no database: `next dev` with
 * placeholder Supabase variables (nothing real is reached). Run: npm run test:e2e
 *
 * Phones are emulated in Chromium (viewport, touch, user agent, DPR), so one
 * browser binary covers desktop, iPhone and Android.
 */
const PORT = Number(process.env.E2E_PORT || 3100)
const baseURL = `http://localhost:${PORT}`

/**
 * Sites and booking are shelved by default (src/lib/features/sites.ts), so
 * `npm run test:e2e` runs twice: first as production (flag off) — everything
 * but the theme suites; then with E2E_SITES=1 (NEXT_PUBLIC_SITES_ENABLED=1) —
 * the theme suites and the «the flag brings it back» checks
 * (tests/e2e/hide-sites.spec.ts). A theme suite is any spec that opens the
 * theme demos (/e2e/themes) or uses cardSuite.
 */
const SITES = process.env.E2E_SITES === '1'
const E2E_DIR = join(__dirname, 'tests', 'e2e')
const THEME_SPECS = readdirSync(E2E_DIR).filter(
  (file) => file.endsWith('.spec.ts') && /e2e\/themes|cardSuite/.test(readFileSync(join(E2E_DIR, file), 'utf8'))
)
// Booking is shelved behind the same flag as sites (src/lib/features/sites.ts):
// its spec runs only in the sites pass.
const SITES_ONLY_SPECS = [...THEME_SPECS, 'booking-schedule.spec.ts']

export default defineConfig({
  testDir: './tests/e2e',
  ...(SITES ? { testMatch: [...SITES_ONLY_SPECS, 'hide-sites.spec.ts'] } : { testIgnore: SITES_ONLY_SPECS }),
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    baseURL,
    trace: 'off',
    // Pre-installed Chromium in cloud sandboxes; CI installs its own.
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'iphone', use: { ...devices['iPhone 13'], browserName: 'chromium' } },
    { name: 'android', use: { ...devices['Pixel 7'], browserName: 'chromium' } },
  ],
  webServer: [
    {
      // Answers only the signed-in e2e photographer (tests/e2e/dashboard.spec.ts);
      // every other request is dropped, as when nothing listened on :54321.
      command: 'node tests/e2e/support/fake-supabase.mjs',
      url: 'http://127.0.0.1:54321/__e2e/health',
      timeout: 30_000,
      reuseExistingServer: !process.env.CI,
      stdout: 'ignore',
      stderr: 'pipe',
    },
    {
      command: `npx next dev -p ${PORT}`,
      url: `${baseURL}/uk/login`,
      timeout: 240_000,
      reuseExistingServer: !process.env.CI,
      stdout: 'ignore',
      stderr: 'pipe',
      env: {
        // Placeholders: pages render without a database, nothing real is called.
        NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
        NEXT_PUBLIC_SUPABASE_ANON_KEY: 'e2e-placeholder-anon-key',
        SUPABASE_SERVICE_ROLE_KEY: 'e2e-placeholder-service-key',
        NEXT_PUBLIC_APP_URL: baseURL,
        NEXT_TELEMETRY_DISABLED: '1',
        // Google OAuth "configured" so the booking dashboard renders its calendar
        // states; no test reaches Google. CRON_SECRET: /api/cron/* auth in e2e
        // (booking-release test).
        CRON_SECRET: 'e2e-cron-secret',
        GOOGLE_CLIENT_ID: 'e2e-placeholder-client-id',
        GOOGLE_CLIENT_SECRET: 'e2e-placeholder-client-secret',
        // Sentry must stay off in tests.
        NEXT_PUBLIC_SENTRY_DSN: '',
        // Opens /[locale]/e2e/themes/[value] — the theme demos, which the
        // public /themes routes redirect away from (tests/e2e/tysha.spec.ts).
        E2E_THEME_PREVIEW: '1',
        // Sites and booking: off as in production, on for the second run (see above).
        NEXT_PUBLIC_SITES_ENABLED: SITES ? '1' : '',
        // Opens /[locale]/e2e/albums — the album builder on localStorage and the
        // bundled showcase photos (tests/e2e/albums*.spec.ts).
        E2E_ALBUM_DEMO: '1',
        // Dashboard e2e: thumbnails are «CDN» URLs served by the fake Supabase;
        // the R2 values only let getStorage() start, nothing reaches R2.
        MEDIA_CDN_URL: 'http://127.0.0.1:54321/media',
        R2_ACCOUNT_ID: 'e2e',
        R2_ACCESS_KEY_ID: 'e2e',
        R2_SECRET_ACCESS_KEY: 'e2e',
        R2_BUCKET: 'e2e',
      },
    },
  ],
})
