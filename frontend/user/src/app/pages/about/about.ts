import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { ROUTE_SEGMENTS } from "../../constants";
import { I18nService } from "../../i18n.service";
import { ProfileService } from "../../profile.service";
import { SeoService } from "../../seo.service";
import { OfficialNoteComponent } from "../../shared/components/official-note/official-note";
import { SceneComponent } from "../../shared/components/scene/scene";

/**
 * Country whose scene illustrates the page: home, Togo.
 */
const ART_CODE = "TG";

/**
 * The about page: mission, where the data comes from, the disclaimer, and
 * privacy (answers stay on the device, with a button to erase them).
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [OfficialNoteComponent, RouterLink, SceneComponent],
  selector: "app-about-page",
  template: `@let t = i18n.t();
    <section class="band">
      <div class="wrap">
        <div class="pagehead mb-8">
          <div>
            <h1>{{ t.about }}</h1>
            <p class="lead">{{ t.aboutLead }}</p>
          </div>
          <div class="art" aria-hidden="true">
            <app-scene [code]="artCode" [height]="170" />
          </div>
        </div>
        <div class="prose">
          <p>{{ t.aboutMission }}</p>
          <h2>{{ t.aboutDataTitle }}</h2>
          <p>{{ t.aboutData }}</p>
          <h2>{{ t.aboutDisclaimerTitle }}</h2>
          <p>{{ t.aboutDisclaimer }}</p>
          <app-official-note class="mb-4" />
          <h2>{{ t.aboutPrivacyTitle }}</h2>
          <p>{{ t.aboutPrivacy }}</p>
          @if (profileService.profile()) {
            <button
              type="button"
              class="btn g"
              (click)="profileService.clear()"
            >
              {{ t.clearProfile }}
            </button>
          }
          <p class="mt-8">
            <a [routerLink]="i18n.link(segments.scholarships)"
              >{{ t.navScholarships }} →</a
            >
          </p>
        </div>
      </div>
    </section>`,
})
export class AboutPage {
  /**
   * Language, strings and links.
   */
  protected readonly i18n = inject(I18nService);

  /**
   * The saved profile, erasable from this page.
   */
  protected readonly profileService = inject(ProfileService);

  /**
   * Scene shown in the header.
   */
  protected readonly artCode = ART_CODE;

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
      seo.update(t.about, t.seoAboutDescription);
    });
  }
}
