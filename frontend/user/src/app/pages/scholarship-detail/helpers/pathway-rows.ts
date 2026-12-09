import type {
  ScholarshipSummary,
  UniversitySummary,
} from "@shared/shared-interfaces";
import type { PathwayRow } from "../../../app-interfaces";
import {
  remainingCostXof,
  universityYearlyCostXof,
} from "../../../shared/helpers/money/university-cost";

/**
 * For each university a scholarship leads to, the yearly cost and what is
 * left to pay with the scholarship, cheapest remainder first and unknown
 * costs last.
 */
export function pathwayRows(
  universities: UniversitySummary[],
  scholarship: Pick<ScholarshipSummary, "coverageItems" | "fundingType">,
  livingCost: Map<string, number>,
): PathwayRow[] {
  const rows = universities.map((university) => {
    const living = livingCost.get(university.countryCode) ?? 0;
    return {
      remainingXof: remainingCostXof(university, scholarship, living),
      totalXof: universityYearlyCostXof(university, living),
      university,
    };
  });
  return rows.sort(
    (a, b) =>
      Number(a.remainingXof === null) - Number(b.remainingXof === null) ||
      (a.remainingXof ?? 0) - (b.remainingXof ?? 0),
  );
}
