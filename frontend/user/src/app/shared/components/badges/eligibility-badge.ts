import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from "@angular/core";
import type { Criterion } from "../../../app-interfaces";
import { I18nService } from "../../../i18n.service";
import { eligibilitySummary } from "../../helpers/eligibility/describe-criterion";
import { verdictOf } from "../../helpers/eligibility/verdict";

/**
 * Symbol shown before each verdict.
 */
const VERDICT_SYMBOLS = { miss: "!", no: "✕", ok: "✓" } as const;

/**
 * Colour classes of each verdict.
 */
const VERDICT_TONES = {
  miss: "tag chk wrap",
  no: "tag no",
  ok: "tag ok",
} as const;

/**
 * The personal eligibility badge next to the Togolese badge:
 * "✓ Tu remplis les critères", "! Il te manque : …" or "✕ Hors critères".
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "app-eligibility-badge",
  template: `<span [class]="tone()">{{ symbol() }} {{ text() }}</span>`,
})
export class EligibilityBadgeComponent {
  /**
   * The criteria checked against the profile.
   */
  readonly criteria = input.required<Criterion[]>();

  /**
   * Interface strings and language.
   */
  private readonly i18n = inject(I18nService);

  /**
   * The overall verdict.
   */
  private readonly verdict = computed(() => verdictOf(this.criteria()));

  /**
   * Colour class.
   */
  protected readonly tone = computed(() => VERDICT_TONES[this.verdict()]);

  /**
   * Leading symbol.
   */
  protected readonly symbol = computed(() => VERDICT_SYMBOLS[this.verdict()]);

  /**
   * Badge text, listing what is missing.
   */
  protected readonly text = computed(() =>
    eligibilitySummary(this.criteria(), this.i18n.t(), this.i18n.language()),
  );
}
