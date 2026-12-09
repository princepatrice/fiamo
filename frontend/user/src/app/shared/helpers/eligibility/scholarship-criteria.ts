import type { ScholarshipSummary } from "@shared/shared-interfaces";
import type { Criterion, StudentProfile } from "../../../app-interfaces";
import { AVERAGE_NOT_SAID, BUDGET_FULL_SCHOLARSHIP } from "../../../constants";
import { languageCriterion, levelCriterion } from "./common-criteria";

/**
 * Checks a scholarship's structured criteria against the profile, in display
 * order: level, open to Togolese, age, average, experience, language test,
 * and full funding when the student needs a full scholarship. Criteria the
 * listing does not set are left out.
 */
export function scholarshipCriteria(
  scholarship: ScholarshipSummary,
  profile: StudentProfile,
): Criterion[] {
  const optional = [
    ageCriterion(scholarship, profile),
    averageCriterion(scholarship, profile),
    experienceCriterion(scholarship, profile),
    languageCriterion(scholarship.languageRequirements, profile),
    fundingCriterion(scholarship, profile),
  ];
  return [
    levelCriterion(scholarship.levels, profile.level),
    togoleseCriterion(scholarship),
    ...optional.filter((criterion): criterion is Criterion => !!criterion),
  ];
}

/**
 * "Open to Togolese": yes is met, no cannot be met, to_verify is a `miss`
 * the student must confirm on the official site.
 */
function togoleseCriterion(scholarship: ScholarshipSummary): Criterion {
  const value = scholarship.openToTogolese;
  const status = value === "yes" ? "ok" : value === "no" ? "no" : "miss";
  return { kind: "togolese", openToTogolese: value, status };
}

/**
 * Age limit for the student's level; being older cannot be fixed.
 */
function ageCriterion(
  scholarship: ScholarshipSummary,
  profile: StudentProfile,
): Criterion | null {
  const maxAge = scholarship.ageLimits[profile.level];
  if (maxAge === undefined) {
    return null;
  }
  return { kind: "age", maxAge, status: profile.age <= maxAge ? "ok" : "no" };
}

/**
 * Minimum average out of 20; an unsaid average is a `miss` to confirm.
 */
function averageCriterion(
  scholarship: ScholarshipSummary,
  profile: StudentProfile,
): Criterion | null {
  const minimum = scholarship.minimumAverage;
  if (minimum === null) {
    return null;
  }
  const status =
    profile.average === AVERAGE_NOT_SAID
      ? "miss"
      : profile.average >= minimum
        ? "ok"
        : "no";
  return { kind: "average", minimum, status };
}

/**
 * Required years of work experience; missing years can still be gained.
 */
function experienceCriterion(
  scholarship: ScholarshipSummary,
  profile: StudentProfile,
): Criterion | null {
  const years = scholarship.workExperienceYears;
  if (!years) {
    return null;
  }
  const status = profile.workExperienceYears >= years ? "ok" : "miss";
  return { kind: "workExperience", status, years };
}

/**
 * Full funding, checked only when the student needs a full scholarship.
 */
function fundingCriterion(
  scholarship: ScholarshipSummary,
  profile: StudentProfile,
): Criterion | null {
  if (profile.budgetXof !== BUDGET_FULL_SCHOLARSHIP) {
    return null;
  }
  const status = scholarship.fundingType === "full" ? "ok" : "miss";
  return { fundingType: scholarship.fundingType, kind: "fullFunding", status };
}
