import type { SiteLanguage } from "../../../app-interfaces";

/**
 * Intl locale used for each site language.
 */
const LOCALES: Record<SiteLanguage, string> = { en: "en-GB", fr: "fr-FR" };

/**
 * Formats a `YYYY-MM-DD` date or a full ISO timestamp as a long date
 * ("9 décembre 2026"). Calendar dates are read in local time so the day
 * never shifts with the time zone.
 */
export function formatLongDate(iso: string, language: SiteLanguage): string {
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat(LOCALES[language], {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}
