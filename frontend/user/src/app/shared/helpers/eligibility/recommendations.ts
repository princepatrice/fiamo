import type {
  ScholarshipSummary,
  UniversitySummary,
} from "@shared/shared-interfaces";
import type { StudentProfile } from "../../../app-interfaces";
import { RECOMMENDATION_MIN_SCORE } from "../../../app-settings";
import { scholarshipMatch, universityMatch } from "./match-score";

/**
 * Open scholarships scoring at least the recommendation threshold, best
 * first. Returned as [listing, score] pairs.
 */
export function recommendScholarships(
  scholarships: ScholarshipSummary[],
  profile: StudentProfile,
  today: Date,
): [ScholarshipSummary, number][] {
  return scholarships
    .map((item): [ScholarshipSummary, number | null] => [
      item,
      scholarshipMatch(item, profile, today),
    ])
    .filter((pair): pair is [ScholarshipSummary, number] =>
      isRecommended(pair[1]),
    )
    .sort((a, b) => b[1] - a[1]);
}

/**
 * Universities scoring at least the recommendation threshold, best first.
 * `livingCost` maps a country code to its yearly living cost in FCFA.
 */
export function recommendUniversities(
  universities: UniversitySummary[],
  profile: StudentProfile,
  livingCost: Map<string, number>,
): [UniversitySummary, number][] {
  return universities
    .map((item): [UniversitySummary, number | null] => [
      item,
      universityMatch(item, profile, livingCost.get(item.countryCode) ?? 0),
    ])
    .filter((pair): pair is [UniversitySummary, number] =>
      isRecommended(pair[1]),
    )
    .sort((a, b) => b[1] - a[1]);
}

/**
 * True for a score at or above the recommendation threshold.
 */
function isRecommended(score: number | null): boolean {
  return score !== null && score >= RECOMMENDATION_MIN_SCORE;
}
