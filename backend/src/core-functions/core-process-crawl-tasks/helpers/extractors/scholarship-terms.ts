import type { ApplicantRoute } from "../../../../../../shared/shared-interfaces";

/**
 * "under 30 years", "younger than 35", "moins de 30 ans": the stated number
 * is excluded, so the stored maximum age is one less (AgeLimits contract).
 */
const EXCLUSIVE_AGE =
  /(?:under|younger than|below|less than|moins de|unter|jünger als)\s(\d{2})\s?(?:years|ans|jahre|岁)/;

/**
 * "not older than 35", "maximum age of 29", "35 ans maximum": the stated
 * number is itself allowed.
 */
const INCLUSIVE_AGE =
  /(?:not older than|no older than|maximum age(?: of)?|age limit(?: of)?|at most|höchstens|nicht älter als|不超过)\s(\d{2})|(\d{2}) ans (?:maximum|au plus)/;

/**
 * Smallest plausible age limit.
 */
const MIN_AGE_LIMIT = 16;

/**
 * Largest plausible age limit.
 */
const MAX_AGE_LIMIT = 60;

/**
 * Smallest plausible work-experience requirement, in years.
 */
const MIN_WORK_EXPERIENCE_YEARS = 1;

/**
 * "2 years of professional experience", "2 ans d'expérience",
 * "2 Jahre Berufserfahrung".
 */
const WORK_EXPERIENCE =
  /(\d{1,2})\+?\s?(?:years?|ans|jahre)\s(?:of\s)?(?:relevant |professional |work )?(?:professional |work )?(?:experience|d'expérience|expérience|berufserfahrung)/;

/**
 * Plausible upper bound of required work experience, in years.
 */
const MAX_WORK_EXPERIENCE_YEARS = 15;

/**
 * Wording that the host university applies or nominates on the student's
 * behalf (Eiffel, CSC Type B).
 */
const VIA_UNIVERSITY =
  /nominated by|nomination by (?:the|your) (?:host )?university|via (?:the|your) (?:host )?university|candidature (?:est )?(?:déposée|présentée) par l'(?:établissement|université)|établissement d'accueil présente/;

/**
 * Wording that the award is granted with admission, without a separate
 * application.
 */
const AUTOMATIC =
  /automatically considered|considered automatically|no separate application|automatiquement (?:considéré|pris en compte)|sans candidature séparée/;

/**
 * Registry of the ApplicantRoute values this module can detect. "self" is
 * never detected: it is the default when nothing is said.
 */
const ROUTE = {
  automatic: "automatic_on_admission",
  viaUniversity: "via_university",
} as const satisfies Record<string, ApplicantRoute>;

/**
 * Extracts the maximum age at application from lower-cased text, or null
 * when the text states none ("under 30" → 29).
 */
export function extractAgeLimit(lowerText: string): number | null {
  const exclusive = EXCLUSIVE_AGE.exec(lowerText)?.[1];
  const inclusive = INCLUSIVE_AGE.exec(lowerText);
  const age =
    exclusive !== undefined
      ? Number(exclusive) - 1
      : Number(inclusive?.[1] ?? inclusive?.[2] ?? Number.NaN);
  return age >= MIN_AGE_LIMIT && age <= MAX_AGE_LIMIT ? age : null;
}

/**
 * Extracts the years of work experience required, or null when the text
 * states none (null means unknown, not zero).
 */
export function extractWorkExperienceYears(lowerText: string): number | null {
  const years = Number(WORK_EXPERIENCE.exec(lowerText)?.[1] ?? Number.NaN);
  return years >= MIN_WORK_EXPERIENCE_YEARS &&
    years <= MAX_WORK_EXPERIENCE_YEARS
    ? years
    : null;
}

/**
 * Detects how a student obtains the award, or null when the text does not
 * say (the stored default "self" then stands, flagged in missingFields).
 */
export function detectApplicantRoute(lowerText: string): ApplicantRoute | null {
  if (VIA_UNIVERSITY.test(lowerText)) return ROUTE.viaUniversity;
  return AUTOMATIC.test(lowerText) ? ROUTE.automatic : null;
}
