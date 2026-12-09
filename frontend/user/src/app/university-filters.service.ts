import { Injectable, signal } from "@angular/core";
import type { UniversityFilters } from "./app-interfaces";
import { BUDGET_NO_LIMIT } from "./constants";

/**
 * Filters shown when nothing is chosen.
 */
const DEFAULT_FILTERS: UniversityFilters = {
  countryCode: "",
  directEntry: false,
  maxBudgetXof: BUDGET_NO_LIMIT,
  noApplicationFee: false,
  noLanguageTest: false,
  supportAvailable: false,
  teachingLanguage: "",
};

/**
 * The university list's filters, kept while the student navigates. Set by
 * the list page and country links.
 */
@Injectable({ providedIn: "root" })
export class UniversityFiltersService {
  /**
   * Current filters.
   */
  readonly filters = signal<UniversityFilters>(DEFAULT_FILTERS);

  /**
   * Changes some filters, keeping the others.
   */
  patch(change: Partial<UniversityFilters>): void {
    this.filters.update((current) => ({ ...current, ...change }));
  }

  /**
   * Restores the defaults, optionally with some filters preset.
   */
  reset(preset: Partial<UniversityFilters> = {}): void {
    this.filters.set({ ...DEFAULT_FILTERS, ...preset });
  }
}
