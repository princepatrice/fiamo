import type { ScholarshipSummary } from "@shared/shared-interfaces";
import { isDeadlinePassed } from "../../../shared/helpers/dates/deadline";

/**
 * Sort key that puts scholarships without an announced deadline last.
 */
const NO_DEADLINE_SORT_KEY = "9999";

/**
 * Fully funded scholarships still open and not closed to Togolese
 * students, soonest deadline first. Stands in for a "featured" flag the
 * contract does not have yet.
 */
export function featuredScholarships(
  scholarships: ScholarshipSummary[],
  today: Date,
  count: number,
): ScholarshipSummary[] {
  const key = (item: ScholarshipSummary): string =>
    item.deadline ?? NO_DEADLINE_SORT_KEY;
  return scholarships
    .filter(
      (item) =>
        item.fundingType === "full" &&
        item.openToTogolese !== "no" &&
        !isDeadlinePassed(item.deadline, today),
    )
    .sort((a, b) => key(a).localeCompare(key(b)))
    .slice(0, count);
}
