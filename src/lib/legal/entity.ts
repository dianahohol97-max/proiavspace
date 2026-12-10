/**
 * Shared facts of the legal documents (every language version uses them).
 * Kept apart from copy.ts so the per-language files under ./locales can
 * import them without a circular import.
 */

/** The contracting party, as registered in Ukraine. Not translated. */
export const ENTITY = 'ФОП Гоголь Діана Іванівна'

/** Date of the current Ukrainian (legally binding) edition. */
export const UPDATED = '29.09.2026'

/** The privacy policy changes on its own schedule (07.11.2026: Google Calendar). */
export const PRIVACY_UPDATED = '07.11.2026'
export const GOOGLE_USER_DATA_POLICY = 'https://developers.google.com/terms/api-services-user-data-policy'
