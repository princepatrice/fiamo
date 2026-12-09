import { DOCUMENT } from "@angular/common";
import { Injectable, computed, effect, inject, signal } from "@angular/core";
import { NavigationEnd, NavigationStart, Router } from "@angular/router";
import type { LocalizedText } from "@shared/shared-interfaces";
import type { Dictionary, SiteLanguage } from "./app-interfaces";
import {
  languageOfUrl,
  localizedLink,
  switchUrlLanguage,
} from "./helpers/localized-path";
import { DICTIONARY_EN } from "./i18n/dictionary-en";
import { DICTIONARY_FR } from "./i18n/dictionary-fr";
import { pickText } from "./shared/helpers/text/pick-text";

/**
 * Interface strings per language.
 */
const DICTIONARIES: Record<SiteLanguage, Dictionary> = {
  en: DICTIONARY_EN,
  fr: DICTIONARY_FR,
};

/**
 * Lightweight in-app i18n, chosen over @angular/localize so one SSR build
 * serves both languages and API text (LocalizedText) and interface text
 * switch together. The language follows the URL: `/en/...` is English,
 * everything else French. Exposes the dictionary, localized links and the
 * matching URL in the other language, and keeps `<html lang>` in sync.
 */
@Injectable({ providedIn: "root" })
export class I18nService {
  /**
   * The router whose URL decides the language.
   */
  private readonly router = inject(Router);

  /**
   * The current language, set on every navigation.
   */
  readonly language = signal<SiteLanguage>(languageOfUrl(this.router.url));

  /**
   * The current router URL, kept as a signal for the language switch.
   */
  readonly url = signal(this.router.url);

  /**
   * The current dictionary of interface strings.
   */
  readonly t = computed(() => DICTIONARIES[this.language()]);

  /**
   * Subscribes to navigations and mirrors the language on `<html lang>`.
   */
  constructor() {
    const document = inject(DOCUMENT);
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.language.set(languageOfUrl(event.url));
      } else if (event instanceof NavigationEnd) {
        this.language.set(languageOfUrl(event.urlAfterRedirects));
        this.url.set(event.urlAfterRedirects);
      }
    });
    effect(() => {
      document.documentElement.lang = this.language();
    });
  }

  /**
   * Router command array for a page in the current language.
   */
  link(...segments: string[]): string[] {
    return localizedLink(this.language(), segments);
  }

  /**
   * A LocalizedText in the current language (French fallback).
   */
  text(text: LocalizedText | undefined): string {
    return pickText(text, this.language());
  }

  /**
   * The current page's URL in the given language, for the language switch.
   */
  urlIn(target: SiteLanguage): string {
    return switchUrlLanguage(this.url(), target);
  }
}
