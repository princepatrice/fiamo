import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { environment } from "../../../environments/environment";
import { ROUTE_SEGMENTS } from "../../constants";
import { I18nService } from "../../i18n.service";

/**
 * The green footer: what Fiamo is, contact status, disclaimer, links to the
 * about and guide pages, and the sample-mode note when it applies.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "site-footer band block" },
  imports: [RouterLink],
  selector: "app-site-footer",
  template: `@let t = i18n.t();
    <div class="wrap grid2">
      <div>
        <h2 class="text-2xl">Fiamo</h2>
        <p>{{ t.tagline }}</p>
        <p>{{ t.footerAbout }}</p>
        <p>{{ t.footerContact }}</p>
      </div>
      <div>
        <p>{{ t.footerDisclaimer }}</p>
        @if (sampleMode) {
          <p>{{ t.sampleModeNote }}</p>
        }
        <p class="flex flex-wrap gap-x-4">
          <a
            class="inline-flex min-h-11 items-center"
            [routerLink]="i18n.link(segments.about)"
            >{{ t.navAbout }}</a
          >
          <a
            class="inline-flex min-h-11 items-center"
            [routerLink]="i18n.link(segments.guides)"
            >{{ t.navGuides }}</a
          >
        </p>
      </div>
    </div>`,
})
export class SiteFooterComponent {
  /**
   * Language, strings and links.
   */
  protected readonly i18n = inject(I18nService);

  /**
   * Top-level path segments.
   */
  protected readonly segments = ROUTE_SEGMENTS;

  /**
   * True when the fictional sample catalogue is served.
   */
  protected readonly sampleMode = environment.useSampleData;
}
