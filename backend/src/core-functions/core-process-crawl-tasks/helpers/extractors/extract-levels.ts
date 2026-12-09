import type { StudyLevel } from "../../../../../../shared/shared-interfaces";

/**
 * How each study level is named in English, French, German and Chinese.
 * "Promotion" is not used for the doctorate: it means something else in
 * English and French.
 */
const LEVEL_PATTERNS: readonly { level: StudyLevel; pattern: RegExp }[] = [
  {
    level: "bachelor",
    pattern: /bachelor|undergraduate|licence(?![a-z])|premier cycle|本科/,
  },
  {
    level: "master",
    pattern:
      /master|graduate stud|graduate program|maîtrise|deuxième cycle|硕士/,
  },
  {
    level: "phd",
    pattern: /ph\.? ?d|doctora|doctorat|doktorand|promovierende|博士/,
  },
];

/**
 * Lists the study levels a lower-cased page mentions, in bachelor, master,
 * PhD order. Empty when none is named.
 */
export function extractLevels(lowerText: string): StudyLevel[] {
  return LEVEL_PATTERNS.filter(({ pattern }) => pattern.test(lowerText)).map(
    ({ level }) => level,
  );
}
