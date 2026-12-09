import type {
  AgeLimits,
  FundingType,
  StudyLevel,
} from "../../../../../../shared/shared-interfaces";
import { slugify } from "../../../../utils/slugify";
import { getLomeDate } from "../../../helpers/lome-date";
import { detectOpenToTogolese } from "../extractors/detect-open-to-togolese";
import { extractCoverage } from "../extractors/extract-coverage";
import { extractDeadline } from "../extractors/extract-deadline";
import { extractLanguageRequirements } from "../extractors/extract-language-requirements";
import { extractLevels } from "../extractors/extract-levels";
import { extractMonthlyStipend } from "../extractors/extract-monthly-stipend";
import { type LoadedPage, loadPage } from "../extractors/load-page";
import { findApplyLink } from "../extractors/page-links";
import {
  detectApplicantRoute,
  extractAgeLimit,
  extractWorkExperienceYears,
} from "../extractors/scholarship-terms";
import {
  detectFinancialAidPolicy,
  mentionsFeeWaiver,
} from "../extractors/university-traits";
import { createEmptyOutcome } from "./create-empty-outcome";
import {
  contextCountryCode,
  contextUniversityName,
} from "./parse-context-fields";
import type {
  ParseInput,
  ParseOutcome,
  ScholarshipFacts,
  UniversityFacts,
} from "./parse-page";

/**
 * Separator between the university ID and the page slug in a university
 * scholarship's ID: `{universityId}--{pathSlug}`.
 */
const ID_SEPARATOR = "--";

/**
 * Slug used when the page is the site root (empty path).
 */
const ROOT_PAGE_SLUG = "scholarships";

/**
 * Longest page slug kept in the ID.
 */
const MAX_PATH_SLUG_LENGTH = 80;

/**
 * Funding type of an explicitly fully funded award.
 */
const FULL_FUNDING: FundingType = "full";

/**
 * Every study level, used when an age limit names no level.
 */
const ALL_LEVELS: readonly StudyLevel[] = ["bachelor", "master", "phd"];

/**
 * Parses a scholarship or financial-aid page of a university's own site
 * (the `university_scholarship_page` parser). Produces one scholarship tied
 * to the university (ID `{universityId}--{pathSlug}`, funder the
 * university, destination its country) with every fact the page states, and
 * records the page as the university's `scholarshipPageUrl` with any
 * need-blind policy or fee waiver it mentions.
 *
 * @throws Error when the task has no university or country context.
 */
export function parseUniversityScholarship(input: ParseInput): ParseOutcome {
  const { task } = input;
  const countryCode = requireCountryCode(input);
  const page = loadPage(input.body);
  const scholarship: ScholarshipFacts = {
    ...identityFacts(page, input, countryCode),
    ...awardFacts(page, countryCode),
    ...eligibilityFacts(page.lowerText),
    ...applicationFacts(page, task.url),
  };
  return {
    ...createEmptyOutcome(),
    scholarships: [scholarship],
    university: universityFacts(page.lowerText, task.url),
  };
}

/**
 * The task university's country code.
 *
 * @throws Error naming the task when it has no university or no country.
 */
function requireCountryCode(input: ParseInput): string {
  const countryCode = contextCountryCode(input.context);
  if (input.task.universityId === null || countryCode === null) {
    throw new Error(
      `[requireCountryCode] no university context for task ${input.task.id}`,
    );
  }
  return countryCode;
}

/**
 * ID, name, funder, university and country of the scholarship.
 */
function identityFacts(
  page: LoadedPage,
  input: ParseInput,
  countryCode: string,
): ScholarshipFacts {
  const universityId = input.task.universityId ?? "";
  const pathSlug =
    slugify(new URL(input.task.url).pathname, MAX_PATH_SLUG_LENGTH) ||
    ROOT_PAGE_SLUG;
  const funder = contextUniversityName(input.context);
  return {
    destinationCountryCodes: [countryCode],
    ...(funder === "" ? {} : { funder }),
    id: `${universityId}${ID_SEPARATOR}${pathSlug}`,
    ...(page.title === "" ? {} : { name: { fr: page.title } }),
    sourceUrl: input.task.url,
    universityIds: [universityId],
  };
}

/**
 * Coverage, full funding and monthly stipend.
 */
function awardFacts(
  page: LoadedPage,
  countryCode: string,
): Partial<ScholarshipFacts> {
  const coverage = extractCoverage(page.lowerText, true);
  const monthlyStipend = extractMonthlyStipend(page.lowerText, countryCode);
  return {
    ...(coverage.coverageItems.length > 0
      ? { coverageItems: coverage.coverageItems }
      : {}),
    ...(coverage.fullyFunded ? { fundingType: FULL_FUNDING } : {}),
    ...(monthlyStipend === null ? {} : { monthlyStipend }),
  };
}

/**
 * Levels, language, age and work-experience requirements, and whether
 * Togolese students may apply.
 */
function eligibilityFacts(lowerText: string): Partial<ScholarshipFacts> {
  const levels = extractLevels(lowerText);
  const languageRequirements = extractLanguageRequirements(lowerText);
  const age = extractAgeLimit(lowerText);
  const workExperienceYears = extractWorkExperienceYears(lowerText);
  const openToTogolese = detectOpenToTogolese(lowerText);
  return {
    ...(age === null ? {} : { ageLimits: ageLimitsFor(levels, age) }),
    ...(languageRequirements.length > 0 ? { languageRequirements } : {}),
    ...(levels.length > 0 ? { levels } : {}),
    ...(openToTogolese === null ? {} : { openToTogolese }),
    ...(workExperienceYears === null ? {} : { workExperienceYears }),
  };
}

/**
 * Deadline, application link and applicant route.
 */
function applicationFacts(
  page: LoadedPage,
  url: string,
): Partial<ScholarshipFacts> {
  const deadline = extractDeadline(page.text, {
    requireCue: true,
    today: getLomeDate(),
  });
  const applicationUrl = findApplyLink(page.$, url);
  const applicantRoute = detectApplicantRoute(page.lowerText);
  return {
    ...(applicantRoute === null ? {} : { applicantRoute }),
    ...(applicationUrl === null ? {} : { applicationUrl }),
    ...(deadline === null ? {} : { deadline }),
  };
}

/**
 * The page as the university's scholarship page, with any aid policy or
 * fee waiver it states.
 */
function universityFacts(lowerText: string, url: string): UniversityFacts {
  const financialAidPolicy = detectFinancialAidPolicy(lowerText);
  return {
    ...(mentionsFeeWaiver(lowerText) ? { feeWaiverPossible: true } : {}),
    ...(financialAidPolicy === null ? {} : { financialAidPolicy }),
    scholarshipPageUrl: url,
  };
}

/**
 * The same age limit for each stated level, or for every level when the
 * page names none (the limit then applies to the award as a whole).
 */
function ageLimitsFor(levels: readonly StudyLevel[], age: number): AgeLimits {
  const covered = levels.length === 0 ? ALL_LEVELS : levels;
  return Object.fromEntries(covered.map((level) => [level, age]));
}
