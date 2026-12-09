import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { CatalogueService } from "../../catalogue.service";
import { ROUTE_SEGMENTS } from "../../constants";
import { I18nService } from "../../i18n.service";
import { ScholarshipFiltersService } from "../../scholarship-filters.service";
import { SeoService } from "../../seo.service";
import { UniversityFiltersService } from "../../university-filters.service";
import { CountryRulesComponent } from "../../shared/components/country-rules/country-rules";
import { LoadErrorComponent } from "../../shared/components/load-error/load-error";
import { OfficialNoteComponent } from "../../shared/components/official-note/official-note";
import { ScholarshipCardComponent } from "../../shared/components/scholarship-card/scholarship-card";
import { SceneComponent } from "../../shared/components/scene/scene";
import { UniversityCardComponent } from "../../shared/components/university-card/university-card";
import {
  isDeadlinePassed,
  startOfToday,
} from "../../shared/helpers/dates/deadline";
import { loadDetail } from "../../shared/helpers/loading/load-detail";
import { pickText } from "../../shared/helpers/text/pick-text";
import { LocalizedPipe } from "../../shared/pipes/localized.pipe";

/**
 * Cards shown per list before "Tout voir" leads to the filtered list.
 */
const LIST_PREVIEW_SIZE = 6;

/**
 * A country's page: scene, listing counts, the country's rules for
 * foreign students, and its open scholarships and universities from the
 * catalogue, each with a link to the list filtered on the country.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CountryRulesComponent,
    LoadErrorComponent,
    LocalizedPipe,
    OfficialNoteComponent,
    RouterLink,
    ScholarshipCardComponent,
    SceneComponent,
    UniversityCardComponent,
  ],
  selector: "app-country-page",
  templateUrl: "./country-page.html",
})
export class CountryPage {
  /**
   * Country code from the route, any case.
   */
  readonly code = input.required<string>();

  /**
   * Language, strings and links.
   */
  protected readonly i18n = inject(I18nService);

  /**
   * Catalogue lists.
   */
  protected readonly catalogue = inject(CatalogueService);

  /**
   * Scholarship list filters, preset by "Tout voir".
   */
  private readonly scholarshipFilters = inject(ScholarshipFiltersService);

  /**
   * University list filters, preset by "Tout voir".
   */
  private readonly universityFilters = inject(UniversityFiltersService);

  /**
   * The ISO code in upper case.
   */
  protected readonly isoCode = computed(() => this.code().toUpperCase());

  /**
   * The remote load of this country.
   */
  protected readonly loader = loadDetail("getCountry", () => ({
    code: this.isoCode(),
  }));

  /**
   * Open scholarships to this country, first few.
   */
  protected readonly scholarships = computed(() => {
    const today = startOfToday();
    return this.catalogue
      .scholarships()
      .filter(
        (item) =>
          item.destinationCountryCodes.includes(this.isoCode()) &&
          !isDeadlinePassed(item.deadline, today),
      )
      .slice(0, LIST_PREVIEW_SIZE);
  });

  /**
   * Universities in this country, first few.
   */
  protected readonly universities = computed(() =>
    this.catalogue
      .universities()
      .filter((item) => item.countryCode === this.isoCode())
      .slice(0, LIST_PREVIEW_SIZE),
  );

  /**
   * Route segments, for template links.
   */
  protected readonly segments = ROUTE_SEGMENTS;

  /**
   * Keeps the title and description in step with the loaded country.
   */
  constructor() {
    const seo = inject(SeoService);
    effect(() => {
      const state = this.loader.state();
      const t = this.i18n.t();
      if (state.status === "ready") {
        const name = pickText(state.data.country.name, this.i18n.language());
        seo.update(name, t.countryLead(name));
      } else if (state.status === "error") {
        seo.update(this.isoCode(), t.notFound);
      }
    });
  }

  /**
   * Presets the scholarship list to this country.
   */
  protected presetScholarships(): void {
    this.scholarshipFilters.reset({ countryCode: this.isoCode() });
  }

  /**
   * Presets the university list to this country.
   */
  protected presetUniversities(): void {
    this.universityFilters.reset({ countryCode: this.isoCode() });
  }
}
