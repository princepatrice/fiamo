import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from "@angular/core";
import type { OpenToTogolese } from "@shared/shared-interfaces";
import { I18nService } from "../../../i18n.service";

/**
 * The "Ouvert aux étudiants togolais" badge: ✓ yes, ✕ no, ? à vérifier.
 * Shown on every scholarship card and page.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "app-togolese-badge",
  template: `<span class="tag" [class]="tone()">{{ label() }}</span>`,
})
export class TogoleseBadgeComponent {
  /**
   * The listing's openToTogolese value.
   */
  readonly value = input.required<OpenToTogolese>();

  /**
   * Interface strings.
   */
  private readonly i18n = inject(I18nService);

  /**
   * Colour class of the badge.
   */
  protected readonly tone = computed(() => {
    const value = this.value();
    return value === "yes" ? "tag ok" : value === "no" ? "tag no" : "tag chk";
  });

  /**
   * Symbol and text of the badge.
   */
  protected readonly label = computed(() => {
    const t = this.i18n.t();
    const value = this.value();
    if (value === "yes") {
      return `✓ ${t.togoleseYes}`;
    }
    return value === "no" ? `✕ ${t.togoleseNo}` : `? ${t.togoleseCheck}`;
  });
}
