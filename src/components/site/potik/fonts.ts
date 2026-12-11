/**
 * «Потік» type: Spectral Light (OFL, Production Type) for the name and the
 * headings — a quiet book serif with real Cyrillic, set large and light, so
 * the page reads like a printed album — and Inter (OFL, variable) for text
 * and controls. Self-hosted in /public/fonts/potik, split by unicode-range so
 * a page loads only what it uses; declared in Stream.module.css with
 * metric-matched fallbacks; the Cyrillic files are preloaded by ThemePotik.
 */
export const STREAM_FONT_URLS = [
  '/fonts/potik/spectral-cyrillic-300-normal.woff2',
  '/fonts/potik/inter-cyrillic-wght-normal.woff2',
] as const

const SERIF = '"Stream Serif", "Stream Serif Fallback", Georgia, "Times New Roman", serif'
const SANS = '"Stream Sans", "Stream Sans Fallback", -apple-system, "Segoe UI", "Helvetica Neue", Arial, sans-serif'

export const STREAM_FONT_VARS = {
  '--site-font-display': SERIF,
  '--site-font-body': SANS,
  '--site-font-label': SANS,
} as const
