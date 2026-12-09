import type { CheerioAPI } from "cheerio";

/**
 * A primary language subtag: two or three letters ("en", "fr", "zh").
 */
const LANGUAGE_SUBTAG = /^[a-z]{2,3}$/;

/**
 * The page's language as an ISO 639 code, read from `<html lang>` and cut
 * to its primary subtag ("en-GB" → "en", "zh-CN" → "zh"); null when the
 * page declares none or an unusable value. Stored with text copied from
 * the page (SourcedList) so the site can mark that text's language.
 */
export function readPageLanguage($: CheerioAPI): string | null {
  const declared = ($("html").attr("lang") ?? "").trim().toLowerCase();
  const primary = declared.split(/[-_]/)[0] ?? "";
  return LANGUAGE_SUBTAG.test(primary) ? primary : null;
}
