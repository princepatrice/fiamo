import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from "@angular/core";
import type { UniversityPhoto } from "@shared/shared-interfaces";
import { I18nService } from "../../../i18n.service";
import { SceneComponent } from "../scene/scene";

/**
 * Source value of a free-licensed Commons photo (UniversityPhotoSource).
 */
const WIKIMEDIA_SOURCE: UniversityPhoto["source"] = "wikimedia";

/**
 * Separator between the parts of a credit line.
 */
const CREDIT_SEPARATOR = " · ";

/**
 * A leading "Photo:", "Photo by", "Photograph by", "Foto:" or "Photo de" in
 * a stored credit. Removed so the line does not read "Photo: Photo: …";
 * the crawler strips it too, this covers credits stored before that.
 */
const PHOTO_PREFIX =
  /^(?:photo(?:graph)?(?:\s+(?:by|de|par))?|foto(?:\s+von)?)\b\s*[:：–-]?\s*/i;

/**
 * A university's real photo with its credit line, or the country scene
 * when it has none or the image fails to load. A Wikimedia photo is always
 * shown with its author, license and "Wikimedia Commons", as its license
 * requires; a photo taken from the university's site says so. Fills its
 * container like app-scene.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "block h-full w-full" },
  imports: [SceneComponent],
  selector: "app-university-photo",
  templateUrl: "./university-photo.html",
})
export class UniversityPhotoComponent {
  /**
   * The photo, absent when the crawler has not found one.
   */
  readonly photo = input<UniversityPhoto | undefined>();

  /**
   * ISO country code of the fallback scene.
   */
  readonly code = input.required<string>();

  /**
   * University name, used as the image's alternative text.
   */
  readonly name = input.required<string>();

  /**
   * ViewBox height of the fallback scene (see SceneComponent).
   */
  readonly height = input<number>();

  /**
   * Whether the credit links to the photo's page. False inside a card,
   * which is itself a link (links cannot nest).
   */
  readonly linkCredit = input(false);

  /**
   * Language and strings.
   */
  protected readonly i18n = inject(I18nService);

  /**
   * True once the image failed to load; the scene is shown instead.
   */
  protected readonly failed = signal(false);

  /**
   * The credit line shown over the photo, the author's own leading
   * "Photo:" removed.
   */
  protected readonly credit = computed(() => {
    const photo = this.photo();
    if (photo === undefined) return "";
    const t = this.i18n.t();
    if (photo.source !== WIKIMEDIA_SOURCE) return t.photoFromOfficialSite;
    const author = photo.credit?.replace(PHOTO_PREFIX, "");
    const parts = [author, photo.license, t.photoWikimedia];
    return `${t.photoBy} ${parts.filter(Boolean).join(CREDIT_SEPARATOR)}`;
  });

  /**
   * Gives a new photo a fresh chance to load after an earlier one failed.
   */
  constructor() {
    effect(() => {
      this.photo();
      this.failed.set(false);
    });
  }
}
