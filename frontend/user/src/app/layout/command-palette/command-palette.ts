import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import type { SearchEntry } from "../../app-interfaces";
import { I18nService } from "../../i18n.service";
import { PaletteService } from "../../palette.service";
import { SearchService } from "../../search.service";
import { SceneComponent } from "../../shared/components/scene/scene";

/**
 * Results shown per group in the palette.
 */
const RESULTS_PER_GROUP = 4;

/**
 * The command-palette search (Ctrl+K, "/" or the header button): one input
 * over every scholarship, university, country and guide, grouped results,
 * arrow keys to move, Enter to open, Escape (handled by the shell) or the
 * backdrop to close.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, SceneComponent],
  selector: "app-command-palette",
  templateUrl: "./command-palette.html",
})
export class CommandPaletteComponent {
  /**
   * Language and strings.
   */
  protected readonly i18n = inject(I18nService);

  /**
   * The search index.
   */
  private readonly searchService = inject(SearchService);

  /**
   * Open state, to close.
   */
  private readonly palette = inject(PaletteService);

  /**
   * The router, to open the selected result.
   */
  private readonly router = inject(Router);

  /**
   * The search field, focused on open.
   */
  private readonly field = viewChild<ElementRef<HTMLInputElement>>("field");

  /**
   * The typed query.
   */
  protected readonly query = signal("");

  /**
   * Index of the highlighted result.
   */
  protected readonly active = signal(0);

  /**
   * Matching entries, or suggestions for an empty query.
   */
  protected readonly results = computed(() =>
    this.searchService.search(this.query(), RESULTS_PER_GROUP),
  );

  /**
   * Focuses the field once rendered.
   */
  constructor() {
    afterNextRender(() => this.field()?.nativeElement.focus());
  }

  /**
   * Applies a new query and highlights the first result.
   */
  protected onInput(value: string): void {
    this.query.set(value);
    this.active.set(0);
  }

  /**
   * Arrow keys move the highlight; Enter opens the highlighted result.
   */
  protected onKeydown(event: KeyboardEvent): void {
    const count = this.results().length;
    if (!count) {
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      this.active.update((index) => (index + step + count) % count);
    } else if (event.key === "Enter") {
      event.preventDefault();
      this.open(this.results()[this.active()]);
    }
  }

  /**
   * Opens a result and closes the palette.
   */
  protected open(entry: SearchEntry): void {
    this.close();
    void this.router.navigate(entry.link);
  }

  /**
   * Closes the palette.
   */
  protected close(): void {
    this.palette.open.set(false);
  }

  /**
   * True when a result starts a new group (headers are shown only for a
   * typed query).
   */
  protected startsGroup(index: number): boolean {
    const list = this.results();
    return index === 0 || list[index - 1].group !== list[index].group;
  }
}
