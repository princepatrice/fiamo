import type {
  CatalogueSnapshot,
  CountryDetail,
  Scholarship,
  ScholarshipDetail,
  ScholarshipSummary,
  University,
  UniversityDetail,
  UniversitySummary,
} from "@shared/shared-interfaces";
import { SAMPLE_COUNTRIES } from "./sample-countries";
import { SAMPLE_FIELDS } from "./sample-fields";
import { SAMPLE_GUIDES } from "./sample-guides";
import { SAMPLE_PROGRAMS } from "./sample-programs";
import { SAMPLE_SCHOLARSHIPS } from "./sample-scholarships";
import { SAMPLE_UNIVERSITIES } from "./sample-universities";

/**
 * The Scholarship fields kept in a ScholarshipSummary, mirroring the
 * contract's Pick.
 */
const SCHOLARSHIP_SUMMARY_KEYS = [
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
 * The University fields kept in a UniversitySummary, mirroring the
 * contract's Pick.
 */
const UNIVERSITY_SUMMARY_KEYS = [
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
  "preparatoryYearForBac",
  "verification",
] as const satisfies readonly (keyof University)[];

/**
 * The generation time of the sample catalogue, fixed so the cache logic
 * treats it as one version.
 */
const SAMPLE_GENERATED_AT = "2026-12-07T00:00:00.000Z";

/**
 * SAMPLE DATA ONLY. The fictional catalogue in the shape the backend's
 * getCatalogue endpoint returns.
 */
export function sampleCatalogue(): CatalogueSnapshot {
  return {
    countries: SAMPLE_COUNTRIES,
    fieldsOfStudy: SAMPLE_FIELDS,
    generatedAt: SAMPLE_GENERATED_AT,
    guides: SAMPLE_GUIDES.map(({ category, id, title }) => ({
      category,
      id,
      title,
    })),
    scholarships: SAMPLE_SCHOLARSHIPS.map(toScholarshipSummary),
    universities: SAMPLE_UNIVERSITIES.map(toUniversitySummary),
  };
}

/**
 * SAMPLE DATA ONLY. Mirrors getScholarship: the scholarship, its countries
 * and the universities it can fund. Null for an unknown id.
 */
export function sampleScholarshipDetail(id: string): ScholarshipDetail | null {
  const scholarship = SAMPLE_SCHOLARSHIPS.find((item) => item.id === id);
  if (!scholarship) {
    return null;
  }
  const universities = SAMPLE_UNIVERSITIES.filter((university) =>
    canFund(scholarship, university),
  ).map(toUniversitySummary);
  const countries = SAMPLE_COUNTRIES.filter((country) =>
    scholarship.destinationCountryCodes.includes(country.code),
  );
  return { countries, scholarship, universities };
}

/**
 * SAMPLE DATA ONLY. Mirrors getUniversity: the university, its country,
 * programs and the scholarships that can fund it. Null for an unknown id
 * or a university whose country is missing.
 */
export function sampleUniversityDetail(id: string): UniversityDetail | null {
  const university = SAMPLE_UNIVERSITIES.find((item) => item.id === id);
  const country = SAMPLE_COUNTRIES.find(
    (item) => item.code === university?.countryCode,
  );
  if (!university || !country) {
    return null;
  }
  const programs = SAMPLE_PROGRAMS.filter((item) => item.universityId === id);
  const scholarships = SAMPLE_SCHOLARSHIPS.filter((scholarship) =>
    canFund(scholarship, university),
  ).map(toScholarshipSummary);
  return { country, programs, scholarships, university };
}

/**
 * SAMPLE DATA ONLY. Mirrors getCountry: the country and its listing counts.
 */
export function sampleCountryDetail(code: string): CountryDetail | null {
  const country = SAMPLE_COUNTRIES.find((item) => item.code === code);
  if (!country) {
    return null;
  }
  const scholarshipCount = SAMPLE_SCHOLARSHIPS.filter((item) =>
    item.destinationCountryCodes.includes(code),
  ).length;
  const universityCount = SAMPLE_UNIVERSITIES.filter(
    (item) => item.countryCode === code,
  ).length;
  return { country, scholarshipCount, universityCount };
}

/**
 * The backend's funding rule: a scholarship tied to universities funds only
 * those; an untied one funds universities of its countries at one of its
 * levels.
 */
function canFund(scholarship: Scholarship, university: University): boolean {
  if (scholarship.universityIds.length) {
    return scholarship.universityIds.includes(university.id);
  }
  return (
    scholarship.destinationCountryCodes.includes(university.countryCode) &&
    scholarship.levels.some((level) => university.levels.includes(level))
  );
}

/**
 * Keeps only the summary fields of a scholarship.
 */
function toScholarshipSummary(scholarship: Scholarship): ScholarshipSummary {
  return pick(scholarship, SCHOLARSHIP_SUMMARY_KEYS);
}

/**
 * Keeps only the summary fields of a university.
 */
function toUniversitySummary(university: University): UniversitySummary {
  return pick(university, UNIVERSITY_SUMMARY_KEYS);
}

/**
 * Copies the listed keys of an object into a new object.
 */
function pick<T extends object, K extends keyof T>(
  source: T,
  keys: readonly K[],
): Pick<T, K> {
  const entries = keys.map((key) => [key, source[key]] as const);
  return Object.fromEntries(entries) as Pick<T, K>;
}
