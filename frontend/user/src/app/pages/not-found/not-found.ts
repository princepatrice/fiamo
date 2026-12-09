import {
  ChangeDetectionStrategy,
  Component,
  RESPONSE_INIT,
  effect,
  inject,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { ROUTE_SEGMENTS } from "../../constants";
import { I18nService } from "../../i18n.service";
import { SeoService } from "../../seo.service";
import { logDebug } from "../../shared/helpers/logging/logger";

/**
 * HTTP status the server answers for unknown pages.
 */
const NOT_FOUND_STATUS = 404;

/**
 * Page shown for unknown URLs, with links back to the main sections. When
 * rendered on the server the response carries a 404 status so search
 * engines drop the URL.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  selector: "app-not-found-page",
  template: `@let t = i18n.t();
    <section class="band">
      <div class="wrap text-center">
        <h1>404</h1>
        <p class="lead mx-auto">{{ t.notFound }}</p>
        <div class="mt-6 flex flex-wrap justify-center gap-3">
          <a class="btn g" [routerLink]="i18n.link()">{{ t.navHome }}</a>
          <a class="btn" [routerLink]="i18n.link(segments.scholarships)">{{
            t.navScholarships
          }}</a>
        </div>
      </div>
    </section>`,
})
export class NotFoundPage {
  /**
   * Language, strings and links.
   */
  protected readonly i18n = inject(I18nService);

  /**
   * Route segments, for template links.
   */
  protected readonly segments = ROUTE_SEGMENTS;

  /**
   * Sets the 404 status during SSR and keeps the title in the current
   * language.
   */
  constructor() {
    const response = inject(RESPONSE_INIT, { optional: true });
    if (response) {
      response.status = NOT_FOUND_STATUS;
      logDebug("NotFoundPage", "answering 404 on the server");
    }
    const seo = inject(SeoService);
    effect(() => seo.update(this.i18n.t().notFound, this.i18n.t().notFound));
  }
}
