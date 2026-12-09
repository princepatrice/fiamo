import type { Country } from "@shared/shared-interfaces";
import type { SiteLanguage } from "../../../app-interfaces";
import { pickText } from "../text/pick-text";

/**
 * A copy of the countries sorted by name in the given language, for the
 * country selects of the list pages.
 */
export function sortCountriesByName(
  countries: Country[],
  language: SiteLanguage,
): Country[] {
  return [...countries].sort((a, b) =>
    pickText(a.name, language).localeCompare(
      pickText(b.name, language),
      language,
    ),
  );
}
