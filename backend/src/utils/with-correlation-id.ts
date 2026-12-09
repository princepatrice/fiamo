import { randomUUID } from "node:crypto";
import type { Request } from "firebase-functions/v2/https";
import type { Response } from "express";
import { CORRELATION_ID_HEADER, HTTP_STATUS } from "../constants";
import { runWithCorrelationId } from "./helpers/correlation-context";
import { sendErrorResponse } from "./helpers/send-error-response";
import { logError } from "./logger";

/**
 * Shape a client-supplied correlation ID must have to be reused. Anything
 * else is replaced, so callers cannot inject arbitrary text into log lines.
 */
const VALID_CORRELATION_ID = /^[A-Za-z0-9._-]{1,128}$/;

/**
 * Client-facing reason sent when an endpoint throws unexpectedly. Details
 * stay in the logs, reachable through the correlation ID in the response.
 */
const INTERNAL_ERROR = "Internal server error";

/**
 * An HTTP endpoint body as accepted by `onRequest`.
 */
type HttpHandler = (request: Request, response: Response) => Promise<void>;

/**
 * Wraps every `handle*` endpoint body. Sets the request's correlation ID once
 * (§13.5): reuses a well-formed `X-Correlation-Id` header from the caller or
 * generates a UUID, echoes it on the response, and attaches it to every log
 * line of the request.
 *
 * Also the last line of defense: an error the endpoint did not handle is
 * logged with the request's method and path and answered with a 500, so the
 * client is never left hanging.
 */
export function withCorrelationId(handler: HttpHandler): HttpHandler {
  return async (request, response): Promise<void> => {
    const correlationId = readCorrelationId(request) ?? randomUUID();
    response.setHeader(CORRELATION_ID_HEADER, correlationId);
    await runWithCorrelationId(correlationId, () =>
      runHandlerSafely(handler, request, response),
    );
  };
}

/**
 * Returns the caller's correlation ID header when it is well-formed, or null.
 */
function readCorrelationId(request: Request): string | null {
  const header = request.get(CORRELATION_ID_HEADER);
  return header !== undefined && VALID_CORRELATION_ID.test(header)
    ? header
    : null;
}

/**
 * Runs the endpoint and converts an unhandled error into a logged 500. If a
 * response was already sent before the error, only the log is written,
 * because a second response would throw.
 */
async function runHandlerSafely(
  handler: HttpHandler,
  request: Request,
  response: Response,
): Promise<void> {
  try {
    await handler(request, response);
  } catch (error) {
    answerUnhandledError(error, request, response);
  }
}

/**
 * Logs an error that escaped the endpoint, with the request's method and
 * path, and answers 500 unless a response was already sent.
 */
function answerUnhandledError(
  error: unknown,
  request: Request,
  response: Response,
): void {
  logError(answerUnhandledError.name, "unhandled error in endpoint", {
    error,
    headersSent: response.headersSent,
    method: request.method,
    path: request.path,
  });
  if (!response.headersSent) {
    sendErrorResponse(response, {
      error: INTERNAL_ERROR,
      status: HTTP_STATUS.internalServerError,
    });
  }
}
