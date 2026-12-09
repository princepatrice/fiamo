import type {
  LanguageRequirement,
  LanguageTestKind,
} from "../../../../../../shared/shared-interfaces";

/**
 * Lowest IELTS band accepted as a real requirement.
 */
const IELTS_MIN_BAND = 4;

/**
 * Highest IELTS band (the top of the scale).
 */
const IELTS_MAX_BAND = 9;

/**
 * The only test whose minimum is a number (a band) rather than a level.
 */
const IELTS_KIND: LanguageTestKind = "ielts";

/**
 * How each language test is recognized in lower-cased text, and which
 * capture holds its minimum: an IELTS band, a CEFR level (French certificate
 * or German), or an HSK level. The order is the order results are returned
 * in and carries no other meaning.
 */
const LANGUAGE_PATTERNS: readonly {
  kind: LanguageTestKind;
  pattern: RegExp;
}[] = [
  { kind: "ielts", pattern: /ielts[^0-9]{0,40}?(\d(?:[.,]\d)?)/ },
  {
    kind: "tcf_delf",
    pattern:
      /(?:tcf|tef|delf|dalf)[^.;]{0,40}?(?<![a-z0-9])([abc][12])(?![0-9])/,
  },
  {
    kind: "german",
    pattern:
      /(?:deutsch|german|goethe|testdaf|telc)[^.;]{0,40}?(?<![a-z0-9])([abc][12])(?![0-9])/,
  },
  { kind: "hsk", pattern: /hsk[^0-9]{0,12}([1-9])(?![0-9])/ },
];

/**
 * Extracts structured language requirements from lower-cased page text:
 * at most one per test kind, the first mention found. IELTS bands outside
 * 4–9 are discarded as noise; CEFR levels are returned upper-cased ("B2").
 * TOEFL and Duolingo scores are not converted to IELTS bands (the contract
 * only allows a band the source itself states). Empty when none is found.
 */
export function extractLanguageRequirements(
  lowerText: string,
): LanguageRequirement[] {
  return LANGUAGE_PATTERNS.flatMap(({ kind, pattern }) => {
    const minimum = normalizeMinimum(kind, pattern.exec(lowerText)?.[1]);
    return minimum === null ? [] : [{ kind, minimum }];
  });
}

/**
 * Normalizes a captured minimum, or returns null when it is absent or out
 * of range.
 */
function normalizeMinimum(
  kind: LanguageTestKind,
  raw: string | undefined,
): string | null {
  if (raw === undefined) return null;
  if (kind !== IELTS_KIND) return raw.toUpperCase();
  const band = Number(raw.replace(",", "."));
  return band >= IELTS_MIN_BAND && band <= IELTS_MAX_BAND ? String(band) : null;
}
