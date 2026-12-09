import type { ScholarshipSummary } from "@shared/shared-interfaces";
import type {
  ScholarshipFilters,
  StudentProfile,
} from "../../../app-interfaces";
import { CLOSING_SOON_DAYS } from "../../../app-settings";
import {
  daysUntil,
  isDeadlinePassed,
} from "../../../shared/helpers/dates/deadline";
import { scholarshipMatch } from "../../../shared/helpers/eligibility/match-score";
import { scholarshipCriteria } from "../../../shared/helpers/eligibility/scholarship-criteria";
import { verdictOf } from "../../../shared/helpers/eligibility/verdict";
import {
  matchesAllWords,
  toQueryWords,
} from "../../../shared/helpers/text/match-query";

/**
 * What the filters need besides the listing: normalized search text by
 * id, the profile (null when none) and today's date.
 */
interface ScholarshipFilterContext {
  hay: Map<string, string>;
  profile: StudentProfile | null;
  today: Date;
}

/**
 * The context plus the query split into normalized words.
 */
interface CheckContext extends ScholarshipFilterContext {
  words: string[];
}

/**
 * One filter test; true keeps the listing.
 */
type ScholarshipCheck = (
  item: ScholarshipSummary,
  filters: ScholarshipFilters,
  context: CheckContext,
) => boolean;

/**
 * Sort key placed after every real deadline.
 */
const NO_DEADLINE_SORT_KEY = "9999";

/**
 * Score given to listings without a match score when sorting by match.
 */
const NO_SCORE = -1;

/**
 * Every filter test, in the order of the filter bar.
 */
const CHECKS: readonly ScholarshipCheck[] = [
  (item, _filters, context) =>
    matchesAllWords(context.hay.get(item.id) ?? "", context.words),
  (item, filters) => !filters.level || item.levels.includes(filters.level),
  (item, filters) =>
    !filters.countryCode ||
    item.destinationCountryCodes.includes(filters.countryCode),
  (item, filters) =>
    !filters.fundingType || item.fundingType === filters.fundingType,
  (item, filters) =>
    !filters.applicantRoute || item.applicantRoute === filters.applicantRoute,
  (item, filters) => !filters.onlyTogolese || item.openToTogolese === "yes",
  (item, filters, context) =>
    !filters.stillOpen || !isDeadlinePassed(item.deadline, context.today),
  (item, filters, context) =>
    !filters.closingSoon || closesSoon(item.deadline, context.today),
  (item, filters) =>
    !filters.noLanguageTest || !item.languageRequirements.length,
  (item, filters, context) =>
    !filters.onlyCompatible ||
    !context.profile ||
    verdictOf(scholarshipCriteria(item, context.profile)) !== "no",
];

/**
 * Applies every scholarship filter, then sorts: passed deadlines always
 * last, the rest by match score (then deadline) or by deadline alone.
 * "Compatible avec mon profil" only applies when a profile exists.
 */
export function filterScholarships(
  items: ScholarshipSummary[],
  filters: ScholarshipFilters,
  context: ScholarshipFilterContext,
): ScholarshipSummary[] {
  const checkContext = { ...context, words: toQueryWords(filters.query) };
  const kept = items.filter((item) =>
    CHECKS.every((check) => check(item, filters, checkContext)),
  );
  return sortScholarships(kept, filters, context);
}

/**
 * Whether a deadline falls between today and CLOSING_SOON_DAYS from now.
 */
function closesSoon(deadline: string | null, today: Date): boolean {
  if (!deadline) {
    return false;
  }
  const days = daysUntil(deadline, today);
  return days >= 0 && days <= CLOSING_SOON_DAYS;
}

/**
 * Sorts the kept listings; scores are computed once per listing.
 */
function sortScholarships(
  items: ScholarshipSummary[],
  filters: ScholarshipFilters,
  context: ScholarshipFilterContext,
): ScholarshipSummary[] {
  const rows = items.map((item) => sortRow(item, context));
  rows.sort(
    (a, b) =>
      Number(a.passed) - Number(b.passed) ||
      (filters.sort === "match" ? b.score - a.score : 0) ||
      a.key.localeCompare(b.key),
  );
  return rows.map((row) => row.item);
}

/**
 * The values a listing is sorted by: passed or not, match score, and
 * deadline as a sortable key.
 */
function sortRow(
  item: ScholarshipSummary,
  context: ScholarshipFilterContext,
): { item: ScholarshipSummary; key: string; passed: boolean; score: number } {
  const { profile, today } = context;
  const score = profile ? scholarshipMatch(item, profile, today) : null;
  return {
    item,
    key: item.deadline ?? NO_DEADLINE_SORT_KEY,
    passed: isDeadlinePassed(item.deadline, today),
    score: score ?? NO_SCORE,
  };
}
