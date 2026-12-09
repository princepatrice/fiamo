import type {
  LanguageRequirement,
  LanguageTestKind,
} from "@shared/shared-interfaces";
import type { StudentProfile } from "../../../app-interfaces";

/**
 * CEFR levels in increasing order; the index is the level's rank.
 */
const CEFR_ORDER = ["A1", "A2", "B1", "B2", "C1", "C2"];

/**
 * The level each "already held" wizard choice stands for: TCF/DELF B2+,
 * German B1+, HSK 4+. A requirement above it is not met.
 */
const HELD_THRESHOLDS: Record<Exclude<LanguageTestKind, "ielts">, string> = {
  german: "B1",
  hsk: "4",
  tcf_delf: "B2",
};

/**
 * Teaching language implied by each test family, used by the match score.
 */
const TEST_LANGUAGE: Record<LanguageTestKind, string> = {
  german: "de",
  hsk: "zh",
  ielts: "en",
  tcf_delf: "fr",
};

/**
 * True when the profile satisfies one language requirement: the English
 * band for IELTS, otherwise a held certificate at or above the minimum.
 * An unreadable minimum is treated as not met.
 */
export function meetsRequirement(
  requirement: LanguageRequirement,
  profile: Pick<StudentProfile, "englishBand" | "heldCertificates">,
): boolean {
  if (requirement.kind === "ielts") {
    return profile.englishBand >= Number(requirement.minimum);
  }
  if (!profile.heldCertificates.includes(requirement.kind)) {
    return false;
  }
  const needed = rankOf(requirement.kind, requirement.minimum);
  const held = rankOf(requirement.kind, HELD_THRESHOLDS[requirement.kind]);
  return needed >= 0 && needed <= held;
}

/**
 * True when there is no requirement or when any one is met. A listing's
 * requirements are read as accepted alternatives (IELTS 6.5 or TCF B2),
 * since the contract stores equivalent tests side by side.
 */
export function meetsAnyRequirement(
  requirements: LanguageRequirement[],
  profile: Pick<StudentProfile, "englishBand" | "heldCertificates">,
): boolean {
  return (
    !requirements.length ||
    requirements.some((requirement) => meetsRequirement(requirement, profile))
  );
}

/**
 * Teaching languages implied by a listing's tests ("en" for IELTS…).
 */
export function requirementLanguages(
  requirements: LanguageRequirement[],
): string[] {
  return requirements.map((requirement) => TEST_LANGUAGE[requirement.kind]);
}

/**
 * Rank of a minimum in its scale: the HSK number, or the CEFR index (-1
 * when unreadable).
 */
function rankOf(kind: LanguageTestKind, value: string): number {
  if (kind === "hsk") {
    return Number(value);
  }
  return CEFR_ORDER.indexOf(value.trim().toUpperCase());
}
