import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
} from "@angular/core";
import { I18nService } from "../../../i18n.service";
import { buildRoad } from "./helpers/road-model";

/**
 * Size drawn on the server and before the first measurement, close to a
 * desktop hero so prerendered markup looks right on large screens.
 */
const INITIAL_SIZE = { height: 300, width: 1100 } as const;

/**
 * The home hero illustration: a road from Lomé through landmark cities,
 * redrawn to the measured size so stops never overlap on small screens.
 * Purely decorative (aria-hidden).
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "aria-hidden": "true", class: "road block" },
  selector: "app-hero-road",
  templateUrl: "./hero-road.html",
})
export class HeroRoadComponent {
  /**
   * Language of the stop labels.
   */
  private readonly i18n = inject(I18nService);

  /**
   * Measured box of the host element.
   */
  private readonly size = signal<{ height: number; width: number }>(
    INITIAL_SIZE,
  );

  /**
   * The geometry drawn for the current size and language.
   */
  protected readonly model = computed(() =>
    buildRoad(this.size().width, this.size().height, this.i18n.language()),
  );

  /**
   * Starts measuring the host in the browser once it is rendered.
   */
  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => this.observe(host.nativeElement, destroyRef));
  }

  /**
   * Tracks the host size with a ResizeObserver until destroyed. Sizes of
   * zero (hidden element) are ignored.
   */
  private observe(element: HTMLElement, destroyRef: DestroyRef): void {
    const observer = new ResizeObserver(([entry]) => {
      const { height, width } = entry.contentRect;
      if (width > 0 && height > 0) {
        this.size.set({ height: Math.round(height), width: Math.round(width) });
      }
    });
    observer.observe(element);
    destroyRef.onDestroy(() => observer.disconnect());
  }
}
