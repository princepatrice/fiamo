import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
} from "@angular/core";
import { Router } from "@angular/router";
import type {
  LanguageTestKind,
  ScholarshipSummary,
  StudyLevel,
} from "@shared/shared-interfaces";
import type {
  CriterionStatus,
  ProfileDraft,
  StudentProfile,
} from "../../app-interfaces";
import { CatalogueService } from "../../catalogue.service";
import { ROUTE_SEGMENTS } from "../../constants";
import { clampAge, emptyProfileDraft } from "../../helpers/normalize-profile";
import { I18nService } from "../../i18n.service";
import { ProfileService } from "../../profile.service";
import { MatchRingComponent } from "../../shared/components/match-ring/match-ring";
import { SceneComponent } from "../../shared/components/scene/scene";
import { CountryFlagComponent } from "../../shared/components/country-flag/country-flag";
import { startOfToday } from "../../shared/helpers/dates/deadline";
import { eligibilitySummary } from "../../shared/helpers/eligibility/describe-criterion";
import {
  recommendScholarships,
  recommendUniversities,
} from "../../shared/helpers/eligibility/recommendations";
import { scholarshipCriteria } from "../../shared/helpers/eligibility/scholarship-criteria";
import { verdictOf } from "../../shared/helpers/eligibility/verdict";
import { profileChips } from "../../shared/helpers/profile/profile-labels";
import { LocalizedPipe } from "../../shared/pipes/localized.pipe";
import {
  averageChoices,
  budgetChoices,
  englishChoices,
  experienceChoices,
  heldChoices,
  levelChoices,
  teachingChoices,
} from "./helpers/wizard-choices";

/**
 * Number of questions; steps 1 to 6 are questions, 0 is the welcome,
 * 7 the "finding" animation and 8 the results.
 */
const QUESTION_COUNT = 6;
const FINDING_STEP = QUESTION_COUNT + 1;
const RESULTS_STEP = QUESTION_COUNT + 2;

/**
 * Scene drawn above each step, by step index (order carries meaning).
 */
const STEP_SCENES = ["FR", "CA", "DE", "GB", "MA", "CN", "US", "BE", "FR"];

/**
 * Pause after picking a level before moving on, and length of the
 * "finding" animation (shortened under reduced motion), in milliseconds.
 */
const LEVEL_ADVANCE_MS = 280;
const FINDING_MS = 1400;
const FINDING_REDUCED_MS = 200;

/**
 * Recommendations shown on the results screen.
 */
const RESULTS_SHOWN = 3;

/**
 * One recommended scholarship on the results screen.
 */
interface WizardResultRow {
  code: string;
  id: string;
  match: number;
  name: string;
  summary: string;
  verdict: CriterionStatus;
}

/**
 * Data of the results screen: profile chips, counts and the top rows.
 */
interface WizardResults {
  chips: string[];
  eligible: number;
  rows: WizardResultRow[];
  total: number;
  universities: number;
}

