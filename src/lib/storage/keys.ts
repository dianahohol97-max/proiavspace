/**
 * Ownership checks for storage keys that the database stores as plain text.
 *
 * A key read back from a user-writable row is only a claim: before the server
 * signs it (read access) or deletes it (with the platform's storage
 * credentials), it must be proven to live under that user's own prefix.
 */

/** No empty, `.`/`..` or backslash segments: storage treats keys literally,
 *  but cleanup code splits them by `/`, so keep them unambiguous. */
function hasCleanSegments(key: string): boolean {
  if (key.includes('\\')) return false
  return key.split('/').every((segment) => segment !== '' && segment !== '.' && segment !== '..')
}

export function brandPrefix(userId: string): string {
  return `u/${userId}/brand/`
}

/** True only for a key under `u/<userId>/brand/` with clean segments. */
export function isOwnBrandKey(userId: string, key: string | null | undefined): key is string {
  if (!userId || typeof key !== 'string') return false
  const prefix = brandPrefix(userId)
  return key.length > prefix.length && key.startsWith(prefix) && hasCleanSegments(key)
}

/** Brand logo size cap — shared by the presign route and saveLogoKey. */
export const MAX_LOGO_BYTES = 2 * 1024 * 1024

const BRAND_KEY = /^u\/[0-9a-f-]{36}\/brand\/[^/]+$/i

/**
 * True for any user's brand file (u/<uuid>/brand/<file>). For public pages
 * whose RPC doesn't return the owner id: a brand logo is public by nature, so
 * this is enough to keep gallery photos from being signed through a logo field.
 */
export function isBrandKey(key: string | null | undefined): key is string {
  return typeof key === 'string' && BRAND_KEY.test(key) && hasCleanSegments(key)
}
