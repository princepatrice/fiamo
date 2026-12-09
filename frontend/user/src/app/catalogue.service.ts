import { Injectable, computed, inject, signal } from "@angular/core";
import type {
  CatalogueSnapshot,
  Country,
  FieldOfStudy,
  UniversitySummary,
} from "@shared/shared-interfaces";
import { environment } from "../environments/environment";
import { ApiClientService } from "./api-client.service";
import type { LoadState } from "./app-interfaces";
import { BrowserStorageService } from "./browser-storage.service";
import { STORAGE_KEYS } from "./constants";
import { scholarshipHay, universityHay } from "./helpers/search-hay";
import { logDebug } from "./shared/helpers/logging/logger";

/**
 * Loads the whole published catalogue once and exposes it as signals, with
 * the lookups and precomputed search text every page filters on. In the
 * browser the last catalogue is restored from localStorage at once, then
 * replaced if the backend serves a newer `generatedAt`, so repeat visits on
 * slow data are instant. Nothing is loaded on the server: the catalogue is
 * large and prerendered pages must stay light.
 */
@Injectable({ providedIn: "root" })
export class CatalogueService {
  /**
   * The request helper.
   */
  private readonly api = inject(ApiClientService);

  /**
   * SSR-safe localStorage.
   */
  private readonly storage = inject(BrowserStorageService);

  /**
   * Load state of the catalogue.
   */
  readonly state = signal<LoadState<CatalogueSnapshot>>({ status: "loading" });

  /**
   * The catalogue once loaded, else null.
   */
  readonly snapshot = computed(() => {
    const state = this.state();
    return state.status === "ready" ? state.data : null;
  });

  /**
   * Published scholarships (summaries).
   */
  readonly scholarships = computed(() => this.snapshot()?.scholarships ?? []);

  /**
   * Published universities (summaries).
   */
  readonly universities = computed(() => this.snapshot()?.universities ?? []);

  /**
   * Destination countries.
   */
  readonly countries = computed(() => this.snapshot()?.countries ?? []);

  /**
   * Fields of study, for the wizard and filters.
   */
  readonly fieldsOfStudy = computed(() => this.snapshot()?.fieldsOfStudy ?? []);

  /**
   * Guide titles and categories.
   */
  readonly guides = computed(() => this.snapshot()?.guides ?? []);

  /**
   * Countries by ISO code.
   */
  readonly countryByCode = computed(
    () => new Map<string, Country>(this.countries().map((c) => [c.code, c])),
  );

  /**
   * Published universities by id, for cards that show a linked university
   * (a scholarship card's photo).
   */
  readonly universityById = computed(
    () =>
      new Map<string, UniversitySummary>(
        this.universities().map((u) => [u.id, u]),
      ),
  );

  /**
   * Yearly living cost in FCFA by country code.
   */
  readonly livingCost = computed(
    () =>
      new Map<string, number>(
        this.countries().map((c) => [c.code, c.estimatedLivingCostXofPerYear]),
      ),
  );

  /**
   * Fields of study by id.
   */
  readonly fieldById = computed(
    () =>
      new Map<string, FieldOfStudy>(this.fieldsOfStudy().map((f) => [f.id, f])),
  );

  /**
   * Normalized search text of every scholarship, by id, built once per load.
   */
  readonly scholarshipHay = computed(() => {
    const lookups = this.hayLookups();
    return new Map(
      this.scholarships().map((s) => [s.id, scholarshipHay(s, lookups)]),
    );
  });

  /**
   * Normalized search text of every university, by id.
   */
  readonly universityHay = computed(() => {
    const lookups = this.hayLookups();
    return new Map(
      this.universities().map((u) => [u.id, universityHay(u, lookups)]),
    );
  });

  /**
   * Starts loading in the browser only.
   */
  constructor() {
    if (this.storage.isBrowser) {
      this.load();
    }
  }

  /**
   * Restores the cached catalogue, then fetches the current one. Called at
   * start-up and by the "Réessayer" button.
   */
  load(): void {
    const cached = this.readCache();
    this.state.set(
      cached ? { data: cached, status: "ready" } : { status: "loading" },
    );
    this.api.get("getCatalogue").subscribe((next) => this.apply(next, cached));
  }

  /**
   * Applies a fetch result: a newer catalogue replaces the shown one and
   * the cache; an error is shown only when nothing is cached.
   */
  private apply(
    next: LoadState<CatalogueSnapshot>,
    cached: CatalogueSnapshot | null,
  ): void {
    if (next.status === "ready") {
      const changed = next.data.generatedAt !== cached?.generatedAt;
      logDebug("CatalogueService.apply", "catalogue received", {
        changed,
        generatedAt: next.data.generatedAt,
      });
      if (changed) {
        this.state.set(next);
        this.writeCache(next.data);
      }
    } else if (next.status === "error" && !cached) {
      this.state.set(next);
    }
  }

  /**
   * The cached catalogue when it looks valid; sample mode never caches.
   */
  private readCache(): CatalogueSnapshot | null {
    if (environment.useSampleData) {
      return null;
    }
    const stored = this.storage.readJson(STORAGE_KEYS.catalogue);
    return isCatalogue(stored) ? stored : null;
  }

  /**
   * Stores the catalogue for the next visit (not in sample mode).
   */
  private writeCache(snapshot: CatalogueSnapshot): void {
    if (!environment.useSampleData) {
      this.storage.writeJson(STORAGE_KEYS.catalogue, snapshot);
    }
  }

  /**
   * The lookups the search text builders read.
   */
  private hayLookups(): {
    countries: Map<string, Country>;
    fields: Map<string, FieldOfStudy>;
  } {
    return { countries: this.countryByCode(), fields: this.fieldById() };
  }
}

/**
 * Shape check of a cached catalogue: a version and the listing arrays.
 */
function isCatalogue(value: unknown): value is CatalogueSnapshot {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Partial<CatalogueSnapshot>;
  return (
    typeof candidate.generatedAt === "string" &&
    Array.isArray(candidate.scholarships) &&
    Array.isArray(candidate.universities) &&
    Array.isArray(candidate.countries)
  );
}
