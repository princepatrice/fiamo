import type {
  ScholarshipSummary,
  UniversitySummary,
} from "@shared/shared-interfaces";
import type { StudentProfile } from "../../../app-interfaces";
import { BUDGET_FULL_SCHOLARSHIP } from "../../../constants";
import { isDeadlinePassed } from "../dates/deadline";
import { requirementLanguages } from "./language-check";
import { scholarshipCriteria } from "./scholarship-criteria";
import { universityCriteria } from "./university-criteria";
import { countMisses, verdictOf } from "./verdict";

/**
 * Weights of the match score, out of 100, ported from the approved
 * prototype: a base, then field, country, language and funding fit, minus a
 * penalty per missing item. A university's fields are unknown in the
 * catalogue (UniversitySummary has no fields), so it gets a neutral share
 * when the student picked fields.
 */
const WEIGHTS = {
  anyFieldScholarship: 22,
  base: 35,
  country: 20,
  field: 25,
  funding: 10,
  language: 10,
  languageMismatch: 2,
  missPenalty: 8,
  universityField: 30,
  universityFieldUnknown: 20,
  universityLanguage: 15,
  universityLanguageMismatch: 3,
} as const;

/**
 * Match score of a scholarship (0-100), or null when it must never be
 * recommended: deadline passed, or a criterion that cannot be met.
 */
export function scholarshipMatch(
  scholarship: ScholarshipSummary,
  profile: StudentProfile,
  today: Date,
): number | null {
  if (isDeadlinePassed(scholarship.deadline, today)) {
    return null;
  }
  const criteria = scholarshipCriteria(scholarship, profile);
  if (verdictOf(criteria) === "no") {
    return null;
  }
  const score =
    WEIGHTS.base +
    scholarshipFieldScore(scholarship, profile) +
    countryScore(scholarship.destinationCountryCodes, profile) +
    scholarshipLanguageScore(scholarship, profile) +
    fundingScore(scholarship, profile);
  return Math.max(0, score - WEIGHTS.missPenalty * countMisses(criteria));
}

/**
 * Match score of a university (0-100), or null when a criterion cannot be
 * met. `livingCostXof` is its country's yearly living cost.
 */
export function universityMatch(
  university: UniversitySummary,
  profile: StudentProfile,
  livingCostXof: number,
): number | null {
  const criteria = universityCriteria(university, profile, livingCostXof);
  if (verdictOf(criteria) === "no") {
    return null;
  }
  const score =
    WEIGHTS.base +
    (profile.fieldIds.length
      ? WEIGHTS.universityFieldUnknown
      : WEIGHTS.universityField) +
    countryScore([university.countryCode], profile) +
    universityLanguageScore(university, profile);
  return Math.max(0, score - WEIGHTS.missPenalty * countMisses(criteria));
}

/**
 * Field fit: full when the student has no preference or a field matches;
 * an "all fields" scholarship (no field ids) scores slightly less.
 */
function scholarshipFieldScore(
  scholarship: ScholarshipSummary,
  profile: StudentProfile,
): number {
  if (!profile.fieldIds.length) {
    return WEIGHTS.field;
  }
  if (!scholarship.fieldOfStudyIds.length) {
    return WEIGHTS.anyFieldScholarship;
  }
  const overlap = scholarship.fieldOfStudyIds.some((id) =>
    profile.fieldIds.includes(id),
  );
  return overlap ? WEIGHTS.field : 0;
}

/**
 * Country fit: full when the student has no preference or a country
 * matches.
 */
function countryScore(codes: string[], profile: StudentProfile): number {
  const fits =
    !profile.countryCodes.length ||
    codes.some((code) => profile.countryCodes.includes(code));
  return fits ? WEIGHTS.country : 0;
}

/**
 * Language fit of a scholarship, inferred from its tests; a scholarship
 * with no test fits any preference.
 */
function scholarshipLanguageScore(
  scholarship: ScholarshipSummary,
  profile: StudentProfile,
): number {
  const languages = requirementLanguages(scholarship.languageRequirements);
  const fits =
    profile.teachingLanguage === "any" ||
    !languages.length ||
    languages.includes(profile.teachingLanguage);
  return fits ? WEIGHTS.language : WEIGHTS.languageMismatch;
}

/**
 * Funding fit: only a student who needs a full scholarship loses points on
 * a partial one.
 */
function fundingScore(
  scholarship: ScholarshipSummary,
  profile: StudentProfile,
): number {
  const fits =
    profile.budgetXof !== BUDGET_FULL_SCHOLARSHIP ||
    scholarship.fundingType === "full";
  return fits ? WEIGHTS.funding : 0;
}

/**
 * Language fit of a university from its languages of instruction.
 */
function universityLanguageScore(
  university: UniversitySummary,
  profile: StudentProfile,
): number {
  const fits =
    profile.teachingLanguage === "any" ||
    university.languagesOfInstruction.includes(profile.teachingLanguage);
  return fits ? WEIGHTS.universityLanguage : WEIGHTS.universityLanguageMismatch;
}
