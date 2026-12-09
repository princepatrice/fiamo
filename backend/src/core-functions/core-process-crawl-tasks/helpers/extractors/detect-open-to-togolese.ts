import type { OpenToTogolese } from "../../../../../../shared/shared-interfaces";

/**
 * Explicit wording that Togolese students may apply: open to all
 * nationalities or to international students, or naming Africa or Togo.
 * This list is the product rule for "yes"; nothing weaker counts.
 */
const OPEN_WORDING =
  /all nationalities|any nationality|toutes (?:les )?nationalités|alle nationalitäten|international students|international applicants|étudiants? internationaux|étudiants? étrangers|internationale studierende|africa|afrique|afrika|togo|非洲|多哥|国际学生|留学生/;

/**
 * Explicit wording that excludes foreign students (citizens or residents
 * only, EU only, not open to international students).
 */
const EXCLUDED_WORDING =
  /(?:canadian|u\.s\.|us|american|french|german|chinese|eu|eea) (?:citizens|nationals) only|only (?:open to )?(?:canadian|u\.s\.|american|french|german|chinese) (?:citizens|nationals|residents)|citizens (?:or|and) permanent residents only|must be a (?:canadian|u\.s\.|us) citizen|not open to international students|réservée? aux (?:ressortissants|étudiants) (?:français|canadiens|européens)|nur für deutsche staatsangehörige/;

/**
 * Registry of the OpenToTogolese outcomes this detector returns.
 */
const VERDICT = {
  ambiguous: "to_verify",
  excluded: "no",
  open: "yes",
} as const satisfies Record<string, OpenToTogolese>;

/**
 * Decides whether a scholarship page is open to Togolese students:
 * "yes" only for explicit open wording, "no" only for explicit exclusion,
 * "to_verify" when the page says both. Returns null when it says neither,
 * meaning "not determined here": the field is then left as stored (default
 * "to_verify"), so a determined value from another page is not overwritten.
 */
export function detectOpenToTogolese(lowerText: string): OpenToTogolese | null {
  const open = OPEN_WORDING.test(lowerText);
  const excluded = EXCLUDED_WORDING.test(lowerText);
  if (open && excluded) return VERDICT.ambiguous;
  if (excluded) return VERDICT.excluded;
  return open ? VERDICT.open : null;
}
