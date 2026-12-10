/**
 * User-supplied links (site booking button, gallery contact / tip buttons)
 * end up in `href`. React 18 still renders `javascript:` URLs, so every such
 * value goes through here: only web, mail and phone links survive.
 */
const SAFE_SCHEME = /^(https?:|mailto:|tel:)/i

export function safeHref(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null
  // Browsers ignore leading whitespace/control chars and tabs/newlines inside
  // the scheme ("java\nscript:"), so judge the cleaned-up form.
  const cleaned = value.replace(/[\u0000- \u007f]+/g, '')
  if (!cleaned) return null
  // A scheme is a ':' before the first '/', '?' or '#'.
  const firstDelimiter = cleaned.search(/[/?#]/)
  const colon = cleaned.indexOf(':')
  const hasScheme = colon !== -1 && (firstDelimiter === -1 || colon < firstDelimiter)
  if (!hasScheme) {
    // In-page / same-site links are harmless; a bare "studio.com/book" (as
    // photographers often type it) gets https:// so it keeps working.
    if (/^[/?#]/.test(cleaned)) return cleaned.startsWith('//') ? `https:${cleaned}` : cleaned
    return `https://${cleaned.replace(/^@/, 'instagram.com/')}`
  }
  return SAFE_SCHEME.test(cleaned) ? cleaned : null
}

/** Same as safeHref, but '' instead of null — for string-typed content fields. */
export function safeHrefOrEmpty(value: string | null | undefined): string {
  return safeHref(value) ?? ''
}
