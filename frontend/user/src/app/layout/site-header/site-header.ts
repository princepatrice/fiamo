import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { Router, RouterLink, RouterLinkActive } from "@angular/router";
import type { SiteLanguage } from "../../app-interfaces";
import { ROUTE_SEGMENTS } from "../../constants";
import { I18nService } from "../../i18n.service";
import { PaletteService } from "../../palette.service";
import { ProfileService } from "../../profile.service";

/**
 * The sticky site header: logo, main navigation, search button (opens the
 * command palette), "Mon profil" button (re-opens the wizard; a dot shows
 * a saved profile) and the FR / EN switch, which keeps the current page.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "site-header block" },
  imports: [RouterLink, RouterLinkActive],
  selector: "app-site-header",
  templateUrl: "./site-header.html",
})
export class SiteHeaderComponent {
  /**
   * Language, strings and links.
   */
  protected readonly i18n = inject(I18nService);

  /**
   * Profile and wizard state.
   */
  protected readonly profile = inject(ProfileService);

  /**
   * Command palette state.
   */
  protected readonly palette = inject(PaletteService);

  /**
   * Top-level path segments for the navigation links.
   */
  protected readonly segments = ROUTE_SEGMENTS;

  /**
   * The router, for in-app language switches.
   */
  private readonly router = inject(Router);

  /**
   * Switches language without a full reload; the link's href still works
   * without JavaScript.
   */
  protected switchTo(event: MouseEvent, language: SiteLanguage): void {
    event.preventDefault();
    void this.router.navigateByUrl(this.i18n.urlIn(language));
  }
}
