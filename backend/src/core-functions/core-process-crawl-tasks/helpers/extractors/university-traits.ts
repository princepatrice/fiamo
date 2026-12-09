import type {
  ApplicationPlatform,
  FinancialAidPolicy,
} from "../../../../../../shared/shared-interfaces";
import { keywordWindows } from "./keyword-windows";

/**
 * Wording addressed to international applicants. Its presence on an
 * admissions page is what sets `acceptsInternationalStudents`.
 */
const INTERNATIONAL_WORDING =
  /international (?:students?|applicants?|admissions?)|étudiants? (?:internationaux|étrangers)|candidats? internationaux|internationale (?:studierende|bewerber)|internationale studieninteressierte|留学生|国际学生/;

/**
 * Cues for need-based admission policies, read with the text after them.
 */
const NEED_POLICY_CUES = /need[- ]blind|need[- ]aware/g;

/**
 * Characters around a need-policy cue that must mention international
 * students for the policy to apply to them.
 */
const NEED_POLICY_WINDOW_LENGTH = 200;

/**
 * International-student mention inside a need-policy window.
 */
const INTERNATIONAL_MENTION = /international/;

/**
 * Need-blind cue.
 */
const NEED_BLIND = /need[- ]blind/;

/**
 * Registry of the FinancialAidPolicy values this module can detect.
 */
const AID_POLICY = {
  needAware: "need_aware",
  needBlind: "need_blind",
} as const satisfies Record<string, FinancialAidPolicy>;

/**
 * How each application platform is named. Order carries meaning: the first
 * match wins, most specific first.
 */
const PLATFORM_PATTERNS: readonly {
  pattern: RegExp;
  platform: ApplicationPlatform;
}[] = [
  { pattern: /uni-assist/, platform: "uni_assist" },
  { pattern: /common app(?:lication)?(?![a-z])/, platform: "common_app" },
  { pattern: /études en france|campus france/, platform: "campus_france" },
  {
    pattern: /studyinchina\.csc\.edu\.cn|csc (?:online )?portal|cscportal/,
    platform: "csc_portal",
  },
];

/**
 * Germany's preparatory year for holders of a foreign school certificate.
 */
const PREPARATORY_YEAR = /studienkolleg|feststellungsprüfung/;

/**
 * Wording that a fee waiver or exemption exists.
 */
const FEE_WAIVER =
  /fee waiver|tuition waiver|exonération|exemption (?:of|from) (?:tuition|fees)|gebührenbefreiung|befreiung von (?:den )?studiengebühren|学费减免/;

/**
 * How each language of instruction (ISO 639-1) is stated on a page.
 */
const INSTRUCTION_LANGUAGE_PATTERNS: readonly {
  language: string;
  pattern: RegExp;
}[] = [
  {
    language: "de",
    pattern: /taught in german|deutschsprachig|unterrichtssprache:? deutsch/,
  },
  {
    language: "en",
    pattern:
      /taught (?:entirely )?in english|english[- ]taught|programmes? in english|英文授课/,
  },
  {
    language: "fr",
    pattern: /enseignée?s? en français|cours en français|taught in french/,
  },
  {
    language: "zh",
    pattern: /taught in (?:chinese|mandarin)|中文授课|汉语授课/,
  },
];

/**
 * True when the page addresses international applicants.
 */
export function mentionsInternationalStudents(lowerText: string): boolean {
  return INTERNATIONAL_WORDING.test(lowerText);
}

/**
 * Detects a need-blind or need-aware policy stated for international
 * students, or null when the page states neither.
 */
export function detectFinancialAidPolicy(
  lowerText: string,
): FinancialAidPolicy | null {
  const window = keywordWindows(
    lowerText,
    NEED_POLICY_CUES,
    NEED_POLICY_WINDOW_LENGTH,
  ).find((text) => INTERNATIONAL_MENTION.test(text));
  if (window === undefined) return null;
  return NEED_BLIND.test(window) ? AID_POLICY.needBlind : AID_POLICY.needAware;
}

/**
 * Detects the application platform a page names, or null.
 */
export function detectApplicationPlatform(
  lowerText: string,
): ApplicationPlatform | null {
  return (
    PLATFORM_PATTERNS.find(({ pattern }) => pattern.test(lowerText))
      ?.platform ?? null
  );
}

/**
 * True when the page mentions Germany's Studienkolleg.
 */
export function mentionsPreparatoryYear(lowerText: string): boolean {
  return PREPARATORY_YEAR.test(lowerText);
}

/**
 * True when the page mentions a fee waiver or exemption.
 */
export function mentionsFeeWaiver(lowerText: string): boolean {
  return FEE_WAIVER.test(lowerText);
}

/**
 * Languages of instruction the page states explicitly. Empty when none.
 */
export function detectLanguagesOfInstruction(lowerText: string): string[] {
  return INSTRUCTION_LANGUAGE_PATTERNS.filter(({ pattern }) =>
    pattern.test(lowerText),
  ).map(({ language }) => language);
}
