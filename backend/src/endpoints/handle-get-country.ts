import { onRequest } from "firebase-functions/v2/https";
import {
  DETAIL_CACHE_MAX_AGE_SECONDS,
  HTTP_FUNCTION_OPTIONS,
} from "../app-settings";
import { coreGetCountry } from "../core-functions/core-get-country/core-get-country";
import { logInfo } from "../utils/logger";
import { sendCoreResult } from "../utils/send-core-result";
import { validateIncomingReq } from "../utils/validate-incoming-req";
import { withCorrelationId } from "../utils/with-correlation-id";

/**
 * Name used in this endpoint's log lines.
 */
const FUNCTION_NAME = "handleGetCountry";

/**
 * This endpoint takes no body; its input is the `code` query parameter.
 */
type GetCountryBody = Record<string, never>;

/**
 * GET, public. `?code=<ISO 3166-1 alpha-2>` (any case): returns the country
 * with its practical information and listing counts (CountryDetail). 400
 * when `code` is missing or malformed, 404 when unknown. Successful
 * responses are cacheable for DETAIL_CACHE_MAX_AGE_SECONDS.
 */
export const handleGetCountry = onRequest(
  HTTP_FUNCTION_OPTIONS,
  withCorrelationId(async (request, response): Promise<void> => {
    const validated = await validateIncomingReq<GetCountryBody>({
      request,
      response,
    });
    if (!validated.isValid) return;
    logInfo(FUNCTION_NAME, "calling coreGetCountry", {
      code: String(request.query.code ?? "undefined"),
    });
    const result = await coreGetCountry(request.query.code);
    sendCoreResult(response, result, {
      cacheMaxAgeSeconds: DETAIL_CACHE_MAX_AGE_SECONDS,
    });
  }),
);
