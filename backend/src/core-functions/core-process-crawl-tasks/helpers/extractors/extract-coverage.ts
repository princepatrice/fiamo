import type { CoverageItem } from "../../../../../../shared/shared-interfaces";
import { keywordWindows } from "./keyword-windows";

/**
 * How each coverage item is worded when a scholarship pays for it.
 */
const COVERAGE_PATTERNS: readonly { item: CoverageItem; pattern: RegExp }[] = [
  {
    item: "flight",
    pattern:
      /air ?fare|flight|travel (?:allowance|costs|grant|expenses)|billet d'avion|frais de voyage|reisekosten|机票|国际旅费/,
  },
  {
    item: "health_insurance",
    pattern:
      /health insurance|medical insurance|assurance (?:maladie|santé)|krankenversicherung|医疗保险/,
  },
  {
    item: "housing",
    pattern: /accommodation|housing|logement|unterkunft|住宿/,
  },
  {
    item: "language_course",
    pattern: /language course|cours de langue|sprachkurs|汉语课程/,
  },
  {
    item: "monthly_allowance",
    pattern:
      /monthly (?:stipend|allowance|grant)|allocation mensuelle|monatlich|living allowance|生活费/,
  },
  {
    item: "tuition",
    pattern:
      /tuition (?:fees? )?(?:waiver|covered|exemption)|full tuition|exonération|frais de scolarité|studiengebühren|免学费|学费/,
  },
];

/**
 * Wording of a fully funded scholarship.
 */
const FULL_FUNDING =
  /fully[- ]funded|full scholarship|full[- ]ride|bourse complète|vollstipendium|全额奖学金/;

/**
 * Cues that what follows describes what the scholarship pays for.
 */
const COVERAGE_CUES =
  /cover|includes|including|benefits|scholarship value|prend en charge|couvre|comprend|avantages|leistungen|umfasst|beinhaltet|包括|资助内容/g;

/**
 * Characters read after each coverage cue.
 */
const COVERAGE_WINDOW_LENGTH = 300;

/**
 * What a scholarship pays for, as read from text: the coverage checklist
 * and whether it is explicitly fully funded.
 */
export interface CoverageFacts {
  coverageItems: CoverageItem[];
  fullyFunded: boolean;
}

/**
 * Reads coverage from lower-cased text. With `requireCue` true (a whole
 * page), only text right after a coverage cue counts, so "housing office"
 * in a menu is not taken for a housing benefit; false reads all of the text
 * (a section already known to describe the award).
 */
export function extractCoverage(
  lowerText: string,
  requireCue: boolean,
): CoverageFacts {
  const scope = requireCue
    ? keywordWindows(lowerText, COVERAGE_CUES, COVERAGE_WINDOW_LENGTH).join(" ")
    : lowerText;
  return {
    coverageItems: COVERAGE_PATTERNS.filter(({ pattern }) =>
      pattern.test(scope),
    ).map(({ item }) => item),
    fullyFunded: FULL_FUNDING.test(lowerText),
  };
}
