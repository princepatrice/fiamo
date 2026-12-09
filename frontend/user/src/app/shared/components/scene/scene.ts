import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import { buildScene } from "../../helpers/art/scene-model";

/**
 * Default scene height, in viewBox units (card pictures).
 */
const DEFAULT_HEIGHT = 150;

/**
 * A paper-cut travel-poster scene for a country (sky, sun, clouds, hills
 * and its landmark), drawn in inline SVG from the shared sprite. Fills its
 * container; purely decorative.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "block h-full w-full" },
  selector: "app-scene",
  templateUrl: "./scene.html",
})
export class SceneComponent {
  /**
   * ISO country code; unknown codes draw Togo's palm.
   */
  readonly code = input.required<string>();

  /**
   * ViewBox height; the width is always 320.
   */
  readonly height = input(DEFAULT_HEIGHT);

  /**
   * The scene geometry.
   */
  protected readonly model = computed(() =>
    buildScene(this.code(), this.height()),
  );
}
