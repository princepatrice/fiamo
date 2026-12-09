import type {
  Country,
  ScholarshipSummary,
  UniversitySummary,
} from "@shared/shared-interfaces";
import type { CountryListingCount } from "../../../app-interfaces";

/**
 * The listings counted per country.
 */
interface CountryListingCatalogue {
  scholarships: ScholarshipSummary[];
  universities: UniversitySummary[];
}

/**
 * Countries with the most listings first; those without any are left out.
 */
export function popularCountries(
  countries: Country[],
  catalogue: CountryListingCatalogue,
  count: number,
): CountryListingCount[] {
  const total = (item: CountryListingCount): number =>
    item.scholarships + item.universities;
  return countries
    .map((country) => countListings(country, catalogue))
    .filter((item) => total(item) > 0)
    .sort((a, b) => total(b) - total(a))
    .slice(0, count);
}

/**
 * Counts the scholarships and universities of one country.
 */
function countListings(
  country: Country,
  catalogue: CountryListingCatalogue,
): CountryListingCount {
  return {
    country,
    scholarships: catalogue.scholarships.filter((item) =>
      item.destinationCountryCodes.includes(country.code),
    ).length,
    universities: catalogue.universities.filter(
      (item) => item.countryCode === country.code,
    ).length,
  };
}
