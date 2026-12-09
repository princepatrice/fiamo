import type {
  ApiErrorResponse,
  ApiResponse,
  CountryQuery,
  DetailQuery,
} from "@shared/shared-interfaces";
import type { EndpointName, EndpointPayloads } from "../app-interfaces";
import { SAMPLE_GUIDES } from "./helpers/sample-guides";
import {
  sampleCatalogue,
  sampleCountryDetail,
  sampleScholarshipDetail,
  sampleUniversityDetail,
} from "./helpers/sample-details";

/**
 * Query accepted by the sample endpoints: the union of the detail and
 * country queries, every key optional.
 */
type SampleQuery = Partial<CountryQuery & DetailQuery>;

/**
 * One fake endpoint per real one, answering like the backend.
 */
type SampleHandlers = {
  [K in EndpointName]: (query: SampleQuery) => ApiResponse<EndpointPayloads[K]>;
};

/**
 * Reference returned with sample 404s, in place of a backend correlation ID.
 */
const SAMPLE_CORRELATION_ID = "exemple-sans-backend";

/**
 * The fake endpoints, keyed like the shared ENDPOINTS registry.
 */
const HANDLERS: SampleHandlers = {
  getCatalogue: () => found(sampleCatalogue()),
  getCountry: (query) => found(sampleCountryDetail(query.code ?? "")),
  getGuide: (query) =>
    found(SAMPLE_GUIDES.find((guide) => guide.id === query.id) ?? null),
  getScholarship: (query) => found(sampleScholarshipDetail(query.id ?? "")),
  getUniversity: (query) => found(sampleUniversityDetail(query.id ?? "")),
  healthCheck: () =>
    found({ checkedAt: new Date().toISOString(), firestoreLatencyMs: 0 }),
};

/**
 * SAMPLE DATA ONLY. Answers an endpoint from the fictional catalogue, used
 * by ApiClientService when the environment's `useSampleData` flag is on.
 * Unknown ids answer an ApiErrorResponse, like the backend's 404.
 */
export function sampleResponse<K extends EndpointName>(
  endpoint: K,
  query: SampleQuery,
): ApiResponse<EndpointPayloads[K]> {
  return HANDLERS[endpoint](query);
}

/**
 * Wraps data in a success body, or a not-found error body when null.
 */
function found<T>(data: T | null): ApiResponse<T> {
  if (data === null) {
    const error: ApiErrorResponse = {
      correlationId: SAMPLE_CORRELATION_ID,
      error: "Not found",
      ok: false,
    };
    return error;
  }
  return { data, ok: true };
}
