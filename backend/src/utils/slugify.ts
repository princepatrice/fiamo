/**
 * Default longest slug, in characters. Keeps document IDs and URLs short.
 */
const DEFAULT_MAX_SLUG_LENGTH = 120;

/**
 * Unicode normalization that splits accented letters into a base letter plus
 * a combining mark, so the mark can be stripped.
 */
const DECOMPOSED_FORM = "NFKD";

/**
 * Unicode combining marks left behind by NFKD normalization (the accents of
 * "é", "ü"…), removed so "Université" becomes "universite".
 */
const COMBINING_MARKS = /[̀-ͯ]/g;

/**
 * Any run of characters that cannot appear in a slug.
 */
const NON_SLUG_CHARACTERS = /[^a-z0-9]+/g;

/**
 * Leading or trailing hyphens left after replacement or truncation.
 */
const EDGE_HYPHENS = /^-+|-+$/g;

/**
 * Turns free text into a kebab-case slug of `[a-z0-9-]`, for deterministic
 * document IDs (`mcgill.ca` → `mcgill-ca`). Accents are folded to ASCII;
 * characters with no ASCII form (Chinese) are dropped, so the result can be
 * an empty string, which callers must handle.
 */
export function slugify(
  text: string,
  maxLength: number = DEFAULT_MAX_SLUG_LENGTH,
): string {
  const folded = text.normalize(DECOMPOSED_FORM).replace(COMBINING_MARKS, "");
  const slug = folded
    .toLowerCase()
    .replace(NON_SLUG_CHARACTERS, "-")
    .replace(EDGE_HYPHENS, "");
  return slug.slice(0, maxLength).replace(EDGE_HYPHENS, "");
}
