import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import type {
  ScholarshipSummary,
  UniversitySummary,
} from "@shared/shared-interfaces";
import { CatalogueService } from "../../../catalogue.service";
import { ROUTE_SEGMENTS } from "../../../constants";
import { I18nService } from "../../../i18n.service";
import { ProfileService } from "../../../profile.service";
import { daysUntil, startOfToday } from "../../helpers/dates/deadline";
import { scholarshipMatch } from "../../helpers/eligibility/match-score";
import { scholarshipCriteria } from "../../helpers/eligibility/scholarship-criteria";
import { formatMoney } from "../../helpers/money/format-money";
import { LocalizedPipe } from "../../pipes/localized.pipe";
import { LongDatePipe } from "../../pipes/long-date.pipe";
import { EligibilityBadgeComponent } from "../badges/eligibility-badge";
import { TogoleseBadgeComponent } from "../badges/togolese-badge";
import { CountryFlagComponent } from "../country-flag/country-flag";
import { MatchRingComponent } from "../match-ring/match-ring";
import { UniversityPhotoComponent } from "../university-photo/university-photo";

/**
 * Days of countdown the deadline bar spans: a full bar means this many days
 * or more remain.
 */
const COUNTDOWN_SPAN_DAYS = 90;

/**
 * Most letters in a funder's badge.
 */
const MAX_BADGE_LETTERS = 4;

/**
 * A funder name this short (an acronym such as DAAD) is its own badge.
 */
const ACRONYM_MAX_LENGTH = 5;

/**
 * Separators between the words of a funder name.
 */
const NAME_WORD_SEPARATOR = /[\s\-–—()/']+/;

/**
 * A word starting with a capital letter (in any script).
 */
const CAPITALIZED_WORD = /^\p{Lu}/u;

/**
 * Words this short ("de", "des", "and") are skipped when no capitalized
 * words name the funder.
 */
const MINOR_WORD_LENGTH = 3;

/**
 * A scholarship card in one of two layouts. With a linked university that
 * has a photo: that real photo on top (with its credit), the deadline pill
 * and the match ring over it. Otherwise a "scholarship profile": the
 * funder's badge, key facts (monthly allowance, levels, destinations) and
 * a deadline countdown bar, with no decorative picture. Both show the
 * "Exemple" tag on sample data and the badges a student must see at a
 * glance (eligibility, open to Togolese, funding).
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "contents" },
  imports: [
    CountryFlagComponent,
    EligibilityBadgeComponent,
    LocalizedPipe,
    LongDatePipe,
    MatchRingComponent,
    RouterLink,
    TogoleseBadgeComponent,
    UniversityPhotoComponent,
  ],
  selector: "app-scholarship-card",
  templateUrl: "./scholarship-card.html",
})
export class ScholarshipCardComponent {
  /**
   * The scholarship shown.
   */
  readonly scholarship = input.required<ScholarshipSummary>();

  /**
   * Position in the list, staggering the entrance animation.
   */
  readonly index = input(0);

  /**
   * Language, strings and links.
   */
  protected readonly i18n = inject(I18nService);

  /**
   * The student's profile.
   */
  private readonly profile = inject(ProfileService).profile;

  /**
   * The loaded catalogue.
   */
  private readonly catalogue = inject(CatalogueService);

  /**
   * Countries, for names and flags.
   */
  protected readonly countries = this.catalogue.countryByCode;

  /**
   * The first linked university that has a photo, which switches the card
   * to its photo layout; null when none has one.
   */
  protected readonly photoUniversity = computed(() =>
    firstWithPhoto(
      this.scholarship().universityIds,
      this.catalogue.universityById(),
    ),
  );

  /**
   * Monthly allowance formatted in its currency; null when none.
   */
  protected readonly stipend = computed(() => {
    const money = this.scholarship().monthlyStipend;
    return money ? formatMoney(money, this.i18n.language()) : null;
  });

  /**
   * The funder's badge letters (its acronym, or its words' initials).
   */
  protected readonly funderBadge = computed(() =>
    badgeLetters(this.scholarship().funder),
  );

  /**
   * Width of the countdown bar (share of COUNTDOWN_SPAN_DAYS left), null
   * when the deadline is unknown or past.
   */
  protected readonly countdownWidth = computed(() => {
    const days = this.daysLeft();
    if (days === null || days < 0) return null;
    return `${Math.min(days / COUNTDOWN_SPAN_DAYS, 1) * 100}%`;
  });

  /**
   * Days left before the deadline; null when not announced.
   */
  protected readonly daysLeft = computed(() => {
    const deadline = this.scholarship().deadline;
    return deadline ? daysUntil(deadline, startOfToday()) : null;
  });

  /**
   * Criteria checked against the profile, null without profile.
   */
  protected readonly criteria = computed(() => {
    const profile = this.profile();
    return profile ? scholarshipCriteria(this.scholarship(), profile) : null;
  });

  /**
   * Match score, null without profile or when not recommendable.
   */
  protected readonly match = computed(() => {
    const profile = this.profile();
    return profile
      ? scholarshipMatch(this.scholarship(), profile, startOfToday())
      : null;
  });

  /**
   * Link to the detail page.
   */
  protected readonly link = computed(() =>
    this.i18n.link(ROUTE_SEGMENTS.scholarships, this.scholarship().id),
  );
}

/**
 * The first of `ids` whose university is published with a photo.
 */
function firstWithPhoto(
  ids: readonly string[],
  universities: ReadonlyMap<string, UniversitySummary>,
): UniversitySummary | null {
  for (const id of ids) {
    const university = universities.get(id);
    if (university?.photo) return university;
  }
  return null;
}

/**
 * Badge letters for a funder: a short name (an acronym) as is, else the
 * initials of its capitalized words ("China Scholarship Council" → CSC),
 * else of its longer words, at most MAX_BADGE_LETTERS, upper-cased.
 */
function badgeLetters(funder: string): string {
  const name = funder.trim();
  if (name.length <= ACRONYM_MAX_LENGTH) return name.toUpperCase();
  const words = name.split(NAME_WORD_SEPARATOR).filter(Boolean);
  const capitalized = words.filter((word) => CAPITALIZED_WORD.test(word));
  const picked =
    capitalized.length >= 2
      ? capitalized
      : words.filter((word) => word.length > MINOR_WORD_LENGTH);
  const letters = picked.map((word) => word[0]).join("");
  return (letters || name).slice(0, MAX_BADGE_LETTERS).toUpperCase();
}
