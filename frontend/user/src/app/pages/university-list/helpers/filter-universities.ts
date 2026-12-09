import type { UniversitySummary } from "@shared/shared-interfaces";
import type {
  StudentProfile,
  UniversityFilters,
} from "../../../app-interfaces";
import { BUDGET_NO_LIMIT } from "../../../constants";
import { universityMatch } from "../../../shared/helpers/eligibility/match-score";
import { universityYearlyCostXof } from "../../../shared/helpers/money/university-cost";

/**
 * What the filters need besides the listing: yearly living cost by
 * country code and the profile (null when none).
 */
interface UniversityFilterContext {
  livingCost: Map<string, number>;
  profile: StudentProfile | null;
}

/**
 * One filter test; true keeps the listing.
 */
type UniversityCheck = (
  item: UniversitySummary,
  filters: UniversityFilters,
  context: UniversityFilterContext,
) => boolean;

/**
 * Aid policies that count as "Aide disponible".
 */
const SUPPORT_POLICIES: readonly UniversitySummary["financialAidPolicy"][] = [
  "merit_only",
  "need_aware",
  "need_blind",
];

/**
 * Sort value of listings without a score or a known cost.
 */
const NO_SCORE = -1;

/**
 * Every filter test, in the order of the filter bar.
 */
const CHECKS: readonly UniversityCheck[] = [
  (item, filters) =>
    !filters.countryCode || item.countryCode === filters.countryCode,
  (item, filters) =>
    !filters.teachingLanguage ||
    item.languagesOfInstruction.includes(filters.teachingLanguage),
  (item, filters, context) => withinBudget(item, filters.maxBudgetXof, context),
  (item, filters) => !filters.directEntry || !item.preparatoryYearForBac,
  (item, filters) =>
    !filters.noLanguageTest || !item.languageRequirements.length,
  (item, filters) =>
    !filters.supportAvailable ||
    item.feeWaiverPossible ||
    SUPPORT_POLICIES.includes(item.financialAidPolicy),
  (item, filters) => !filters.noApplicationFee || hasNoApplicationFee(item),
];

/**
 * Applies every university filter, then sorts by match score (when a
 * profile exists) and by yearly cost, unknown costs last. Need-blind
 * universities always pass the budget filter, since aid covers the
 * demonstrated need.
 */
export function filterUniversities(
  items: UniversitySummary[],
  filters: UniversityFilters,
  context: UniversityFilterContext,
): UniversitySummary[] {
  const rows = items
    .filter((item) => CHECKS.every((check) => check(item, filters, context)))
    .map((item) => sortRow(item, context));
  rows.sort(
    (a, b) =>
      b.score - a.score ||
      Number(a.cost === null) - Number(b.cost === null) ||
      (a.cost ?? 0) - (b.cost ?? 0),
  );
  return rows.map((row) => row.item);
}

/**
 * Whether the yearly cost fits the budget; unknown costs never fit a set
 * budget, need-blind universities always do.
 */
function withinBudget(
  item: UniversitySummary,
  maxBudgetXof: number,
  context: UniversityFilterContext,
): boolean {
  if (
    maxBudgetXof === BUDGET_NO_LIMIT ||
    item.financialAidPolicy === "need_blind"
  ) {
    return true;
  }
  const cost = universityYearlyCostXof(
    item,
    context.livingCost.get(item.countryCode) ?? 0,
  );
  return cost !== null && cost <= maxBudgetXof;
}

/**
 * Whether the application is known to be free.
 */
function hasNoApplicationFee(item: UniversitySummary): boolean {
  return (
    item.applicationFeeKnown &&
    (item.applicationFee === null || item.applicationFee.amount === 0)
  );
}

/**
 * The values a listing is sorted by.
 */
function sortRow(
  item: UniversitySummary,
  context: UniversityFilterContext,
): { cost: number | null; item: UniversitySummary; score: number } {
  const living = context.livingCost.get(item.countryCode) ?? 0;
  const score = context.profile
    ? universityMatch(item, context.profile, living)
    : null;
  return {
    cost: universityYearlyCostXof(item, living),
    item,
    score: score ?? NO_SCORE,
  };
}
