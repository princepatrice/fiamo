import type { Response } from "express";
import type { ApiErrorResponse } from "../../../../shared/shared-interfaces";
import { logWarn } from "../logger";
import { getCorrelationId } from "./correlation-context";

/**
 * The client-facing failure to send: HTTP status and a short reason.
 */
interface ErrorResponseOptions {
  error: string;
  status: number;
}

/**
 * Sends the standard ApiErrorResponse body, including the correlation ID so a
 * user's report can be matched to the request's logs. Logs every error
 * response it sends, so each rejected request has an exit line.
 */
export function sendErrorResponse(
  response: Response,
  options: ErrorResponseOptions,
): void {
  const body: ApiErrorResponse = {
    correlationId: getCorrelationId(),
    error: options.error,
    ok: false,
  };
  logWarn(sendErrorResponse.name, "sending error response", {
    error: options.error,
    status: options.status,
  });
  response.status(options.status).json(body);
}
