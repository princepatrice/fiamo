import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { environment } from "../../../environments/environment";
import { ROUTE_SEGMENTS } from "../../constants";
import { I18nService } from "../../i18n.service";
import { SeoService } from "../../seo.service";
import { LoadErrorComponent } from "../../shared/components/load-error/load-error";
import { OfficialNoteComponent } from "../../shared/components/official-note/official-note";
import { guideIcon } from "../../shared/helpers/art/guide-icon";
import { loadDetail } from "../../shared/helpers/loading/load-detail";
import { pickText } from "../../shared/helpers/text/pick-text";
import { LocalizedPipe } from "../../shared/pipes/localized.pipe";
import { LongDatePipe } from "../../shared/pipes/long-date.pipe";
import { parseMarkdown } from "./helpers/parse-markdown";
import { MarkdownSpansComponent } from "./markdown-spans/markdown-spans";

/**
 * A guide's page: category, title, the Markdown content rendered as
 * elements (never as raw HTML), its last update and the official-source
 * note. In sample mode a note says the guide is a draft to review, since
 * guides carry no isSampleData flag.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    LoadErrorComponent,
    LocalizedPipe,
    LongDatePipe,
    MarkdownSpansComponent,
    OfficialNoteComponent,
    RouterLink,
  ],
  selector: "app-guide-detail-page",
  templateUrl: "./guide-detail.html",
})
export class GuideDetailPage {
  /**
   * Guide id from the route.
   */
  readonly id = input.required<string>();

  /**
   * Language, strings and links.
   */
  protected readonly i18n = inject(I18nService);

  /**
   * Whether sample data is shown, for the draft note.
   */
  protected readonly sampleMode = environment.useSampleData;

  /**
   * The remote load of this guide.
   */
  protected readonly loader = loadDetail("getGuide", () => ({ id: this.id() }));

  /**
   * The guide content as renderable blocks; empty until loaded.
   */
  protected readonly blocks = computed(() => {
    const state = this.loader.state();
    return state.status === "ready"
      ? parseMarkdown(pickText(state.data.content, this.i18n.language()))
      : [];
  });

  /**
   * Sprite icon of the loaded guide's category.
   */
  protected readonly icon = computed(() => {
    const state = this.loader.state();
    return state.status === "ready" ? guideIcon(state.data.category) : null;
  });

  /**
   * Route segments, for template links.
   */
  protected readonly segments = ROUTE_SEGMENTS;

  /**
   * Keeps the title and description in step with the loaded guide.
   */
  constructor() {
    const seo = inject(SeoService);
    effect(() => {
      const state = this.loader.state();
      const t = this.i18n.t();
      if (state.status === "ready") {
        const title = pickText(state.data.title, this.i18n.language());
        seo.update(
          title,
          `${t.guideCategoryLabels[state.data.category]} · ${title}`,
        );
      } else if (state.status === "error") {
        seo.update(t.guidesTitle, t.notFound);
      }
    });
  }
}
