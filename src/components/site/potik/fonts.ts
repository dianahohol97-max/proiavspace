/**
 * «Потік» type: Inter (OFL, variable weight) — the neutral grotesk of the
 * image-stream hero — for everything: medium weight, tight tracking for
 * headings, regular for text. Self-hosted in /public/fonts/potik (Cyrillic
 * 19 KB, Latin 48 KB, Latin Ext 85 KB, split by unicode-range so a page loads
 * only what it uses), declared in Stream.module.css with a metric-matched
 * fallback; the Cyrillic file is preloaded by ThemePotik.
 */
export const STREAM_FONT_URL = '/fonts/potik/inter-cyrillic-wght-normal.woff2'

const INTER = '"Stream Sans", "Stream Sans Fallback", -apple-system, "Segoe UI", "Helvetica Neue", Arial, sans-serif'

export const STREAM_FONT_VARS = {
  '--site-font-display': INTER,
  '--site-font-body': INTER,
  '--site-font-label': INTER,
} as const
