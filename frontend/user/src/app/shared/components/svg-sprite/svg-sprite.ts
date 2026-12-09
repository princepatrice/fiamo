import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { DomSanitizer, SafeHtml } from "@angular/platform-browser";
import { SPRITE_MARKUP } from "../../helpers/art/sprite-markup";

/**
 * Injects the SVG sprite (landmarks, icons, illustrations) once in the
 * shell, so every scene reuses its symbols with `<use href="#…">`. The
 * markup is a static constant with no user or API data, which is why the
 * sanitizer bypass is safe here.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "aria-hidden": "true", class: "block h-0 w-0 overflow-hidden" },
  selector: "app-svg-sprite",
  template: `<div [innerHTML]="markup"></div>`,
})
export class SvgSpriteComponent {
  /**
   * The trusted sprite markup.
   */
  protected readonly markup: SafeHtml =
    inject(DomSanitizer).bypassSecurityTrustHtml(SPRITE_MARKUP);
}
