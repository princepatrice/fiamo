import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { CatalogueService } from "../../../catalogue.service";
import { ROUTE_SEGMENTS } from "../../../constants";
import { I18nService } from "../../../i18n.service";
import { ProfileService } from "../../../profile.service";
import { ScholarshipFiltersService } from "../../../scholarship-filters.service";
import { ScholarshipCardComponent } from "../../../shared/components/scholarship-card/scholarship-card";
import { UniversityCardComponent } from "../../../shared/components/university-card/university-card";
import { startOfToday } from "../../../shared/helpers/dates/deadline";
import {
  recommendScholarships,
  recommendUniversities,
} from "../../../shared/helpers/eligibility/recommendations";
import { profileChips } from "../../../shared/helpers/profile/profile-labels";

/**
 * Recommended scholarships shown on the home page.
 */
const SCHOLARSHIP_COUNT = 4;

/**
 * Recommended universities shown on the home page.
 */
const UNIVERSITY_COUNT = 3;

/**
 * The home "Pour toi" section. With a saved profile: the profile as chips,
 * an edit button, and the best-matching scholarships and universities.
 * Without one: a call to answer the 6 questions.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "block" },
  imports: [RouterLink, ScholarshipCardComponent, UniversityCardComponent],
  selector: "app-for-you",
  templateUrl: "./for-you.html",
})
export class ForYouComponent {
  /**
   * Language, strings and links.
   */
  protected readonly i18n = inject(I18nService);

  /**
   * The student's profile and the wizard.
   */
  protected readonly profileService = inject(ProfileService);

  /**
   * Catalogue lists and lookups.
   */
  private readonly catalogue = inject(CatalogueService);

  /**
   * Scholarship filters, preset by "Voir tout".
   */
  private readonly filters = inject(ScholarshipFiltersService);

  /**
   * The profile as readable chips; empty without profile.
   */
  protected readonly chips = computed(() => {
    const profile = this.profileService.profile();
    return profile
      ? profileChips(profile, this.i18n.t(), {
          countries: this.catalogue.countryByCode(),
          fields: this.catalogue.fieldById(),
          language: this.i18n.language(),
        })
      : [];
  });

  /**
   * Best-matching open scholarships.
   */
  protected readonly scholarships = computed(() => {
    const profile = this.profileService.profile();
    if (!profile) {
      return [];
    }
    return recommendScholarships(
      this.catalogue.scholarships(),
      profile,
      startOfToday(),
    )
      .slice(0, SCHOLARSHIP_COUNT)
      .map(([item]) => item);
  });

  /**
   * Best-matching universities.
   */
  protected readonly universities = computed(() => {
    const profile = this.profileService.profile();
    if (!profile) {
      return [];
    }
    return recommendUniversities(
      this.catalogue.universities(),
      profile,
      this.catalogue.livingCost(),
    )
      .slice(0, UNIVERSITY_COUNT)
      .map(([item]) => item);
  });

  /**
   * Link to the scholarship list.
   */
  protected readonly listLink = computed(() =>
    this.i18n.link(ROUTE_SEGMENTS.scholarships),
  );

  /**
   * Presets the list to compatible scholarships sorted by match before
   * "Voir tout" navigates.
   */
  protected presetCompatible(): void {
    this.filters.reset({ onlyCompatible: true, sort: "match" });
  }
}
