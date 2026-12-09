import { LOME_TIME_ZONE } from "../../constants";

/**
 * Locale whose short date format is `YYYY-MM-DD`, the calendar-date format
 * used across the shared contract.
 */
const ISO_DATE_LOCALE = "en-CA";

/**
 * Formats instants as the calendar date in Lomé.
 */
const LOME_DATE_FORMAT = new Intl.DateTimeFormat(ISO_DATE_LOCALE, {
  day: "2-digit",
  month: "2-digit",
  timeZone: LOME_TIME_ZONE,
  year: "numeric",
});

/**
 * Returns the calendar date in Lomé (`YYYY-MM-DD`) at `now`. "Today" for
 * every deadline decision: expiring scholarships and choosing the next
 * upcoming deadline when parsing a page.
 */
export function getLomeDate(now: Date = new Date()): string {
  return LOME_DATE_FORMAT.format(now);
}
