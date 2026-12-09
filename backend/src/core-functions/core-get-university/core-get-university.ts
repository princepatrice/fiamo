import type {
  Country,
  OperationResult,
  Program,
  Scholarship,
  ScholarshipSummary,
  University,
  UniversityDetail,
} from "../../../../shared/shared-interfaces";
import { COLLECTIONS, HTTP_STATUS, PUBLISHED_FILTER } from "../../constants";
import { getDocument, queryDocuments } from "../../utils/firestore-documents";
import { fieldFilter } from "../../utils/firestore-filter";
import { logError, logInfo } from "../../utils/logger";
import { toScholarshipSummary } from "../helpers/listing-summaries";
import { loadPublishedListing } from "../helpers/load-published-listing";
import { readListingId } from "../helpers/read-listing-id";

/**
 * Most scholarships returned with one university, so the page stays light.
 */
const MAX_SCHOLARSHIPS_PER_UNIVERSITY = 50;

/**
 * Client-facing reason when a published university's country document is
 * missing, which is a data error on our side.
 */
const COUNTRY_MISSING_ERROR = "Country data missing for this university";

/**
 * The 500 answer when a published university's country document is missing.
 */
const COUNTRY_MISSING_RESULT: OperationResult<never> = {
  error: COUNTRY_MISSING_ERROR,
  ok: false,
  status: HTTP_STATUS.internalServerError,
};

/**
 * Returns a UniversityDetail for one published university's `?id=`: the
 * full University, its published programs, its Country, and the published
 * scholarships that can fund it (see findFundingScholarships).
 *
 * 400 for a missing or malformed ID, 404 for an unknown or unpublished
 * university, 500 when its country document is missing. Firestore errors
 * propagate as a 500.
 */
export async function coreGetUniversity(
  rawId: unknown,
): Promise<OperationResult<UniversityDetail>> {
  logInfo(coreGetUniversity.name, "loading university", {
    rawId: rawId ?? "undefined",
  });
  const id = readListingId(rawId);
  if (!id.ok) return id;
  const university = await loadPublishedListing<University>(
    COLLECTIONS.universities,
    id.data,
  );
  if (!university.ok) return university;
  return buildUniversityDetail(university.data);
}

/**
 * Loads the country, programs and scholarships of a published university in
 * parallel and assembles the detail.
 */
async function buildUniversityDetail(
  university: University,
): Promise<OperationResult<UniversityDetail>> {
  const [country, programs, scholarships] = await Promise.all([
    getDocument<Country>(COLLECTIONS.countries, university.countryCode),
    loadPublishedPrograms(university.id),
    findFundingScholarships(university),
  ]);
  const context = { countryCode: university.countryCode, id: university.id };
  if (country === null) {
    logError(buildUniversityDetail.name, "country missing", context);
    return COUNTRY_MISSING_RESULT;
  }
  logInfo(buildUniversityDetail.name, "university detail built", {
    ...context,
    programs: programs.length,
    scholarships: scholarships.map((scholarship) => scholarship.id),
  });
  return { data: { country, programs, scholarships, university }, ok: true };
}

/**
 * The published scholarships that can fund a university: those tied to it
 * by `universityIds`, plus those open to any university of its country
 * (empty `universityIds`) at one of its levels. A university with no known
 * level matches every country-wide scholarship. Deduplicated, soonest
 * deadline first (unknown deadlines last), capped.
 */
async function findFundingScholarships(
  university: University,
): Promise<ScholarshipSummary[]> {
  const [tied, countryWide] = await Promise.all([
    queryScholarshipsContaining("universityIds", university.id),
    queryScholarshipsContaining(
      "destinationCountryCodes",
      university.countryCode,
    ),
  ]);
  const open = countryWide.filter((scholarship) =>
    isOpenToUniversity(scholarship, university),
  );
  const unique = new Map([...tied, ...open].map((item) => [item.id, item]));
  return [...unique.values()]
    .sort(byDeadline)
    .slice(0, MAX_SCHOLARSHIPS_PER_UNIVERSITY)
    .map(toScholarshipSummary);
}

/**
 * Reads the published programs of one university.
 */
function loadPublishedPrograms(universityId: string): Promise<Program[]> {
  return queryDocuments<Program>(COLLECTIONS.programs, [
    PUBLISHED_FILTER,
    fieldFilter<Program>("universityId", "==", universityId),
  ]);
}

/**
 * Queries published scholarships whose array field `field` contains
 * `value`.
 */
function queryScholarshipsContaining(
  field: "destinationCountryCodes" | "universityIds",
  value: string,
): Promise<Scholarship[]> {
  return queryDocuments<Scholarship>(COLLECTIONS.scholarships, [
    PUBLISHED_FILTER,
    fieldFilter<Scholarship>(field, "array-contains", value),
  ]);
}

/**
 * True for a country-wide scholarship (no `universityIds`) sharing a level
 * with the university, or any country-wide one when the university's levels
 * are unknown.
 */
function isOpenToUniversity(
  scholarship: Scholarship,
  university: University,
): boolean {
  if (scholarship.universityIds.length > 0) return false;
  if (university.levels.length === 0) return true;
  return scholarship.levels.some((level) => university.levels.includes(level));
}

/**
 * Sort comparator: earliest `deadline` first, null deadlines last.
 */
function byDeadline(left: Scholarship, right: Scholarship): number {
  if (left.deadline === right.deadline) return 0;
  if (left.deadline === null) return 1;
  if (right.deadline === null) return -1;
  return left.deadline.localeCompare(right.deadline);
}
