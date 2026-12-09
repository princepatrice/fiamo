import { computed, inject, signal } from "@angular/core";
import { toObservable, toSignal } from "@angular/core/rxjs-interop";
import type { CountryQuery, DetailQuery } from "@shared/shared-interfaces";
import { switchMap } from "rxjs";
import { ApiClientService } from "../../../api-client.service";
import type {
  DetailLoader,
  EndpointName,
  EndpointPayloads,
} from "../../../app-interfaces";

/**
 * Loads one endpoint for a page and reloads whenever the query changes
 * (for example a new route id) or retry is called; older requests are
 * cancelled. Must run in an injection context (a field initializer or
 * constructor). Runs during SSR too, so detail pages are rendered with
 * their data and handed over through the HTTP transfer cache.
 */
export function loadDetail<K extends EndpointName>(
  endpoint: K,
  query: () => Partial<CountryQuery & DetailQuery>,
): DetailLoader<EndpointPayloads[K]> {
  const api = inject(ApiClientService);
  const attempt = signal(0);
  const request = computed(() => ({ attempt: attempt(), query: query() }));
  const state = toSignal(
    toObservable(request).pipe(
      switchMap((current) => api.get(endpoint, current.query)),
    ),
    { initialValue: { status: "loading" } as const },
  );
  return { retry: () => attempt.update((count) => count + 1), state };
}
