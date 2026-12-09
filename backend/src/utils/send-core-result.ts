import type { Response } from "express";
import type {
  ApiSuccessResponse,
  OperationResult,
} from "../../../shared/shared-interfaces";
import { HTTP_STATUS } from "../constants";
import { sendErrorResponse } from "./helpers/send-error-response";
import { logInfo } from "./logger";

/**
 * Response header that tells browsers and CDNs how long they may reuse a
 * response.
 */
const CACHE_CONTROL_HEADER = "Cache-Control";

/**
 * Optional response settings. `cacheMaxAgeSeconds` makes a successful
 * response publicly cacheable for that long; error responses are never
 * marked cacheable.
 */
interface SendCoreResultOptions {
  cacheMaxAgeSeconds?: number;
}

/**
 * Sends a core function's result as the endpoint's response: 200 with an
 * ApiSuccessResponse on success, or the result's own status with an
 * ApiErrorResponse on failure. This is the "return the result" step of every
 * endpoint (§8.5). Core functions log their own output, so only the status
 * and cache lifetime are logged here. With `options.cacheMaxAgeSeconds`, a
 * success also carries `Cache-Control: public, max-age=<seconds>`.
 */
export function sendCoreResult<T>(
  response: Response,
  result: OperationResult<T>,
  options: SendCoreResultOptions = {},
): void {
  if (!result.ok) {
    sendErrorResponse(response, { error: result.error, status: result.status });
    return;
  }
  const body: ApiSuccessResponse<T> = { data: result.data, ok: true };
  const maxAge = options.cacheMaxAgeSeconds;
  if (maxAge !== undefined) {
    response.setHeader(CACHE_CONTROL_HEADER, `public, max-age=${maxAge}`);
  }
  logInfo(sendCoreResult.name, "sending success response", {
    cacheMaxAgeSeconds: maxAge ?? "none",
    status: HTTP_STATUS.ok,
  });
  response.status(HTTP_STATUS.ok).json(body);
}
