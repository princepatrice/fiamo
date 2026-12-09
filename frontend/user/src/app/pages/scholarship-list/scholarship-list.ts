import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  linkedSignal,
} from "@angular/core";
import type {
  ApplicantRoute,
  FundingType,
  StudyLevel,
} from "@shared/shared-interfaces";
import type { ScholarshipFilters, ScholarshipSort } from "../../app-interfaces";
import { PAGE_SIZE, SEARCH_DEBOUNCE_MS } from "../../app-settings";
import { CatalogueService } from "../../catalogue.service";
import { I18nService } from "../../i18n.service";
import { ProfileService } from "../../profile.service";
import { ScholarshipFiltersService } from "../../scholarship-filters.service";
import { SeoService } from "../../seo.service";
import { LoadErrorComponent } from "../../shared/components/load-error/load-error";
import { ScholarshipCardComponent } from "../../shared/components/scholarship-card/scholarship-card";
import { SceneComponent } from "../../shared/components/scene/scene";
import { sortCountriesByName } from "../../shared/helpers/catalogue/sort-countries";
import { startOfToday } from "../../shared/helpers/dates/deadline";
import { pickOption } from "../../shared/helpers/text/pick-option";
import { filterScholarships } from "./helpers/filter-scholarships";

/**
 * Options of the level select, in study order (order carries meaning).
 */
const LEVELS: readonly StudyLevel[] = ["bachelor", "master", "phd"];

/**
 * Options of the funding select, full first (order carries meaning).
 */
const FUNDING_TYPES: readonly FundingType[] = ["full", "partial"];

/**
 * Options of the "how to apply" select, simplest route first (order
 * carries meaning).
 */
const APPLICANT_ROUTES: readonly ApplicantRoute[] = [
  "self",
  "via_university",
  "automatic_on_admission",
];

/**
 * Options of the sort select.
 */
const SORTS: readonly ScholarshipSort[] = ["match", "deadline"];

/**
 * Country whose scene illustrates the header when no country is chosen.
 */
const DEFAULT_ART_CODE = "CA";

/**
 * The scholarship list: filters kept across navigation (search, level,
 * country, funding, route, open to Togolese, still open, closing soon, no
 * language test, compatible with the profile, sort), result count, and
 * cards PAGE_SIZE at a time with "Voir plus".
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LoadErrorComponent, ScholarshipCardComponent, SceneComponent],
  selector: "app-scholarship-list-page",
  templateUrl: "./scholarship-list.html",
})
export class ScholarshipListPage {
  /**
   * Language, strings and links.
   */
  protected readonly i18n = inject(I18nService);

  /**
   * Catalogue state and lists.
   */
  protected readonly catalogue = inject(CatalogueService);

  /**
   * The student's profile.
   */
  protected readonly profile = inject(ProfileService).profile;

  /**
   * Filter state shared with the home page presets.
   */
  private readonly filterService = inject(ScholarshipFiltersService);

  /**
   * Current filters.
   */
  protected readonly filters = this.filterService.filters;

  /**
   * Select options, for the template.
   */
  protected readonly options = {
    applicantRoutes: APPLICANT_ROUTES,
    fundingTypes: FUNDING_TYPES,
    levels: LEVELS,
    sorts: SORTS,
  };

  /**
   * Results per page, staggering card animations within a page.
   */
  protected readonly pageSize = PAGE_SIZE;

  /**
   * Countries of the catalogue sorted by name in the current language.
   */
  protected readonly countries = computed(() =>
    sortCountriesByName(this.catalogue.countries(), this.i18n.language()),
  );

  /**
   * Every listing passing the filters, sorted.
   */
  protected readonly results = computed(() =>
    filterScholarships(this.catalogue.scholarships(), this.filters(), {
      hay: this.catalogue.scholarshipHay(),
      profile: this.profile(),
      today: startOfToday(),
    }),
  );

  /**
   * How many results are shown; back to one page whenever filters change.
   */
  protected readonly visible = linkedSignal({
    computation: () => PAGE_SIZE,
    source: this.filters,
  });

  /**
   * The results currently shown.
   */
  protected readonly shown = computed(() =>
    this.results().slice(0, this.visible()),
  );

  /**
   * Scene of the header: the chosen country, else a default.
   */
  protected readonly artCode = computed(
    () => this.filters().countryCode || DEFAULT_ART_CODE,
  );

  /**
   * Pending debounced search update.
   */
  private searchTimer: ReturnType<typeof setTimeout> | undefined;

  /**
   * Keeps the title and description in the current language and cancels a
   * pending search update on leave.
   */
  constructor() {
    const seo = inject(SeoService);
    effect(() => {
      const t = this.i18n.t();
      seo.update(t.scholarshipsTitle, t.seoScholarshipsDescription);
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.searchTimer));
  }

  /**
   * Applies the typed search after SEARCH_DEBOUNCE_MS without typing.
   */
  protected onSearch(value: string): void {
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(
      () => this.patch({ query: value }),
      SEARCH_DEBOUNCE_MS,
    );
  }

  /**
   * Changes some filters.
   */
  protected patch(change: Partial<ScholarshipFilters>): void {
    this.filterService.patch(change);
  }

  /**
   * Reads a select into a typed filter value.
   */
  protected pick<T extends string>(
    options: readonly T[],
    value: string,
  ): T | "" {
    return pickOption(options, value);
  }

  /**
   * Changes the sort order; unknown values keep the current one.
   */
  protected onSort(value: string): void {
    const sort = pickOption(SORTS, value);
    if (sort) {
      this.patch({ sort });
    }
  }

  /**
   * Shows the next page of results.
   */
  protected showMore(): void {
    this.visible.update((count) => count + PAGE_SIZE);
  }

  /**
   * Clears every filter and the search field.
   */
  protected reset(field: HTMLInputElement): void {
    clearTimeout(this.searchTimer);
    field.value = "";
    this.filterService.reset();
  }
}
