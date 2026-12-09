import { startOfToday } from "../../shared/helpers/dates/deadline";

/**
 * Milliseconds in one day.
 */
const DAY_MS = 86_400_000;

/**
 * SAMPLE DATA ONLY. A calendar date `days` from today (`YYYY-MM-DD`), so the
 * fictional deadlines always look current. Negative values are in the past.
 */
export function sampleDateInDays(days: number): string {
  const date = startOfToday();
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * SAMPLE DATA ONLY. A full ISO timestamp `days` ago, for the fictional
 * "Dernière vérification" dates.
 */
export function sampleTimestampDaysAgo(days: number): string {
  return new Date(Date.now() - days * DAY_MS).toISOString();
}

/**
 * SAMPLE DATA ONLY. Creation timestamp shared by every sample record.
 */
export const SAMPLE_CREATED_AT = "2026-12-01T08:00:00.000Z";
