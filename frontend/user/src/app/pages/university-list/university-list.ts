import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  linkedSignal,
} from "@angular/core";
import type { UniversityFilters } from "../../app-interfaces";
import { PAGE_SIZE } from "../../app-settings";
import { CatalogueService } from "../../catalogue.service";
import { BUDGET_NO_LIMIT } from "../../constants";
import { I18nService } from "../../i18n.service";
import { ProfileService } from "../../profile.service";
import { SeoService } from "../../seo.service";
import { UniversityFiltersService } from "../../university-filters.service";
import { LoadErrorComponent } from "../../shared/components/load-error/load-error";
import { SceneComponent } from "../../shared/components/scene/scene";
import { UniversityCardComponent } from "../../shared/components/university-card/university-card";
import { sortCountriesByName } from "../../shared/helpers/catalogue/sort-countries";
import { FcfaPipe } from "../../shared/pipes/fcfa.pipe";
import { filterUniversities } from "./helpers/filter-universities";

/**
 * Yearly budget caps offered, in FCFA, "no limit" first (order carries
 * meaning).
 */
const BUDGET_OPTIONS: readonly number[] = [
  BUDGET_NO_LIMIT,
  3_000_000,
  6_000_000,
  9_000_000,
  12_000_000,
];

/**
 * Country whose scene illustrates the header when no country is chosen.
 */
const DEFAULT_ART_CODE = "DE";

/**
 * The university list: filters kept across navigation (country, teaching
 * language, yearly budget, direct entry, no language test, support
 * available, no application fee), sorted by match then cost, PAGE_SIZE
 * cards at a time with "Voir plus".
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FcfaPipe,
    LoadErrorComponent,
    SceneComponent,
    UniversityCardComponent,
  ],
  selector: "app-university-list-page",
  templateUrl: "./university-list.html",
})
export class UniversityListPage {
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
  private readonly profile = inject(ProfileService).profile;

  /**
   * Filter state kept across navigation.
   */
  private readonly filterService = inject(UniversityFiltersService);

  /**
   * Current filters.
   */
  protected readonly filters = this.filterService.filters;

  /**
   * Budget options, for the template.
   */
  protected readonly budgets = BUDGET_OPTIONS;

  /**
   * "No limit" budget value, for the template.
   */
  protected readonly noLimit = BUDGET_NO_LIMIT;

  /**
   * Results per page, staggering card animations within a page.
   */
  protected readonly pageSize = PAGE_SIZE;

  /**
   * Countries sorted by name in the current language.
   */
  protected readonly countries = computed(() =>
    sortCountriesByName(this.catalogue.countries(), this.i18n.language()),
  );

  /**
   * Teaching languages present in the catalogue, sorted by code.
   */
  protected readonly languages = computed(() =>
    [
      ...new Set(
        this.catalogue.universities().flatMap((u) => u.languagesOfInstruction),
      ),
    ].sort(),
  );

  /**
   * Every listing passing the filters, sorted.
   */
  protected readonly results = computed(() =>
    filterUniversities(this.catalogue.universities(), this.filters(), {
      livingCost: this.catalogue.livingCost(),
      profile: this.profile(),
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
   * Keeps the title and description in the current language.
   */
  constructor() {
    const seo = inject(SeoService);
    effect(() => {
      const t = this.i18n.t();
      seo.update(t.universitiesTitle, t.seoUniversitiesDescription);
    });
  }

  /**
   * Changes some filters.
   */
  protected patch(change: Partial<UniversityFilters>): void {
    this.filterService.patch(change);
  }

  /**
   * Reads the budget select; unknown values mean "no limit".
   */
  protected onBudget(value: string): void {
    const budget = Number(value);
    this.patch({
      maxBudgetXof: BUDGET_OPTIONS.includes(budget) ? budget : BUDGET_NO_LIMIT,
    });
  }

  /**
   * Shows the next page of results.
   */
  protected showMore(): void {
    this.visible.update((count) => count + PAGE_SIZE);
  }

  /**
   * Clears every filter.
   */
  protected reset(): void {
    this.filterService.reset();
  }
}
