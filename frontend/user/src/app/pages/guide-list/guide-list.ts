import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import type { GuideCategory } from "@shared/shared-interfaces";
import { CatalogueService } from "../../catalogue.service";
import { ROUTE_SEGMENTS } from "../../constants";
import { I18nService } from "../../i18n.service";
import { SeoService } from "../../seo.service";
import { LoadErrorComponent } from "../../shared/components/load-error/load-error";
import { guideIcon } from "../../shared/helpers/art/guide-icon";
import { LocalizedPipe } from "../../shared/pipes/localized.pipe";

/**
 * Categories in the order a student meets them (order carries meaning):
 * documents, language tests, application, visa.
 */
const CATEGORY_ORDER: readonly GuideCategory[] = [
  "documents",
  "language_tests",
  "application",
  "visa",
];

/**
 * The guides page: every published guide from the catalogue, grouped by
 * category in the order of the journey abroad.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LoadErrorComponent, LocalizedPipe, RouterLink],
  selector: "app-guide-list-page",
  templateUrl: "./guide-list.html",
})
export class GuideListPage {
  /**
   * Language, strings and links.
   */
  protected readonly i18n = inject(I18nService);

  /**
   * Catalogue state and guides.
   */
  protected readonly catalogue = inject(CatalogueService);

  /**
   * Non-empty categories with their guides and icon.
   */
  protected readonly groups = computed(() => {
    const guides = this.catalogue.guides();
    return CATEGORY_ORDER.map((category) => ({
      category,
      guides: guides.filter((guide) => guide.category === category),
      icon: guideIcon(category),
    })).filter((group) => group.guides.length > 0);
  });

  /**
   * Route segments, for template links.
   */
  protected readonly segments = ROUTE_SEGMENTS;

  /**
   * Keeps the title and description in the current language.
   */
  constructor() {
    const seo = inject(SeoService);
    effect(() => {
      const t = this.i18n.t();
      seo.update(t.guidesTitle, t.seoGuidesDescription);
    });
  }
}
