import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import type { UniversitySummary } from "@shared/shared-interfaces";
import { CatalogueService } from "../../../catalogue.service";
import { ROUTE_SEGMENTS } from "../../../constants";
import { I18nService } from "../../../i18n.service";
import { ProfileService } from "../../../profile.service";
import { universityMatch } from "../../helpers/eligibility/match-score";
import { universityCriteria } from "../../helpers/eligibility/university-criteria";
import { universityYearlyCostXof } from "../../helpers/money/university-cost";
import { FcfaPipe } from "../../pipes/fcfa.pipe";
import { LocalizedPipe } from "../../pipes/localized.pipe";
import { EligibilityBadgeComponent } from "../badges/eligibility-badge";
import { CountryFlagComponent } from "../country-flag/country-flag";
import { MatchRingComponent } from "../match-ring/match-ring";
import { UniversityPhotoComponent } from "../university-photo/university-photo";

/**
 * A university card: real photo (else the country scene), "Exemple" tag, match ring,
 * eligibility badge, levels, teaching languages, admission tags
 * (preparatory year, need-blind, fee waiver, no test) and the estimated
 * yearly cost in FCFA.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "contents" },
  imports: [
    CountryFlagComponent,
    EligibilityBadgeComponent,
    FcfaPipe,
    LocalizedPipe,
    MatchRingComponent,
    RouterLink,
    UniversityPhotoComponent,
  ],
  selector: "app-university-card",
  templateUrl: "./university-card.html",
})
export class UniversityCardComponent {
  /**
   * The university shown.
   */
  readonly university = input.required<UniversitySummary>();

  /**
   * Position in the list, staggering the entrance animation.
   */
  readonly index = input(0);

  /**
   * Language, strings and links.
   */
  protected readonly i18n = inject(I18nService);

  /**
   * The loaded catalogue (countries and living costs).
   */
  protected readonly catalogue = inject(CatalogueService);

  /**
   * The student's profile.
   */
  private readonly profile = inject(ProfileService).profile;

  /**
   * The country's yearly living cost in FCFA (0 when unknown).
   */
  private readonly living = computed(
    () => this.catalogue.livingCost().get(this.university().countryCode) ?? 0,
  );

  /**
   * Estimated yearly cost, null when tuition is unknown.
   */
  protected readonly cost = computed(() =>
    universityYearlyCostXof(this.university(), this.living()),
  );

  /**
   * Criteria checked against the profile, null without profile.
   */
  protected readonly criteria = computed(() => {
    const profile = this.profile();
    return profile
      ? universityCriteria(this.university(), profile, this.living())
      : null;
  });

  /**
   * Match score, null without profile or when not recommendable.
   */
  protected readonly match = computed(() => {
    const profile = this.profile();
    return profile
      ? universityMatch(this.university(), profile, this.living())
      : null;
  });

  /**
   * Link to the detail page.
   */
  protected readonly link = computed(() =>
    this.i18n.link(ROUTE_SEGMENTS.universities, this.university().id),
  );
}
