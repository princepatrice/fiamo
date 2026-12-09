import { Injectable, signal } from "@angular/core";
import type { ScholarshipFilters } from "./app-interfaces";

/**
 * Filters shown when nothing is chosen: only open scholarships, best match
 * first.
 */
const DEFAULT_FILTERS: ScholarshipFilters = {
  applicantRoute: "",
  closingSoon: false,
  countryCode: "",
  fundingType: "",
  level: "",
  noLanguageTest: false,
  onlyCompatible: false,
  onlyTogolese: false,
  query: "",
  sort: "match",
  stillOpen: true,
};

/**
 * The scholarship list's filters, kept while the student navigates so
 * "Retour aux bourses" finds them unchanged. Set by the list page, the home
 * search and country links.
 */
@Injectable({ providedIn: "root" })
export class ScholarshipFiltersService {
  /**
   * Current filters.
   */
  readonly filters = signal<ScholarshipFilters>(DEFAULT_FILTERS);

  /**
   * Changes some filters, keeping the others.
   */
  patch(change: Partial<ScholarshipFilters>): void {
    this.filters.update((current) => ({ ...current, ...change }));
  }

  /**
   * Restores the defaults, optionally with some filters preset.
   */
  reset(preset: Partial<ScholarshipFilters> = {}): void {
    this.filters.set({ ...DEFAULT_FILTERS, ...preset });
  }
}
