/**
 * Unicode range of combining diacritical marks, removed after NFD
 * decomposition so "Université" matches "universite".
 */
const DIACRITICS = /[̀-ͯ]/g;

/**
 * Lower-cases text and strips accents for accent-insensitive search.
 * Called once per listing when the search index is built, and once per
 * query.
 */
export function normalizeText(text: string): string {
  return text.normalize("NFD").replace(DIACRITICS, "").toLowerCase();
}
