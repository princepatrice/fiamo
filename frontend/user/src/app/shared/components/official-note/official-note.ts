import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { I18nService } from "../../../i18n.service";

/**
 * The yellow reminder box: "Vérifiez toujours les informations sur le site
 * officiel avant de postuler." Placed on lists, detail pages and the home.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "block" },
  selector: "app-official-note",
  template: `<div class="warn">
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <path
        d="M10 2 19 18H1Z"
        fill="#ffce00"
        stroke="#7a5d00"
        stroke-width="1.5"
      />
      <path
        d="M10 8v4m0 2.5v.5"
        stroke="#1d1600"
        stroke-width="2"
        stroke-linecap="round"
      />
    </svg>
    <span>{{ i18n.t().siteNote }}</span>
  </div>`,
})
export class OfficialNoteComponent {
  /**
   * Interface strings.
   */
  protected readonly i18n = inject(I18nService);
}
