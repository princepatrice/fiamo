import type {
  DiscoveryPublicationRule,
  LocalizedText,
  Scholarship,
  University,
} from "../../../../../../shared/shared-interfaces";
import { COUNTRY_CODES } from "../../../../constants";

/**
 * The fields a scraped listing must have before it is published (product
 * decision): a scholarship needs a deadline, a level and an official
 * application URL; a university needs a city, its website, an international
 * admissions URL and `acceptsInternationalStudents` true.
 */
const PUBLICATION_RULE: DiscoveryPublicationRule = {
  scholarship: ["applicationUrl", "deadline", "levels"],
  university: [
    "acceptsInternationalStudents",
    "city",
    "internationalAdmissionsUrl",
    "websiteUrl",
  ],
};

/**
 * Outcome of a publication check: the fields still unknown, and whether the
 * required ones are all present.
 */
interface PublicationVerdict {
  missingFields: string[];
  publishable: boolean;
}

/**
 * Tells whether one field still holds its "unknown" placeholder.
 */
type MissingCheck<T> = (listing: T) => boolean;

/**
 * For each University field extraction may leave unknown, how to tell. The
 * placeholders are those written by applyUniversityFacts for a new scraped
 * university: false booleans and "direct" mean "not determined" because the
 * extractors only ever set true and never detect "direct".
 */
const UNIVERSITY_CHECKS: Partial<
  Record<keyof University, MissingCheck<University>>
> = {
  acceptsInternationalStudents: (u) => !u.acceptsInternationalStudents,
  admissionRequirements: (u) => isEmptyText(u.admissionRequirements),
  applicationFee: (u) => !u.applicationFeeKnown,
  applicationPlatform: (u) => u.applicationPlatform === "direct",
  city: (u) => u.city.trim() === "",
  description: (u) => isEmptyText(u.description),
  estimatedTuitionXofPerYear: (u) => u.estimatedTuitionXofPerYear === null,
  feeWaiverPossible: (u) => !u.feeWaiverPossible,
  financialAidPolicy: (u) => u.financialAidPolicy === "unknown",
  institutionType: (u) => u.institutionType === "unknown",
  internationalAdmissionsUrl: (u) => u.internationalAdmissionsUrl === null,
  languageRequirements: (u) => u.languageRequirements.length === 0,
  languagesOfInstruction: (u) => u.languagesOfInstruction.length === 0,
  levels: (u) => u.levels.length === 0,
  preparatoryYearForBac: (u) =>
    u.countryCode === COUNTRY_CODES.germany && !u.preparatoryYearForBac,
  scholarshipPageUrl: (u) => u.scholarshipPageUrl === null,
  tuitionRange: (u) =>
    u.tuitionRange.min === undefined && u.tuitionRange.max === undefined,
  websiteUrl: (u) => u.websiteUrl.trim() === "",
};

/**
 * For each Scholarship field extraction may leave unknown, how to tell.
 * "self" and "partial" are the stored defaults and are never detected, so
 * they mean "not determined"; 0 work experience likewise (the contract has
 * no unknown value for these fields).
 */
const SCHOLARSHIP_CHECKS: Partial<
  Record<keyof Scholarship, MissingCheck<Scholarship>>
> = {
  ageLimits: (s) => Object.keys(s.ageLimits).length === 0,
  amount: (s) => s.amount === undefined || isEmptyText(s.amount),
  applicantRoute: (s) => s.applicantRoute === "self",
  applicationSteps: (s) => s.applicationSteps.length === 0,
  applicationUrl: (s) => s.applicationUrl.trim() === "",
  coverage: (s) => isEmptyText(s.coverage),
  coverageItems: (s) => s.coverageItems.length === 0,
  deadline: (s) => s.deadline === null,
  destinationCountryCodes: (s) => s.destinationCountryCodes.length === 0,
  eligibility: (s) => isEmptyText(s.eligibility),
  fieldOfStudyIds: (s) => s.fieldOfStudyIds.length === 0,
  funder: (s) => s.funder.trim() === "",
  fundingType: (s) => s.fundingType === "partial",
  languageRequirements: (s) => s.languageRequirements.length === 0,
  levels: (s) => s.levels.length === 0,
  minimumAverage: (s) => s.minimumAverage === null,
  monthlyStipend: (s) => s.monthlyStipend === null,
  name: (s) => isEmptyText(s.name),
  openToTogolese: (s) => s.openToTogolese === "to_verify",
  openingDate: (s) => s.openingDate === null,
  requiredDocuments: (s) => s.requiredDocuments.length === 0,
  workExperienceYears: (s) => s.workExperienceYears === 0,
};

/**
 * Lists a scraped university's missing fields and whether it satisfies the
 * publication rule.
 */
export function evaluateUniversityPublication(
  university: University,
): PublicationVerdict {
  return evaluate(university, UNIVERSITY_CHECKS, PUBLICATION_RULE.university);
}

/**
 * Lists a scraped scholarship's missing fields and whether it satisfies
 * the publication rule. Expiry is decided by the caller.
 */
export function evaluateScholarshipPublication(
  scholarship: Scholarship,
): PublicationVerdict {
  return evaluate(
    scholarship,
    SCHOLARSHIP_CHECKS,
    PUBLICATION_RULE.scholarship,
  );
}

/**
 * Runs the checks and tests the required fields against the result.
 * `missingFields` is sorted alphabetically.
 */
function evaluate<T>(
  listing: T,
  checks: Partial<Record<keyof T, MissingCheck<T>>>,
  required: readonly (keyof T)[],
): PublicationVerdict {
  const missingFields: string[] = (Object.keys(checks) as (keyof T)[])
    .filter((field) => checks[field]?.(listing) === true)
    .map(String)
    .sort();
  const missing = new Set(missingFields);
  const publishable = required.every((field) => !missing.has(String(field)));
  return { missingFields, publishable };
}

/**
 * True when localized text has no French text (French is required).
 */
function isEmptyText(text: LocalizedText): boolean {
  return text.fr.trim() === "";
}
