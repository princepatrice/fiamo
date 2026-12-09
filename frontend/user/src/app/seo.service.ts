import { DOCUMENT } from "@angular/common";
import { Injectable, inject } from "@angular/core";
import { Meta, Title } from "@angular/platform-browser";
import { Router } from "@angular/router";
import { switchUrlLanguage } from "./helpers/localized-path";
import type { SiteLanguage } from "./app-interfaces";

/**
 * Site name appended to every page title.
 */
const SITE_NAME = "Fiamo";

/**
 * Languages every page exists in, for the hreflang alternates.
 */
const LANGUAGES: readonly SiteLanguage[] = ["fr", "en"];

/**
 * Longest meta description kept, in characters.
 */
const DESCRIPTION_MAX_LENGTH = 160;

/**
 * Sets each page's title, meta description, Open Graph tags and hreflang
 * alternates. Runs during SSR so prerendered HTML carries them.
 */
@Injectable({ providedIn: "root" })
export class SeoService {
  /**
   * Angular's title service.
   */
  private readonly title = inject(Title);

  /**
   * Angular's meta tag service.
   */
  private readonly meta = inject(Meta);

  /**
   * The document, to manage `<link rel="alternate">`.
   */
  private readonly document = inject(DOCUMENT);

  /**
   * The router, for the current URL.
   */
  private readonly router = inject(Router);

  /**
   * Applies a page's title and description.
   */
  update(pageTitle: string, description: string): void {
    const fullTitle = pageTitle ? `${pageTitle} · ${SITE_NAME}` : SITE_NAME;
    this.title.setTitle(fullTitle);
    const summary = shortenDescription(description);
    this.meta.updateTag({ content: summary, name: "description" });
    this.meta.updateTag({ content: fullTitle, property: "og:title" });
    this.meta.updateTag({ content: summary, property: "og:description" });
    this.updateAlternates();
  }

  /**
   * Points search engines to the same page in each language.
   */
  private updateAlternates(): void {
    const head = this.document.head;
    LANGUAGES.forEach((language) => {
      const selector = `link[rel="alternate"][hreflang="${language}"]`;
      let link = head.querySelector<HTMLLinkElement>(selector);
      if (!link) {
        link = this.document.createElement("link");
        link.rel = "alternate";
        link.hreflang = language;
        head.appendChild(link);
      }
      link.href = switchUrlLanguage(this.router.url, language);
    });
  }
}

/**
 * Cuts a description to DESCRIPTION_MAX_LENGTH characters at a word
 * boundary, ending with an ellipsis, so search snippets are not truncated
 * mid-word by the engine.
 */
function shortenDescription(description: string): string {
  const text = description.replace(/\s+/g, " ").trim();
  if (text.length <= DESCRIPTION_MAX_LENGTH) {
    return text;
  }
  const cut = text.slice(0, DESCRIPTION_MAX_LENGTH - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")) || cut}…`;
}
