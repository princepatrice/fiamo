import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import type { CoverageItem, Scholarship } from "@shared/shared-interfaces";
import { ROUTE_SEGMENTS } from "../../constants";
import { DocumentProgressService } from "../../document-progress.service";
import { I18nService } from "../../i18n.service";
import { ProfileService } from "../../profile.service";
import { SeoService } from "../../seo.service";
import { TogoleseBadgeComponent } from "../../shared/components/badges/togolese-badge";
import { CountryFlagComponent } from "../../shared/components/country-flag/country-flag";
import { CriteriaListComponent } from "../../shared/components/criteria-list/criteria-list";
import { LoadErrorComponent } from "../../shared/components/load-error/load-error";
import { OfficialNoteComponent } from "../../shared/components/official-note/official-note";
import { SceneComponent } from "../../shared/components/scene/scene";
import { daysUntil, startOfToday } from "../../shared/helpers/dates/deadline";
import { scholarshipCriteria } from "../../shared/helpers/eligibility/scholarship-criteria";
import { eligibilitySummary } from "../../shared/helpers/eligibility/describe-criterion";
import { loadDetail } from "../../shared/helpers/loading/load-detail";
import { formatMoney } from "../../shared/helpers/money/format-money";
import { pickText } from "../../shared/helpers/text/pick-text";
import { FcfaPipe } from "../../shared/pipes/fcfa.pipe";
import { LocalizedPipe } from "../../shared/pipes/localized.pipe";
import { LongDatePipe } from "../../shared/pipes/long-date.pipe";
import { pathwayRows } from "./helpers/pathway-rows";

/**
 * Every coverage item, in the order shown in the checklist (order carries
 * meaning: the costs students ask about first).
 */
const ALL_COVERAGE: readonly CoverageItem[] = [
  "tuition",
  "monthly_allowance",
  "housing",
  "flight",
  "health_insurance",
  "language_course",
];

/**
 * A scholarship's page: cover, key facts, eligibility checked against the
 * profile, who can apply, coverage, a document checklist remembered on the
 * device, application steps, what is left to pay at each possible
 * university, and the official link with its last verification date.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CountryFlagComponent,
    CriteriaListComponent,
    FcfaPipe,
    LoadErrorComponent,
    LocalizedPipe,
    LongDatePipe,
    OfficialNoteComponent,
    RouterLink,
    SceneComponent,
    TogoleseBadgeComponent,
  ],
  selector: "app-scholarship-detail-page",
  templateUrl: "./scholarship-detail.html",
})
export class ScholarshipDetailPage {
  /**
   * Scholarship id from the route.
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
   * Ticked documents, remembered on the device.
   */
  private readonly documentProgress = inject(DocumentProgressService);

  /**
   * The remote load of this scholarship.
   */
  protected readonly loader = loadDetail("getScholarship", () => ({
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
   * Countries of the scholarship by code.
   */
  protected readonly countryByCode = computed(
    () => new Map((this.detail()?.countries ?? []).map((c) => [c.code, c])),
  );

  /**
   * Days left before the deadline; null when unknown or not loaded.
   */
  protected readonly daysLeft = computed(() => {
    const deadline = this.detail()?.scholarship.deadline;
    return deadline ? daysUntil(deadline, startOfToday()) : null;
  });

  /**
   * Criteria checked against the profile; null without profile.
   */
  protected readonly criteria = computed(() => {
    const scholarship = this.detail()?.scholarship;
    const profile = this.profileService.profile();
    return scholarship && profile
      ? scholarshipCriteria(scholarship, profile)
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
   * Monthly stipend formatted in its currency; null when none.
   */
  protected readonly stipend = computed(() => {
    const money = this.detail()?.scholarship.monthlyStipend;
    return money ? formatMoney(money, this.i18n.language()) : null;
  });

  /**
   * Every coverage item with whether this scholarship covers it.
   */
  protected readonly coverage = computed(() => {
    const covered = this.detail()?.scholarship.coverageItems ?? [];
    return ALL_COVERAGE.map((item) => ({
      covered: covered.includes(item),
      item,
    }));
  });

  /**
   * Indexes of the documents ticked as ready, reread per scholarship.
   */
  protected readonly ticked = linkedSignal(() => {
    const scholarship = this.detail()?.scholarship;
    return scholarship ? this.documentProgress.read(scholarship.id) : [];
  });

  /**
   * Share of documents ready, in percent.
   */
  protected readonly progress = computed(() => {
    const total = this.detail()?.scholarship.requiredDocuments.length ?? 0;
    return total ? Math.round((this.ticked().length / total) * 100) : 0;
  });

  /**
   * Possible universities with what is left to pay there per year.
   */
  protected readonly pathway = computed(() => {
    const detail = this.detail();
    if (!detail) {
      return [];
    }
    const living = new Map(
      detail.countries.map((c) => [c.code, c.estimatedLivingCostXofPerYear]),
    );
    return pathwayRows(detail.universities, detail.scholarship, living);
  });

  /**
   * Route segments, for template links.
   */
  protected readonly segments = ROUTE_SEGMENTS;

  /**
   * Keeps the title and description in step with the loaded scholarship.
   */
  constructor() {
    const seo = inject(SeoService);
    effect(() => {
      const scholarship = this.detail()?.scholarship;
      if (scholarship) {
        seo.update(...this.seoText(scholarship));
      } else if (this.loader.state().status === "error") {
        seo.update(this.i18n.t().scholarshipsTitle, this.i18n.t().notFound);
      }
    });
  }

  /**
   * Ticks or unticks a document and remembers it on the device.
   */
  protected toggleDocument(index: number, checked: boolean): void {
    const scholarship = this.detail()?.scholarship;
    if (!scholarship) {
      return;
    }
    const others = this.ticked().filter((value) => value !== index);
    const next = checked ? [...others, index].sort((a, b) => a - b) : others;
    this.ticked.set(next);
    this.documentProgress.write(scholarship.id, next);
  }

  /**
   * Page title and description of a scholarship.
   */
  private seoText(scholarship: Scholarship): [string, string] {
    const language = this.i18n.language();
    return [
      pickText(scholarship.name, language),
      `${scholarship.funder} · ${pickText(scholarship.coverage, language)}`,
    ];
  }
}
