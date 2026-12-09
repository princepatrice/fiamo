import type { ApplicationPlatform } from "../../../../../../shared/shared-interfaces";
import { COUNTRY_CODES } from "../../../../constants";
import { extractAdmissionSections } from "../extractors/extract-admission-sections";
import { extractApplicationFee } from "../extractors/extract-application-fee";
import { extractLanguageRequirements } from "../extractors/extract-language-requirements";
import { extractLevels } from "../extractors/extract-levels";
import { extractTuitionRange } from "../extractors/extract-tuition-range";
import { type LoadedPage, loadPage } from "../extractors/load-page";
import {
  detectApplicationPlatform,
  detectFinancialAidPolicy,
  detectLanguagesOfInstruction,
  mentionsFeeWaiver,
  mentionsInternationalStudents,
  mentionsPreparatoryYear,
} from "../extractors/university-traits";
import { createEmptyOutcome } from "./create-empty-outcome";
import { contextCountryCode } from "./parse-context-fields";
import type { ParseInput, ParseOutcome, UniversityFacts } from "./parse-page";

/**
 * Études en France is mandatory for every Togolese applicant to France, so
 * a page naming another platform there is not taken as the route.
 */
const FRANCE_PLATFORM: ApplicationPlatform = "campus_france";

/**
 * Parses a university's international-admissions page (the
 * `university_admissions_page` parser) into university facts. The page
 * becomes `internationalAdmissionsUrl`, and `acceptsInternationalStudents`
 * is set true, only when it addresses international applicants. Also read:
 * language requirements, levels, languages of instruction, yearly tuition,
 * application fee, platform, need-blind policy, Studienkolleg (Germany),
 * fee waivers, and the eligibility, application-steps and documents
 * sections copied word for word (extractAdmissionSections). Absent facts
 * are left out, never defaulted.
 */
export function parseUniversityAdmissions(input: ParseInput): ParseOutcome {
  const page = loadPage(input.body);
  const countryCode = contextCountryCode(input.context);
  const university: UniversityFacts = {
    ...internationalFacts(page, input.task.url),
    ...requirementFacts(page.lowerText),
    ...costFacts(page.lowerText, countryCode),
    ...policyFacts(page.lowerText, countryCode),
    ...extractAdmissionSections(page.$, input.task.url),
  };
  return { ...createEmptyOutcome(), university };
}

/**
 * Marks the page as the international admissions page when it addresses
 * international applicants.
 */
function internationalFacts(page: LoadedPage, url: string): UniversityFacts {
  if (!mentionsInternationalStudents(page.lowerText)) return {};
  return {
    acceptsInternationalStudents: true,
    internationalAdmissionsUrl: url,
    sourceUrl: url,
  };
}

/**
 * Language tests, levels and languages of instruction the page states.
 */
function requirementFacts(lowerText: string): UniversityFacts {
  const languageRequirements = extractLanguageRequirements(lowerText);
  const levels = extractLevels(lowerText);
  const languagesOfInstruction = detectLanguagesOfInstruction(lowerText);
  return {
    ...(languageRequirements.length > 0 ? { languageRequirements } : {}),
    ...(languagesOfInstruction.length > 0 ? { languagesOfInstruction } : {}),
    ...(levels.length > 0 ? { levels } : {}),
  };
}

/**
 * Yearly tuition range and application fee the page states.
 */
function costFacts(
  lowerText: string,
  countryCode: string | null,
): UniversityFacts {
  const tuitionRange = extractTuitionRange(lowerText, countryCode);
  const fee = extractApplicationFee(lowerText, countryCode);
  return {
    ...(fee === null
      ? {}
      : { applicationFee: fee.fee, applicationFeeKnown: fee.known }),
    ...(tuitionRange === null ? {} : { tuitionRange }),
  };
}

/**
 * Platform, need-based aid policy, Studienkolleg and fee waiver.
 */
function policyFacts(
  lowerText: string,
  countryCode: string | null,
): UniversityFacts {
  const detected = detectApplicationPlatform(lowerText);
  const applicationPlatform =
    countryCode === COUNTRY_CODES.france ? FRANCE_PLATFORM : detected;
  const financialAidPolicy = detectFinancialAidPolicy(lowerText);
  const preparatory =
    countryCode === COUNTRY_CODES.germany && mentionsPreparatoryYear(lowerText);
  return {
    ...(applicationPlatform === null ? {} : { applicationPlatform }),
    ...(mentionsFeeWaiver(lowerText) ? { feeWaiverPossible: true } : {}),
    ...(financialAidPolicy === null ? {} : { financialAidPolicy }),
    ...(preparatory ? { preparatoryYearForBac: true } : {}),
  };
}
