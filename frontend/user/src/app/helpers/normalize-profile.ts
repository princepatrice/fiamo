import type { LanguageTestKind, StudyLevel } from "@shared/shared-interfaces";
import type {
  ProfileDraft,
  StudentProfile,
  TeachingLanguagePreference,
} from "../app-interfaces";
import { AGE_MAX, AGE_MIN, DEFAULT_AGE } from "../app-settings";
import { AVERAGE_NOT_SAID, BUDGET_NO_LIMIT } from "../constants";

/**
 * Accepted values of the enumerated profile answers.
 */
const LEVELS: readonly StudyLevel[] = ["bachelor", "master", "phd"];
const TEACHING: readonly TeachingLanguagePreference[] = ["any", "en", "fr"];
const CERTIFICATES: readonly LanguageTestKind[] = ["german", "hsk", "tcf_delf"];

/**
 * A blank wizard draft: nothing chosen, default age, no budget limit.
 */
export function emptyProfileDraft(): ProfileDraft {
  return {
    age: DEFAULT_AGE,
    average: AVERAGE_NOT_SAID,
    budgetXof: BUDGET_NO_LIMIT,
    countryCodes: [],
    englishBand: 0,
    fieldIds: [],
    heldCertificates: [],
    level: null,
    teachingLanguage: "any",
    workExperienceYears: 0,
  };
}

/**
 * Rebuilds a profile from stored JSON, keeping only valid answers and
 * filling the rest with defaults, so an old or tampered value never breaks
 * the eligibility engine. Null when there is no valid level.
 */
export function normalizeProfile(raw: unknown): StudentProfile | null {
  if (typeof raw !== "object" || raw === null) {
    return null;
  }
  const value = raw as Partial<Record<keyof StudentProfile, unknown>>;
  const level = LEVELS.find((item) => item === value.level);
  if (!level) {
    return null;
  }
  return {
    ...readNumbers(value),
    ...readLists(value),
    level,
    teachingLanguage: readTeaching(value),
  };
}

/**
 * Clamps an age into the wizard's bounds, defaulting when not a number.
 */
export function clampAge(age: number): number {
  const rounded = Math.round(age);
  return Number.isFinite(rounded)
    ? Math.min(AGE_MAX, Math.max(AGE_MIN, rounded))
    : DEFAULT_AGE;
}

/**
 * The numeric answers, defaulted when missing or not numbers.
 */
function readNumbers(
  value: Partial<Record<keyof StudentProfile, unknown>>,
): Pick<
  StudentProfile,
  "age" | "average" | "budgetXof" | "englishBand" | "workExperienceYears"
> {
  const num = (input: unknown, fallback: number): number =>
    typeof input === "number" && Number.isFinite(input) ? input : fallback;
  return {
    age: clampAge(num(value.age, DEFAULT_AGE)),
    average: num(value.average, AVERAGE_NOT_SAID),
    budgetXof: num(value.budgetXof, BUDGET_NO_LIMIT),
    englishBand: num(value.englishBand, 0),
    workExperienceYears: num(value.workExperienceYears, 0),
  };
}

/**
 * The list answers, keeping only strings and known certificates.
 */
function readLists(
  value: Partial<Record<keyof StudentProfile, unknown>>,
): Pick<StudentProfile, "countryCodes" | "fieldIds" | "heldCertificates"> {
  const strings = (input: unknown): string[] =>
    Array.isArray(input)
      ? input.filter((x): x is string => typeof x === "string")
      : [];
  return {
    countryCodes: strings(value.countryCodes),
    fieldIds: strings(value.fieldIds),
    heldCertificates: CERTIFICATES.filter((kind) =>
      strings(value.heldCertificates).includes(kind),
    ),
  };
}

/**
 * The teaching-language preference, "any" when invalid.
 */
function readTeaching(
  value: Partial<Record<keyof StudentProfile, unknown>>,
): TeachingLanguagePreference {
  return TEACHING.find((item) => item === value.teachingLanguage) ?? "any";
}
