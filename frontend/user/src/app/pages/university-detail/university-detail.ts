import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import type { University, UniversityDetail } from "@shared/shared-interfaces";
import { ROUTE_SEGMENTS } from "../../constants";
import { I18nService } from "../../i18n.service";
import { ProfileService } from "../../profile.service";
import { SeoService } from "../../seo.service";
import { CountryFlagComponent } from "../../shared/components/country-flag/country-flag";
import { CountryRulesComponent } from "../../shared/components/country-rules/country-rules";
import { CriteriaListComponent } from "../../shared/components/criteria-list/criteria-list";
import { LoadErrorComponent } from "../../shared/components/load-error/load-error";
import { OfficialNoteComponent } from "../../shared/components/official-note/official-note";
import { ScholarshipCardComponent } from "../../shared/components/scholarship-card/scholarship-card";
import { UniversityPhotoComponent } from "../../shared/components/university-photo/university-photo";
import { startOfToday } from "../../shared/helpers/dates/deadline";
import { eligibilitySummary } from "../../shared/helpers/eligibility/describe-criterion";
import { universityCriteria } from "../../shared/helpers/eligibility/university-criteria";
import { loadDetail } from "../../shared/helpers/loading/load-detail";
import {
  formatMoney,
  formatTuitionRange,
} from "../../shared/helpers/money/format-money";
import { universityYearlyCostXof } from "../../shared/helpers/money/university-cost";
import { pickText } from "../../shared/helpers/text/pick-text";
import { FcfaPipe } from "../../shared/pipes/fcfa.pipe";
import { LocalizedPipe } from "../../shared/pipes/localized.pipe";
import { LongDatePipe } from "../../shared/pipes/long-date.pipe";
import { bestPathway } from "./helpers/best-pathway";

/**
 * A university's page: cover (real photo with its credit, else the
 * country scene), key facts, eligibility checked against the
 * profile, presentation and admission requirements, preparatory-year and
 * need-blind notes, programmes, the country's rules, a yearly cost
 * breakdown with the best scholarship pathway, its scholarships, and the
 * official links with the last verification date.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CountryFlagComponent,
    CountryRulesComponent,
    CriteriaListComponent,
    FcfaPipe,
    LoadErrorComponent,
    LocalizedPipe,
    LongDatePipe,
    OfficialNoteComponent,
    RouterLink,
    ScholarshipCardComponent,
    UniversityPhotoComponent,
  ],
  selector: "app-university-detail-page",
  templateUrl: "./university-detail.html",
})
export class UniversityDetailPage {
  /**
   * University id from the route.
   */
  readonly id = input.required<string>();

  /**
   * Language, strings and links.
   */
  protected readonly i18n = inject(I18nService);

  /**
   * The student's profile and the wizard.
   */
  protected readonly profileService = inject(ProfileService);

  /**
   * The remote load of this university.
   */
  protected readonly loader = loadDetail("getUniversity", () => ({
    id: this.id(),
  }));

  /**
   * The loaded detail, null while loading or on error.
   */
  protected readonly detail = computed(() => {
    const state = this.loader.state();
    return state.status === "ready" ? state.data : null;
  });

  /**
   * Criteria checked against the profile; null without profile.
   */
  protected readonly criteria = computed(() => {
    const detail = this.detail();
    const profile = this.profileService.profile();
    return detail && profile
      ? universityCriteria(detail.university, profile, livingOf(detail))
      : null;
  });

  /**
   * One-line verdict above the criteria list.
   */
  protected readonly verdict = computed(() => {
    const criteria = this.criteria();
    return criteria
      ? eligibilitySummary(criteria, this.i18n.t(), this.i18n.language())
      : null;
  });

  /**
   * Tuition as published (range in its currency); null when unknown.
   */
  protected readonly tuitionText = computed(() => {
    const university = this.detail()?.university;
    return university
      ? formatTuitionRange(university.tuitionRange, this.i18n.language())
      : null;
  });

  /**
   * Application fee as text: unknown, free, or the amount.
   */
  protected readonly feeText = computed(() => {
    const university = this.detail()?.university;
    const t = this.i18n.t();
    if (!university?.applicationFeeKnown) {
      return t.feeUnknown;
    }
    const fee = university.applicationFee;
    return fee && fee.amount > 0
      ? formatMoney(fee, this.i18n.language())
      : t.free;
  });

  /**
   * Yearly cost in FCFA (tuition plus living); null when unknown.
   */
  protected readonly total = computed(() => {
    const detail = this.detail();
    return detail
      ? universityYearlyCostXof(detail.university, livingOf(detail))
      : null;
  });

  /**
   * The scholarship leaving the least to pay here; null when none.
   */
  protected readonly pathway = computed(() => {
    const detail = this.detail();
    if (!detail) {
      return null;
    }
    return bestPathway(detail.university, detail.scholarships, {
      livingCostXof: livingOf(detail),
      today: startOfToday(),
    });
  });

  /**
   * Route segments, for template links.
   */
  protected readonly segments = ROUTE_SEGMENTS;

  /**
   * Keeps the title and description in step with the loaded university.
   */
  constructor() {
    const seo = inject(SeoService);
    effect(() => {
      const university = this.detail()?.university;
      if (university) {
        seo.update(university.name, this.seoDescription(university));
      } else if (this.loader.state().status === "error") {
        seo.update(this.i18n.t().universitiesTitle, this.i18n.t().notFound);
      }
    });
  }

  /**
   * Meta description of a university: city, then its presentation.
   */
  private seoDescription(university: University): string {
    const description = pickText(university.description, this.i18n.language());
    return `${university.name}, ${university.city} · ${description}`;
  }
}

/**
 * Yearly living cost of the university's country, in FCFA.
 */
function livingOf(detail: UniversityDetail): number {
  return detail.country.estimatedLivingCostXofPerYear;
}
