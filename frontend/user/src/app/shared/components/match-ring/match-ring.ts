import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from "@angular/core";
import { I18nService } from "../../../i18n.service";

/**
 * A ring showing the match score out of 100, filled in brand green.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "contents" },
  selector: "app-match-ring",
  template: `<span
    class="ring"
    role="img"
    [attr.aria-label]="title()"
    [title]="title()"
    [style.background]="fill()"
    ><span aria-hidden="true">{{ score() }}%</span></span
  >`,
})
export class MatchRingComponent {
  /**
   * Match score, 0 to 100.
   */
  readonly score = input.required<number>();

  /**
   * Interface strings.
   */
  private readonly i18n = inject(I18nService);

  /**
   * Accessible label ("80 % de compatibilité").
   */
  protected readonly title = computed(() =>
    this.i18n.t().matchTitle(this.score()),
  );

  /**
   * Conic gradient drawing the filled share of the ring.
   */
  protected readonly fill = computed(
    () =>
      `conic-gradient(var(--color-brand-text) ${this.score()}%, var(--color-line) 0)`,
  );
}
