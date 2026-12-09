import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
} from "@angular/core";
import { I18nService } from "../../../i18n.service";

/**
 * The failure box of a page: a plain message, the backend's correlation ID
 * for support when there is one, and a retry button.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "app-load-error",
  template: `<div class="error-box" role="alert">
    <b>{{ i18n.t().loadError }}</b>
    @if (correlationId(); as id) {
      <span class="meta">{{ i18n.t().errorReference(id) }}</span>
    }
    <button type="button" class="btn g" (click)="retry.emit()">
      {{ i18n.t().retry }}
    </button>
  </div>`,
})
export class LoadErrorComponent {
  /**
   * The backend's request reference, or null.
   */
  readonly correlationId = input<string | null>(null);

  /**
   * Emitted when the student asks to try again.
   */
  readonly retry = output();

  /**
   * Interface strings.
   */
  protected readonly i18n = inject(I18nService);
}
