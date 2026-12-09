import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { CatalogueService } from "../../catalogue.service";
import { ROUTE_SEGMENTS } from "../../constants";
import { I18nService } from "../../i18n.service";
import { ScholarshipFiltersService } from "../../scholarship-filters.service";
import { SeoService } from "../../seo.service";
import { LoadErrorComponent } from "../../shared/components/load-error/load-error";
import { OfficialNoteComponent } from "../../shared/components/official-note/official-note";
import { ScholarshipCardComponent } from "../../shared/components/scholarship-card/scholarship-card";
import { SceneComponent } from "../../shared/components/scene/scene";
import { guideIcon } from "../../shared/helpers/art/guide-icon";
import { daysUntil, startOfToday } from "../../shared/helpers/dates/deadline";
import { LocalizedPipe } from "../../shared/pipes/localized.pipe";
import { LongDatePipe } from "../../shared/pipes/long-date.pipe";
import { ForYouComponent } from "./for-you/for-you";
import { HeroRoadComponent } from "./hero-road/hero-road";
import { HeroSearchComponent } from "./hero-search/hero-search";
import { closingSoon } from "./helpers/closing-soon";
import { featuredScholarships } from "./helpers/featured-scholarships";
import { popularCountries } from "./helpers/popular-countries";

/**
 * How many items each home section shows.
 */
const SECTION_SIZES = {
  closingSoon: 4,
  countries: 6,
  featured: 4,
  guides: 3,
} as const;

/**
 * The home page: hero with search and road, "Pour toi", how it works,
 * scholarships closing soon, popular countries, fully funded open
 * scholarships and guides. Catalogue sections wait for the browser-side
 * catalogue load; the hero and "how it works" are prerendered.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ForYouComponent,
    HeroRoadComponent,
    HeroSearchComponent,
    LoadErrorComponent,
    LocalizedPipe,
    LongDatePipe,
    OfficialNoteComponent,
    RouterLink,
    ScholarshipCardComponent,
    SceneComponent,
  ],
  selector: "app-home-page",
  templateUrl: "./home.html",
})
export class HomePage {
  /**
   * Language, strings and links.
   */
  protected readonly i18n = inject(I18nService);

  /**
   * Catalogue state and lists.
   */
  protected readonly catalogue = inject(CatalogueService);

  /**
   * Scholarship filters preset by the section links.
   */
  private readonly filters = inject(ScholarshipFiltersService);

  /**
   * Open scholarships with the nearest deadlines, with days left.
   */
  protected readonly soon = computed(() => {
    const today = startOfToday();
    return closingSoon(
      this.catalogue.scholarships(),
      today,
      SECTION_SIZES.closingSoon,
    ).map((item) => ({ days: daysUntil(item.deadline ?? "", today), item }));
  });

  /**
   * Fully funded scholarships still open.
   */
  protected readonly featured = computed(() =>
    featuredScholarships(
      this.catalogue.scholarships(),
      startOfToday(),
      SECTION_SIZES.featured,
    ),
  );

  /**
   * Countries with the most listings.
   */
  protected readonly countries = computed(() =>
    popularCountries(
      this.catalogue.countries(),
      {
        scholarships: this.catalogue.scholarships(),
        universities: this.catalogue.universities(),
      },
      SECTION_SIZES.countries,
    ),
  );

  /**
   * The first guides, with their icons.
   */
  protected readonly guides = computed(() =>
    this.catalogue
      .guides()
      .slice(0, SECTION_SIZES.guides)
      .map((guide) => ({ guide, icon: guideIcon(guide.category) })),
  );

  /**
   * Route segments, for template links.
   */
  protected readonly segments = ROUTE_SEGMENTS;

  /**
   * Keeps the title and description in the current language.
   */
  constructor() {
    const seo = inject(SeoService);
    effect(() =>
      seo.update(this.i18n.t().tagline, this.i18n.t().seoHomeDescription),
    );
  }

  /**
   * Presets the scholarship list to deadlines within 30 days.
   */
  protected presetClosingSoon(): void {
    this.filters.reset({ closingSoon: true, sort: "deadline" });
  }

  /**
   * Presets the scholarship list to full funding.
   */
  protected presetFullFunding(): void {
    this.filters.reset({ fundingType: "full" });
  }
}
