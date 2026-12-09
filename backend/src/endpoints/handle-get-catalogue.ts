import { onRequest } from "firebase-functions/v2/https";
import { HTTP_FUNCTION_OPTIONS } from "../app-settings";
import { coreGetCatalogue } from "../core-functions/core-get-catalogue/core-get-catalogue";
import { logInfo } from "../utils/logger";
import { sendCoreResult } from "../utils/send-core-result";
import { validateIncomingReq } from "../utils/validate-incoming-req";
import { withCorrelationId } from "../utils/with-correlation-id";

/**
 * Name used in this endpoint's log lines.
 */
const FUNCTION_NAME = "handleGetCatalogue";

/**
 * Browser and CDN cache lifetime of the catalogue, in seconds (5 minutes).
 * The catalogue itself is rebuilt on JOB_SCHEDULES.rebuild (every 30 to 60
 * minutes, when something changed), so a change shows within about an hour.
 */
const CATALOGUE_CACHE_MAX_AGE_SECONDS = 300;

/**
 * This endpoint takes no body.
 */
type GetCatalogueBody = Record<string, never>;

/**
 * GET, public. Returns the CatalogueSnapshot: summaries of every published
 * university and scholarship plus countries and fields of study, built by
 * scheduledRebuildCatalogue. 503 when it has never been built or cannot be
 * read. Successful responses are cacheable for
 * CATALOGUE_CACHE_MAX_AGE_SECONDS.
 */
export const handleGetCatalogue = onRequest(
  HTTP_FUNCTION_OPTIONS,
  withCorrelationId(async (request, response): Promise<void> => {
    const validated = await validateIncomingReq<GetCatalogueBody>({
      request,
      response,
    });
    if (!validated.isValid) return;
    logInfo(FUNCTION_NAME, "calling coreGetCatalogue");
    const result = await coreGetCatalogue();
    sendCoreResult(response, result, {
      cacheMaxAgeSeconds: CATALOGUE_CACHE_MAX_AGE_SECONDS,
    });
  }),
);
