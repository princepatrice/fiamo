import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from "@angular/core";
import { Router } from "@angular/router";
import type { StudyLevel } from "@shared/shared-interfaces";
import type { SearchEntry } from "../../../app-interfaces";
import { ROUTE_SEGMENTS } from "../../../constants";
import { I18nService } from "../../../i18n.service";
import { ScholarshipFiltersService } from "../../../scholarship-filters.service";
import { SearchService } from "../../../search.service";
import { SceneComponent } from "../../../shared/components/scene/scene";
import { pickOption } from "../../../shared/helpers/text/pick-option";

/**
 * Suggestions shown per result group under the hero field.
 */
const SUGGESTIONS_PER_GROUP = 2;

/**
 * Study levels offered by the level select, in study order (order carries
 * meaning).
 */
const LEVELS: readonly StudyLevel[] = ["bachelor", "master", "phd"];

/**
 * The home hero search: free text with live suggestions across the
 * catalogue, plus a level select. Submitting opens the scholarship list
 * filtered by the text and level; picking a suggestion opens it directly.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SceneComponent],
  selector: "app-hero-search",
  templateUrl: "./hero-search.html",
})
export class HeroSearchComponent {
  /**
   * Language, strings and links.
   */
  protected readonly i18n = inject(I18nService);

  /**
   * Study levels of the select.
   */
  protected readonly levels = LEVELS;

  /**
   * Typed text.
   */
  protected readonly query = signal("");

  /**
   * Chosen level, "" for any.
   */
  protected readonly level = signal<StudyLevel | "">("");

  /**
   * Whether the suggestion list is shown.
   */
  protected readonly open = signal(false);

  /**
   * Highlighted suggestion, -1 for none.
   */
  protected readonly active = signal(-1);

  /**
   * Suggestions for the typed text; none while the field is empty.
   */
  protected readonly suggestions = computed<SearchEntry[]>(() =>
    this.query().trim()
      ? this.searchService.search(this.query(), SUGGESTIONS_PER_GROUP)
      : [],
  );

  /**
   * Catalogue search.
   */
  private readonly searchService = inject(SearchService);

  /**
   * Scholarship list filters the submit presets.
   */
  private readonly filters = inject(ScholarshipFiltersService);

  /**
   * Navigation.
   */
  private readonly router = inject(Router);

  /**
   * Stores the typed text and shows its suggestions.
   */
  protected onInput(value: string): void {
    this.query.set(value);
    this.active.set(-1);
    this.open.set(true);
  }

  /**
   * Arrow keys move through suggestions, Enter opens the highlighted one
   * (the form submits otherwise), Escape hides the list.
   */
  protected onKeydown(event: KeyboardEvent): void {
    const count = this.suggestions().length;
    if (event.key === "Escape") {
      this.open.set(false);
    } else if (
      count &&
      (event.key === "ArrowDown" || event.key === "ArrowUp")
    ) {
      event.preventDefault();
      this.open.set(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      this.active.update((index) => (index + step + count) % count);
    } else if (event.key === "Enter" && this.open() && this.active() >= 0) {
      event.preventDefault();
      this.pick(this.suggestions()[this.active()]);
    }
  }

  /**
   * Stores the chosen level; anything not a known level means "any".
   */
  protected onLevel(value: string): void {
    this.level.set(pickOption(LEVELS, value));
  }

  /**
   * Opens the scholarship list filtered by the text and level.
   */
  protected submit(event: Event): void {
    event.preventDefault();
    this.open.set(false);
    this.filters.reset({ level: this.level(), query: this.query().trim() });
    void this.router.navigate(this.i18n.link(ROUTE_SEGMENTS.scholarships));
  }

  /**
   * Opens a suggestion's page.
   */
  protected pick(entry: SearchEntry): void {
    this.open.set(false);
    void this.router.navigate(entry.link);
  }

  /**
   * Hides the list once focus has left the search, after a pending click
   * on a suggestion had time to land.
   */
  protected onFocusOut(event: FocusEvent, wrapper: HTMLElement): void {
    const next = event.relatedTarget;
    if (!(next instanceof Node) || !wrapper.contains(next)) {
      this.open.set(false);
    }
  }
}
