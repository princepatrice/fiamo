import type { ScholarshipSummary } from "@shared/shared-interfaces";
import { daysUntil } from "../../../shared/helpers/dates/deadline";

/**
 * Open scholarships with an announced deadline, soonest first, for the
 * home "Clôture bientôt" list.
 */
export function closingSoon(
  scholarships: ScholarshipSummary[],
  today: Date,
  count: number,
): ScholarshipSummary[] {
  return scholarships
    .filter((item) => item.deadline && daysUntil(item.deadline, today) >= 0)
    .sort((a, b) => (a.deadline ?? "").localeCompare(b.deadline ?? ""))
    .slice(0, count);
}
