import { onRequest } from "firebase-functions/v2/https";
import {
  DETAIL_CACHE_MAX_AGE_SECONDS,
  HTTP_FUNCTION_OPTIONS,
} from "../app-settings";
import { coreGetGuide } from "../core-functions/core-get-guide/core-get-guide";
import { logInfo } from "../utils/logger";
import { sendCoreResult } from "../utils/send-core-result";
import { validateIncomingReq } from "../utils/validate-incoming-req";
import { withCorrelationId } from "../utils/with-correlation-id";

/**
 * Name used in this endpoint's log lines.
 */
const FUNCTION_NAME = "handleGetGuide";

/**
 * This endpoint takes no body; its input is the `id` query parameter.
 */
type GetGuideBody = Record<string, never>;

/**
 * GET, public. `?id=<guide id>`: returns the published guide. 400 when `id`
 * is missing or malformed, 404 when unknown or unpublished. Successful
 * responses are cacheable for DETAIL_CACHE_MAX_AGE_SECONDS.
 */
export const handleGetGuide = onRequest(
  HTTP_FUNCTION_OPTIONS,
  withCorrelationId(async (request, response): Promise<void> => {
    const validated = await validateIncomingReq<GetGuideBody>({
      request,
      response,
    });
    if (!validated.isValid) return;
    logInfo(FUNCTION_NAME, "calling coreGetGuide", {
      id: String(request.query.id ?? "undefined"),
    });
    const result = await coreGetGuide(request.query.id);
    sendCoreResult(response, result, {
      cacheMaxAgeSeconds: DETAIL_CACHE_MAX_AGE_SECONDS,
    });
  }),
);