/**
 * The 6-question "Mon profil" wizard (no name asked, answers kept on the
 * device): level, fields, countries, background (average, age,
 * experience), languages and yearly budget, then a results screen with the
 * best matches and what is missing for each.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CountryFlagComponent,
    LocalizedPipe,
    MatchRingComponent,
    SceneComponent,
  ],
  selector: "app-profile-wizard",
  templateUrl: "./profile-wizard.html",
})
export class ProfileWizardComponent {
  /**
   * Language and strings.
   */
  protected readonly i18n = inject(I18nService);

  /**
   * Countries and fields to choose from.
   */
  protected readonly catalogue = inject(CatalogueService);

  /**
   * Saved profile and wizard state.
   */
  private readonly profiles = inject(ProfileService);

  /**
   * Router, to open results.
   */
  private readonly router = inject(Router);

  /**
   * Injector for post-render focus.
   */
  private readonly injector = inject(Injector);

  /**
   * The wizard element, to move focus.
   */
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /**
   * Total number of questions, for the progress bars.
   */
  protected readonly questionCount = QUESTION_COUNT;

  /**
   * Step indexes used by the template.
   */
  protected readonly steps = { finding: FINDING_STEP, results: RESULTS_STEP };

  /**
   * Current step; a returning student skips the welcome.
   */
  protected readonly step = signal(this.profiles.profile() ? 1 : 0);

  /**
   * Answers being edited.
   */
  protected readonly draft = signal<ProfileDraft>(
    this.profiles.profile() ?? emptyProfileDraft(),
  );

  /**
   * One progress bar per question.
   */
  protected readonly bars = Array.from(
    { length: QUESTION_COUNT },
    (_, i) => i + 1,
  );

  /**
   * Scene code of the current step.
   */
  protected readonly scene = computed(() => STEP_SCENES[this.step()]);

  /**
   * Choice lists in the current language.
   */
  protected readonly choices = computed(() => {
    const t = this.i18n.t();
    return {
      average: averageChoices(t),
      budget: budgetChoices(t, this.i18n.language()),
      english: englishChoices(t),
      experience: experienceChoices(),
      held: heldChoices(t),
      level: levelChoices(t),
      teaching: teachingChoices(t),
    };
  });

  /**
   * Recommendations for the saved profile, for the results screen.
   */
  protected readonly results = computed(() => {
    const profile = this.profiles.profile();
    return profile ? this.recommend(profile) : null;
  });

  /**
   * Picks the level and moves on after a short pause.
   */
  protected setLevel(level: StudyLevel): void {
    this.patch({ level });
    setTimeout(() => {
      if (this.step() === 1) {
        this.goTo(2);
      }
    }, LEVEL_ADVANCE_MS);
  }

  /**
   * Changes some answers.
   */
  protected patch(change: Partial<ProfileDraft>): void {
    this.draft.update((draft) => ({ ...draft, ...change }));
  }

  /**
   * Adds or removes a field; an empty list means "not sure yet".
   */
  protected toggleField(id: string): void {
    this.patch({ fieldIds: toggled(this.draft().fieldIds, id) });
  }

  /**
   * Adds or removes a country; an empty list means "anywhere".
   */
  protected toggleCountry(code: string): void {
    this.patch({ countryCodes: toggled(this.draft().countryCodes, code) });
  }

  /**
   * Adds or removes a held language certificate.
   */
  protected toggleHeld(kind: LanguageTestKind): void {
    this.patch({
      heldCertificates: toggled(this.draft().heldCertificates, kind),
    });
  }

  /**
   * Sets the age from the field or the − / + buttons, within bounds.
   */
  protected setAge(age: number): void {
    this.patch({ age: clampAge(age) });
  }

  /**
   * Moves forward; after the last question, saves and shows results.
   */
  protected next(): void {
    if (this.step() === QUESTION_COUNT) {
      this.finish();
      return;
    }
    this.goTo(this.step() + 1);
  }

  /**
   * Moves back; from the results, back to the last question.
   */
  protected previous(): void {
    const step = this.step();
    this.goTo(step === RESULTS_STEP ? QUESTION_COUNT : Math.max(0, step - 1));
  }

  /**
   * Closes the wizard ("Plus tard", backdrop).
   */
  protected close(): void {
    this.profiles.closeWizard();
  }

  /**
   * Closes and shows the "Pour toi" section of the home page.
   */
  protected seeRecommendations(): void {
    this.close();
    void this.router.navigate(this.i18n.link(), { fragment: "pour-toi" });
  }

  /**
   * Closes and opens a recommended scholarship.
   */
  protected openScholarship(id: string): void {
    this.close();
    void this.router.navigate(this.i18n.link(ROUTE_SEGMENTS.scholarships, id));
  }

  /**
   * The profile as chips, for the results screen.
   */
  private chips(profile: StudentProfile): string[] {
    return profileChips(profile, this.i18n.t(), {
      countries: this.catalogue.countryByCode(),
      fields: this.catalogue.fieldById(),
      language: this.i18n.language(),
    });
  }

  /**
   * Saves the answers, plays the "finding" step, then shows results.
   */
  private finish(): void {
    const draft = this.draft();
    if (!draft.level) {
      return;
    }
    this.profiles.save({ ...draft, level: draft.level });
    this.goTo(FINDING_STEP);
    const reduced = globalThis.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    setTimeout(
      () => this.goTo(RESULTS_STEP),
      reduced ? FINDING_REDUCED_MS : FINDING_MS,
    );
  }

  /**
   * Shows a step and focuses its first control.
   */
  private goTo(step: number): void {
    this.step.set(step);
    afterNextRender(() => this.focusFirst(), { injector: this.injector });
  }

  /**
   * Focuses the selected choice, or the first button of the step.
   */
  private focusFirst(): void {
    const root = this.host.nativeElement;
    const target =
      root.querySelector<HTMLElement>(".body [aria-pressed=true]") ??
      root.querySelector<HTMLElement>(".body button, .foot .btn");
    target?.focus({ preventScroll: true });
  }

  /**
   * Builds the results screen data for a saved profile.
   */
  private recommend(profile: StudentProfile): WizardResults {
    const rows = this.scholarshipRows(profile);
    const universities = recommendUniversities(
      this.catalogue.universities(),
      profile,
      this.catalogue.livingCost(),
    );
    return {
      chips: this.chips(profile),
      eligible: rows.filter((row) => row.verdict === "ok").length,
      rows: rows.slice(0, RESULTS_SHOWN),
      total: rows.length,
      universities: universities.length,
    };
  }

  /**
   * Recommended scholarships, best first, with their eligibility text.
   */
  private scholarshipRows(profile: StudentProfile): WizardResultRow[] {
    const scored = recommendScholarships(
      this.catalogue.scholarships(),
      profile,
      startOfToday(),
    );
    return scored.map(([scholarship, match]) =>
      this.resultRow(scholarship, match, profile),
    );
  }

  /**
   * One results-screen row: the scholarship, its score and its
   * eligibility in words.
   */
  private resultRow(
    scholarship: ScholarshipSummary,
    match: number,
    profile: StudentProfile,
  ): WizardResultRow {
    const criteria = scholarshipCriteria(scholarship, profile);
    return {
      code: scholarship.destinationCountryCodes[0] ?? "",
      id: scholarship.id,
      match,
      name: this.i18n.text(scholarship.name),
      summary: eligibilitySummary(
        criteria,
        this.i18n.t(),
        this.i18n.language(),
      ),
      verdict: verdictOf(criteria),
    };
  }
}

/**
 * Returns the list with the value added, or removed when present.
 */
function toggled<T>(list: T[], value: T): T[] {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}
