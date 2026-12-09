import { HttpClient, HttpErrorResponse } from "@angular/common/http";
import { Injectable, PendingTasks, inject } from "@angular/core";
import { ENDPOINTS } from "@shared/endpoints";
import type {
  ApiResponse,
  CountryQuery,
  DetailQuery,
} from "@shared/shared-interfaces";
import {
  Observable,
  catchError,
  from,
  map,
  of,
  startWith,
  timeout,
} from "rxjs";
import { environment } from "../environments/environment";
import type {
  EndpointName,
  EndpointPayloads,
  LoadState,
} from "./app-interfaces";
import { logDebug, logError } from "./shared/helpers/logging/logger";

/**
 * How long a request may take before it is reported as failed, so a stalled
 * mobile connection never leaves a page loading forever.
 */
const REQUEST_TIMEOUT_MS = 20_000;

/**
 * The single request helper of the site (§14): every backend call goes
 * through `get`. It builds the URL from the shared ENDPOINTS registry,
 * unwraps ApiResponse into a LoadState, and keeps the backend's
 * `correlationId` on failure. With `useSampleData` on, it answers from the
 * fictional sample catalogue instead of the network.
 */
@Injectable({ providedIn: "root" })
export class ApiClientService {
  /**
   * Angular's HTTP client, configured with fetch for SSR.
   */
  private readonly http = inject(HttpClient);

  /**
   * Keeps server rendering waiting for the sample catalogue to load.
   */
  private readonly pendingTasks = inject(PendingTasks);

  /**
   * Calls a public endpoint and emits `loading`, then `ready` or `error`.
   * Never errors: failures become an `error` state with context logged.
   */
  get<K extends EndpointName>(
    endpoint: K,
    query: Partial<CountryQuery & DetailQuery> = {},
  ): Observable<LoadState<EndpointPayloads[K]>> {
    logDebug("ApiClientService.get", "request", { endpoint, query });
    if (environment.useSampleData) {
      return this.sampleState(endpoint, query);
    }
    const url = `${environment.apiBaseUrl}/${ENDPOINTS[endpoint]}`;
    return this.http
      .get<ApiResponse<EndpointPayloads[K]>>(url, { params: { ...query } })
      .pipe(
        timeout(REQUEST_TIMEOUT_MS),
        map((body) => toLoadState(body, endpoint)),
        catchError((error: unknown) =>
          of(fromFailure<EndpointPayloads[K]>(error, endpoint, query)),
        ),
        startWith({ status: "loading" } as const),
      );
  }

  /**
   * Answers from the fictional sample catalogue, loaded on demand so it
   * never weighs on production bundles (useSampleData is false there).
   */
  private sampleState<K extends EndpointName>(
    endpoint: K,
    query: Partial<CountryQuery & DetailQuery>,
  ): Observable<LoadState<EndpointPayloads[K]>> {
    const removeTask = this.pendingTasks.add();
    const loaded = import("./sample-data/sample-api").finally(removeTask);
    return from(loaded).pipe(
      map((module): LoadState<EndpointPayloads[K]> =>
        toLoadState(module.sampleResponse(endpoint, query), endpoint),
      ),
      catchError((error: unknown) =>
        of(fromFailure<EndpointPayloads[K]>(error, endpoint, query)),
      ),
      startWith({ status: "loading" } as const),
    );
  }
}

/**
 * Converts an ApiResponse body into a LoadState, logging failures.
 */
function toLoadState<T>(body: ApiResponse<T>, endpoint: string): LoadState<T> {
  if (body.ok) {
    return { data: body.data, status: "ready" };
  }
  logError("ApiClientService.get", "endpoint answered an error", {
    correlationId: body.correlationId,
    endpoint,
    error: body.error,
  });
  return {
    correlationId: body.correlationId,
    message: body.error,
    status: "error",
  };
}

/**
 * Converts a failed request into an error state. A JSON error body from the
 * backend (404, 500) keeps its correlationId; a network failure or timeout
 * has none.
 */
function fromFailure<T>(
  error: unknown,
  endpoint: string,
  query: object,
): LoadState<T> {
  const body = error instanceof HttpErrorResponse ? error.error : null;
  if (isErrorBody(body)) {
    return toLoadState<T>(body, endpoint);
  }
  logError("ApiClientService.get", "request failed", {
    endpoint,
    error: String(error),
    query,
  });
  return { correlationId: null, message: String(error), status: "error" };
}

/**
 * True when a failed response's body is a FIAMO ApiErrorResponse.
 */
function isErrorBody(
  body: unknown,
): body is Extract<ApiResponse<never>, { ok: false }> {
  return (
    typeof body === "object" &&
    body !== null &&
    (body as { ok?: unknown }).ok === false &&
    typeof (body as { correlationId?: unknown }).correlationId === "string"
  );
}
