import type {
  ScholarshipSummary,
  UniversitySummary,
} from "@shared/shared-interfaces";

/**
 * A partial scholarship that covers tuition is counted as paying this share
 * of it, because the contract does not say how much it pays.
 */
const PARTIAL_TUITION_SHARE = 0.5;

/**
 * Estimated yearly cost of studying at a university, in FCFA: lowest
 * international tuition plus the country's living cost. Null when the
 * tuition is unknown.
 */
export function universityYearlyCostXof(
  university: Pick<UniversitySummary, "estimatedTuitionXofPerYear">,
  livingCostXof: number,
): number | null {
  const tuition = university.estimatedTuitionXofPerYear;
  return tuition === null ? null : tuition + livingCostXof;
}

/**
 * What is left to pay per year at a university with a scholarship, in FCFA
 * ("reste à payer"). Tuition is waived by a full award that covers it, and
 * halved by a partial one; living costs are covered by a monthly allowance.
 * Null when the tuition is unknown.
 */
export function remainingCostXof(
  university: Pick<UniversitySummary, "estimatedTuitionXofPerYear">,
  scholarship: Pick<ScholarshipSummary, "coverageItems" | "fundingType">,
  livingCostXof: number,
): number | null {
  const tuition = university.estimatedTuitionXofPerYear;
  if (tuition === null) {
    return null;
  }
  const covers = scholarship.coverageItems;
  const tuitionShare =
    scholarship.fundingType === "full" ? 0 : 1 - PARTIAL_TUITION_SHARE;
  const tuitionLeft = covers.includes("tuition")
    ? tuition * tuitionShare
    : tuition;
  const livingLeft = covers.includes("monthly_allowance") ? 0 : livingCostXof;
  return tuitionLeft + livingLeft;
}
