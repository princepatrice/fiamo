import { Injectable, computed, inject } from "@angular/core";
import type { SearchEntry, SearchGroup } from "./app-interfaces";
import { CatalogueService } from "./catalogue.service";
import { ROUTE_SEGMENTS } from "./constants";
import { I18nService } from "./i18n.service";
import { daysUntil, startOfToday } from "./shared/helpers/dates/deadline";
import {
  matchesAllWords,
  toQueryWords,
} from "./shared/helpers/text/match-query";
import { normalizeText } from "./shared/helpers/text/normalize-text";

/**
 * Display order of the result groups.
 */
const GROUP_ORDER: readonly SearchGroup[] = [
  "scholarships",
  "universities",
  "countries",
  "guides",
];

/**
 * Number of suggestions of each kind shown before anything is typed.
 */
const SUGGESTION_COUNT = 3;

/**
 * Instant search over every listing, country and guide, for the command
 * palette and the home search suggestions. Accent-insensitive; every query
 * word must match; results are grouped and titles matching more words come
 * first.
 */
@Injectable({ providedIn: "root" })
export class SearchService {
  /**
   * The loaded catalogue.
   */
  private readonly catalogue = inject(CatalogueService);

  /**
   * Language, dictionary and links.
   */
  private readonly i18n = inject(I18nService);

  /**
   * Every searchable entry in the current language, rebuilt when the
   * catalogue or the language changes.
   */
  readonly entries = computed<SearchEntry[]>(() => [
    ...this.scholarshipEntries(),
    ...this.universityEntries(),
    ...this.countryEntries(),
    ...this.guideEntries(),
  ]);

  /**
   * Entries matching a query, at most `perGroup` per group, in group order.
   * An empty query returns suggestions: the soonest open scholarships and
   * the first countries.
   */
  search(query: string, perGroup: number): SearchEntry[] {
    const words = toQueryWords(query);
    if (!words.length) {
      return this.suggestions();
    }
    const hits = this.entries().filter((entry) =>
      matchesAllWords(entry.hay, words),
    );
    return GROUP_ORDER.flatMap((group) =>
      hits
        .filter((entry) => entry.group === group)
        .map((entry) => ({ entry, score: titleScore(entry.title, words) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, perGroup)
        .map((item) => item.entry),
    );
  }

  /**
   * Soonest open scholarships, then countries.
   */
  private suggestions(): SearchEntry[] {
    const all = this.entries();
    const open = all
      .filter(
        (entry) =>
          entry.group === "scholarships" &&
          entry.daysLeft !== null &&
          entry.daysLeft >= 0,
      )
      .sort((a, b) => (a.daysLeft ?? 0) - (b.daysLeft ?? 0));
    const countries = all.filter((entry) => entry.group === "countries");
    return [
      ...open.slice(0, SUGGESTION_COUNT),
      ...countries.slice(0, SUGGESTION_COUNT),
    ];
  }

  /**
   * Scholarship entries: title, countries and funding, deadline badge.
   */
  private scholarshipEntries(): SearchEntry[] {
    const t = this.i18n.t();
    const today = startOfToday();
    const hay = this.catalogue.scholarshipHay();
    return this.catalogue.scholarships().map((item) => ({
      countryCode: item.destinationCountryCodes[0] ?? null,
      daysLeft: item.deadline ? daysUntil(item.deadline, today) : null,
      group: "scholarships",
      hay: hay.get(item.id) ?? "",
      id: item.id,
      link: this.i18n.link(ROUTE_SEGMENTS.scholarships, item.id),
      subtitle: `${this.countryList(item.destinationCountryCodes)} · ${item.fundingType === "full" ? t.fundingFull : t.fundingPartial}`,
      title: this.i18n.text(item.name),
    }));
  }

  /**
   * University entries: name, city and country.
   */
  private universityEntries(): SearchEntry[] {
    const hay = this.catalogue.universityHay();
    return this.catalogue.universities().map((item) => ({
      countryCode: item.countryCode,
      daysLeft: null,
      group: "universities",
      hay: hay.get(item.id) ?? "",
      id: item.id,
      link: this.i18n.link(ROUTE_SEGMENTS.universities, item.id),
      subtitle: `${item.city}, ${this.countryList([item.countryCode])}`,
      title: item.name,
    }));
  }

  /**
   * Country entries with their listing counts.
   */
  private countryEntries(): SearchEntry[] {
    const t = this.i18n.t();
    const scholarships = this.catalogue.scholarships();
    const universities = this.catalogue.universities();
    return this.catalogue.countries().map((country) => ({
      countryCode: country.code,
      daysLeft: null,
      group: "countries",
      hay: normalizeText(`${country.name.fr} ${country.name.en ?? ""}`),
      id: country.code,
      link: this.i18n.link(ROUTE_SEGMENTS.countries, country.code),
      subtitle: `${t.countScholarships(scholarships.filter((s) => s.destinationCountryCodes.includes(country.code)).length)} · ${t.countUniversities(universities.filter((u) => u.countryCode === country.code).length)}`,
      title: this.i18n.text(country.name),
    }));
  }

  /**
   * Guide entries with their category.
   */
  private guideEntries(): SearchEntry[] {
    const t = this.i18n.t();
    return this.catalogue.guides().map((guide) => ({
      countryCode: null,
      daysLeft: null,
      group: "guides",
      hay: normalizeText(
        `${guide.title.fr} ${guide.title.en ?? ""} ${t.guideCategoryLabels[guide.category]}`,
      ),
      id: guide.id,
      link: this.i18n.link(ROUTE_SEGMENTS.guides, guide.id),
      subtitle: t.guideCategoryLabels[guide.category],
      title: this.i18n.text(guide.title),
    }));
  }

  /**
   * Country names in the current language, comma-separated.
   */
  private countryList(codes: string[]): string {
    const byCode = this.catalogue.countryByCode();
    return codes
      .map((code) => this.i18n.text(byCode.get(code)?.name) || code)
      .join(", ");
  }
}

/**
 * How many query words appear in a title, to rank closer matches first.
 */
function titleScore(title: string, words: string[]): number {
  const normalized = normalizeText(title);
  return words.filter((word) => normalized.includes(word)).length;
}
