import type {
  Country,
  OperationResult,
  Scholarship,
  ScholarshipDetail,
  University,
  UniversitySummary,
} from "../../../../shared/shared-interfaces";
import {
  COLLECTIONS,
  PUBLICATION_STATUS,
  PUBLISHED_FILTER,
} from "../../constants";
import { getDocuments, queryDocuments } from "../../utils/firestore-documents";
import { fieldFilter } from "../../utils/firestore-filter";
import { logInfo } from "../../utils/logger";
import { toUniversitySummary } from "../helpers/listing-summaries";
import { loadPublishedListing } from "../helpers/load-published-listing";
import { readListingId } from "../helpers/read-listing-id";

/**
 * Most universities returned with one scholarship.
 */
const MAX_UNIVERSITIES_PER_SCHOLARSHIP = 50;

/**
 * Most universities read from Firestore for a country-wide scholarship
 * before the level filter and the cap are applied.
 */
const COUNTRY_UNIVERSITY_QUERY_LIMIT = 300;

/**
 * Most values Firestore accepts in one `in` filter.
 */
const MAX_IN_FILTER_VALUES = 30;

/**
 * Returns a ScholarshipDetail for one published scholarship's `?id=`: the
 * full Scholarship, the countries it applies to, and the published
 * universities it can fund (see findFundedUniversities).
 *
 * 400 for a missing or malformed ID, 404 for an unknown or unpublished
 * scholarship. Firestore errors propagate as a 500.
 */
export async function coreGetScholarship(
  rawId: unknown,
): Promise<OperationResult<ScholarshipDetail>> {
  logInfo(coreGetScholarship.name, "loading scholarship", {
    rawId: rawId ?? "undefined",
  });
  const id = readListingId(rawId);
  if (!id.ok) return id;
  const loaded = await loadPublishedListing<Scholarship>(
    COLLECTIONS.scholarships,
    id.data,
  );
  if (!loaded.ok) return loaded;
  return { data: await buildScholarshipDetail(loaded.data), ok: true };
}

/**
 * Loads the countries and funded universities of a published scholarship
 * in parallel and assembles the detail.
 */
async function buildScholarshipDetail(
  scholarship: Scholarship,
): Promise<ScholarshipDetail> {
  const codes = scholarship.destinationCountryCodes;
  const [countries, universities] = await Promise.all([
    getDocuments<Country>(COLLECTIONS.countries, codes),
    findFundedUniversities(scholarship),
  ]);
  logInfo(buildScholarshipDetail.name, "scholarship detail built", {
    countries: [...countries.keys()],
    id: scholarship.id,
    universities: universities.map((university) => university.id),
  });
  return { countries: [...countries.values()], scholarship, universities };
}

/**
 * The published universities a scholarship can fund: its `universityIds`
 * when it names any; otherwise universities of its destination countries
 * sharing one of its levels (all levels match when the scholarship lists
 * none). Capped at MAX_UNIVERSITIES_PER_SCHOLARSHIP.
 */
async function findFundedUniversities(
  scholarship: Scholarship,
): Promise<UniversitySummary[]> {
  const universities =
    scholarship.universityIds.length > 0
      ? await loadNamedUniversities(scholarship.universityIds)
      : await loadCountryUniversities(scholarship);
  return universities
    .slice(0, MAX_UNIVERSITIES_PER_SCHOLARSHIP)
    .map(toUniversitySummary);
}

/**
 * Reads the named universities and keeps the published ones.
 */
async function loadNamedUniversities(
  universityIds: readonly string[],
): Promise<University[]> {
  const ids = universityIds.slice(0, MAX_UNIVERSITIES_PER_SCHOLARSHIP);
  const found = await getDocuments<University>(COLLECTIONS.universities, ids);
  return [...found.values()].filter(
    (university) => university.status === PUBLICATION_STATUS.published,
  );
}

/**
 * Reads published universities of the scholarship's countries and keeps
 * those sharing one of its levels.
 */
async function loadCountryUniversities(
  scholarship: Scholarship,
): Promise<University[]> {
  const codes = scholarship.destinationCountryCodes.slice(
    0,
    MAX_IN_FILTER_VALUES,
  );
  if (codes.length === 0) return [];
  const universities = await queryDocuments<University>(
    COLLECTIONS.universities,
    [PUBLISHED_FILTER, fieldFilter<University>("countryCode", "in", codes)],
    { limit: COUNTRY_UNIVERSITY_QUERY_LIMIT },
  );
  if (scholarship.levels.length === 0) return universities;
  return universities.filter((university) =>
    university.levels.some((level) => scholarship.levels.includes(level)),
  );
}
