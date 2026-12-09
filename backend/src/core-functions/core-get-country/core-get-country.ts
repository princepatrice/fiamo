import type {
  Country,
  CountryDetail,
  OperationResult,
  Scholarship,
  University,
} from "../../../../shared/shared-interfaces";
import { COLLECTIONS, HTTP_STATUS, PUBLISHED_FILTER } from "../../constants";
import { countDocuments, getDocument } from "../../utils/firestore-documents";
import { fieldFilter } from "../../utils/firestore-filter";
import { logInfo, logWarn } from "../../utils/logger";

/**
 * An ISO 3166-1 alpha-2 code, accepted in either case.
 */
const COUNTRY_CODE_PATTERN = /^[A-Za-z]{2}$/;

/**
 * Client-facing reasons for a rejected or unknown `?code=`.
 */
const COUNTRY_ERRORS = {
  malformed: "Missing or malformed code query parameter",
  notFound: "Country not found",
} as const;

/**
 * The 404 answer for a well-formed code with no Country document.
 */
const NOT_FOUND_RESULT: OperationResult<never> = {
  error: COUNTRY_ERRORS.notFound,
  ok: false,
  status: HTTP_STATUS.notFound,
};

/**
 * Returns one Country by its `?code=` (CountryQuery) with the number of
 * published universities and scholarships it has. The code is matched
 * case-insensitively (`fr` → `FR`). 400 for a missing or malformed code,
 * 404 for an unknown country. Firestore errors propagate as a 500.
 */
export async function coreGetCountry(
  rawCode: unknown,
): Promise<OperationResult<CountryDetail>> {
  const code = readCountryCode(rawCode);
  if (!code.ok) return code;
  const country = await getDocument<Country>(COLLECTIONS.countries, code.data);
  if (country === null) {
    logWarn(coreGetCountry.name, "country not found", { code: code.data });
    return NOT_FOUND_RESULT;
  }
  const detail = await countListings(country);
  logInfo(coreGetCountry.name, "country loaded", {
    code: code.data,
    scholarshipCount: detail.scholarshipCount,
    universityCount: detail.universityCount,
  });
  return { data: detail, ok: true };
}

/**
 * Validates `?code=` and returns it upper-cased, or a 400.
 */
function readCountryCode(rawCode: unknown): OperationResult<string> {
  const logged = { rawCode: rawCode ?? "undefined" };
  logInfo(readCountryCode.name, "reading country code", logged);
  if (typeof rawCode !== "string" || !COUNTRY_CODE_PATTERN.test(rawCode)) {
    logWarn(readCountryCode.name, "code malformed", logged);
    return {
      error: COUNTRY_ERRORS.malformed,
      ok: false,
      status: HTTP_STATUS.badRequest,
    };
  }
  return { data: rawCode.toUpperCase(), ok: true };
}

/**
 * Counts the country's published universities (by `countryCode`) and
 * published scholarships (by `destinationCountryCodes`), in parallel.
 */
async function countListings(country: Country): Promise<CountryDetail> {
  const [universityCount, scholarshipCount] = await Promise.all([
    countDocuments(COLLECTIONS.universities, [
      PUBLISHED_FILTER,
      fieldFilter<University>("countryCode", "==", country.code),
    ]),
    countDocuments(COLLECTIONS.scholarships, [
      PUBLISHED_FILTER,
      fieldFilter<Scholarship>(
        "destinationCountryCodes",
        "array-contains",
        country.code,
      ),
    ]),
  ]);
  return { country, scholarshipCount, universityCount };
}
