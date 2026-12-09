import type { SiteLanguage } from "../app-interfaces";
import { ENGLISH_PATH_PREFIX } from "../constants";

/**
 * Characters that end the path part of a URL (query or fragment).
 */
const PATH_END = /[?#]/;

/**
 * The language of a router URL: English under `/en`, French elsewhere.
 */
export function languageOfUrl(url: string): SiteLanguage {
  const [first] = url.split(PATH_END)[0].split("/").filter(Boolean);
  return first === ENGLISH_PATH_PREFIX ? "en" : "fr";
}

/**
 * Router command array for a page in a language: `['/', 'bourses', id]` in
 * French, `['/', 'en', 'bourses', id]` in English.
 */
export function localizedLink(
  language: SiteLanguage,
  segments: string[],
): string[] {
  const prefix = language === "en" ? [ENGLISH_PATH_PREFIX] : [];
  return ["/", ...prefix, ...segments];
}

/**
 * The same page's URL in the other language, keeping query and fragment.
 */
export function switchUrlLanguage(url: string, target: SiteLanguage): string {
  const cut = url.search(PATH_END);
  const path = cut < 0 ? url : url.slice(0, cut);
  const rest = cut < 0 ? "" : url.slice(cut);
  const segments = path.split("/").filter(Boolean);
  const bare =
    segments[0] === ENGLISH_PATH_PREFIX ? segments.slice(1) : segments;
  const prefixed = target === "en" ? [ENGLISH_PATH_PREFIX, ...bare] : bare;
  return `/${prefixed.join("/")}${rest}`;
}
