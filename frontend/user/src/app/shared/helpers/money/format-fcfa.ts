import type { SiteLanguage } from "../../../app-interfaces";

/**
 * One million, the threshold above which amounts read "1,5 M FCFA".
 */
const MILLION = 1_000_000;

/**
 * Amounts under a million are rounded to the nearest thousand.
 */
const ROUNDING_STEP = 1_000;

/**
 * Formats an FCFA amount the way students read it: "1,5 M FCFA" in French,
 * "1.5M FCFA" in English above a million, otherwise rounded to the thousand
 * with locale grouping ("750 000 FCFA").
 */
export function formatFcfa(amount: number, language: SiteLanguage): string {
  if (amount >= MILLION) {
    return formatMillions(amount / MILLION, language);
  }
  const rounded = Math.round(amount / ROUNDING_STEP) * ROUNDING_STEP;
  const locale = language === "fr" ? "fr-FR" : "en-GB";
  return `${new Intl.NumberFormat(locale).format(rounded)} FCFA`;
}

/**
 * Formats a number of millions with one decimal, dropping a trailing ".0".
 */
function formatMillions(millions: number, language: SiteLanguage): string {
  const fixed = millions.toFixed(1).replace(/\.0$/, "");
  return language === "fr"
    ? `${fixed.replace(".", ",")} M FCFA`
    : `${fixed}M FCFA`;
}
