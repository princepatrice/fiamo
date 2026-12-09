import { DOCUMENT } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  afterNextRender,
  effect,
  inject,
} from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { environment } from "../environments/environment";
import { I18nService } from "./i18n.service";
import { CommandPaletteComponent } from "./layout/command-palette/command-palette";
import { ProfileWizardComponent } from "./layout/profile-wizard/profile-wizard";
import { SiteFooterComponent } from "./layout/site-footer/site-footer";
import { SiteHeaderComponent } from "./layout/site-header/site-header";
import { PaletteService } from "./palette.service";
import { ProfileService } from "./profile.service";
import { SvgSpriteComponent } from "./shared/components/svg-sprite/svg-sprite";

/**
 * Tags in which "/" is typed text, not the search shortcut.
 */
const TYPING_TAGS = ["INPUT", "SELECT", "TEXTAREA"];

/**
 * The application shell: sprite, the sample-data strip (only when the
 * fictional sample catalogue is served; production shows no strip), header,
 * routed page, kente stripe,
 * footer, and the profile wizard and command palette overlays. Owns the
 * global shortcuts (Ctrl+K and "/" open search, Escape closes overlays),
 * locks page scroll under an overlay, and opens the wizard on a first
 * visit.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "(document:keydown)": "onKeydown($event)" },
  imports: [
    CommandPaletteComponent,
    ProfileWizardComponent,
    RouterOutlet,
    SiteFooterComponent,
    SiteHeaderComponent,
    SvgSpriteComponent,
  ],
  selector: "app-root",
  templateUrl: "./app.html",
})
export class App {
  /**
   * Interface strings.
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
   * True when the fictional sample catalogue is served.
   */
  protected readonly sampleMode = environment.useSampleData;

  /**
   * Wires the first-visit wizard and the scroll lock.
   */
  constructor() {
    const document = inject(DOCUMENT);
    afterNextRender(() => this.profile.openOnFirstVisit());
    effect(() => {
      const locked = this.profile.wizardOpen() || this.palette.open();
      document.body.style.overflow = locked ? "hidden" : "";
    });
  }

  /**
   * Global keyboard shortcuts.
   */
  protected onKeydown(event: KeyboardEvent): void {
    if (isSearchShortcut(event)) {
      event.preventDefault();
      this.palette.open.set(true);
    } else if (event.key === "Escape") {
      this.closeTopOverlay();
    }
  }

  /**
   * Escape closes the palette first, then the wizard.
   */
  private closeTopOverlay(): void {
    if (this.palette.open()) {
      this.palette.open.set(false);
    } else if (this.profile.wizardOpen()) {
      this.profile.closeWizard();
    }
  }
}

/**
 * Ctrl+K / Cmd+K anywhere, or "/" when not typing in a field.
 */
function isSearchShortcut(event: KeyboardEvent): boolean {
  const target = event.target as HTMLElement | null;
  const typing = !!target && TYPING_TAGS.includes(target.tagName);
  const commandK =
    (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k";
  return commandK || (event.key === "/" && !typing);
}
