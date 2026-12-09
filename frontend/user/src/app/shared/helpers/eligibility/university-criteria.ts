import type { UniversitySummary } from "@shared/shared-interfaces";
import type { Criterion, StudentProfile } from "../../../app-interfaces";
import { BUDGET_FULL_SCHOLARSHIP, BUDGET_NO_LIMIT } from "../../../constants";
import { universityYearlyCostXof } from "../money/university-cost";
import { languageCriterion, levelCriterion } from "./common-criteria";

/**
 * Checks a university against the profile, in display order: accepts
 * international students, level, preparatory year (BAC holders only),
 * language test, and yearly cost against the budget. `livingCostXof` is the
 * country's estimated living cost per year.
 */
export function universityCriteria(
  university: UniversitySummary,
  profile: StudentProfile,
  livingCostXof: number,
): Criterion[] {
  const optional = [
    internationalCriterion(university),
    levelCriterion(university.levels, profile.level),
    preparatoryCriterion(university, profile),
    languageCriterion(university.languageRequirements, profile),
    budgetCriterion(university, profile, livingCostXof),
  ];
  return optional.filter((criterion): criterion is Criterion => !!criterion);
}

/**
 * Shown only when the university does not take international students.
 */
function internationalCriterion(
  university: UniversitySummary,
): Criterion | null {
  return university.acceptsInternationalStudents
    ? null
    : { kind: "internationalStudents", status: "no" };
}

/**
 * A BAC holder aiming for a Bachelor must first do a preparatory year.
 */
function preparatoryCriterion(
  university: UniversitySummary,
  profile: StudentProfile,
): Criterion | null {
  const applies =
    university.preparatoryYearForBac && profile.level === "bachelor";
  return applies ? { kind: "preparatoryYear", status: "miss" } : null;
}

/**
 * Yearly cost (tuition + living) against the budget, skipped when the
 * student set no limit. An unknown tuition is a `miss` to check.
 */
function budgetCriterion(
  university: UniversitySummary,
  profile: StudentProfile,
  livingCostXof: number,
): Criterion | null {
  if (profile.budgetXof === BUDGET_NO_LIMIT) {
    return null;
  }
  const costXof = universityYearlyCostXof(university, livingCostXof);
  const fits = costXof !== null && costXof <= profile.budgetXof;
  return {
    costXof,
    fullScholarshipOnly: profile.budgetXof === BUDGET_FULL_SCHOLARSHIP,
    kind: "budget",
    needBlind: university.financialAidPolicy === "need_blind",
    overBudgetXof: costXof === null ? 0 : costXof - profile.budgetXof,
    status: fits ? "ok" : "miss",
  };
}
