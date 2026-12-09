import type {
  LanguageRequirement,
  StudyLevel,
} from "@shared/shared-interfaces";
import type { Criterion, StudentProfile } from "../../../app-interfaces";
import { meetsAnyRequirement } from "./language-check";

/**
 * The study-level criterion shared by scholarships and universities: met
 * when the listing offers the level the student wants, otherwise not
 * meetable.
 */
export function levelCriterion(
  levels: StudyLevel[],
  wanted: StudyLevel,
): Criterion {
  return {
    kind: "level",
    levels,
    status: levels.includes(wanted) ? "ok" : "no",
  };
}

/**
 * The language-test criterion, or null when the listing asks for no test.
 * A missing test is `miss`: the student can still take it.
 */
export function languageCriterion(
  requirements: LanguageRequirement[],
  profile: StudentProfile,
): Criterion | null {
  if (!requirements.length) {
    return null;
  }
  const met = meetsAnyRequirement(requirements, profile);
  return { kind: "language", requirements, status: met ? "ok" : "miss" };
}
