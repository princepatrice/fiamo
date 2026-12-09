import type {
  Scholarship,
  ScholarshipSummary,
  University,
  UniversitySummary,
} from "../../../../shared/shared-interfaces";

/**
 * Every field of UniversitySummary. Listing them explicitly (rather than
 * spreading the document) guarantees long text never leaks into the bulk
 * catalogue; the compiler rejects the list if a summary field is missing.
 */
const UNIVERSITY_SUMMARY_FIELDS = [
  "acceptsInternationalStudents",
  "applicationFee",
  "applicationFeeKnown",
  "applicationPlatform",
  "city",
  "countryCode",
  "estimatedTuitionXofPerYear",
  "feeWaiverPossible",
  "financialAidPolicy",
  "id",
  "institutionType",
  "isSampleData",
  "languageRequirements",
  "languagesOfInstruction",
  "levels",
  "name",
  "photo",
  "preparatoryYearForBac",
  "verification",
] as const satisfies readonly (keyof University)[];

/**
 * Every field of ScholarshipSummary, for the same reason as
 * UNIVERSITY_SUMMARY_FIELDS.
 */
const SCHOLARSHIP_SUMMARY_FIELDS = [
  "ageLimits",
  "applicantRoute",
  "coverageItems",
  "deadline",
  "destinationCountryCodes",
  "fieldOfStudyIds",
  "funder",
  "fundingType",
  "id",
  "isSampleData",
  "languageRequirements",
  "levels",
  "minimumAverage",
  "monthlyStipend",
  "name",
  "openToTogolese",
  "universityIds",
  "verification",
  "workExperienceYears",
] as const satisfies readonly (keyof Scholarship)[];

/**
 * Reduces a University to its UniversitySummary, as sent in the catalogue
 * snapshot and in ScholarshipDetail.
 */
export function toUniversitySummary(university: University): UniversitySummary {
  return pickFields(university, UNIVERSITY_SUMMARY_FIELDS);
}

/**
 * Reduces a Scholarship to its ScholarshipSummary, as sent in the catalogue
 * snapshot and in UniversityDetail.
 */
export function toScholarshipSummary(
  scholarship: Scholarship,
): ScholarshipSummary {
  return pickFields(scholarship, SCHOLARSHIP_SUMMARY_FIELDS);
}

/**
 * Copies only `keys` from `source`, in the order given, so two summaries of
 * the same document always serialize identically.
 */
function pickFields<T, K extends keyof T>(
  source: T,
  keys: readonly K[],
): Pick<T, K> {
  const picked = {} as Pick<T, K>;
  for (const key of keys) {
    picked[key] = source[key];
  }
  return picked;
}
