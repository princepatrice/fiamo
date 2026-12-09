import type { Request } from "firebase-functions/v2/https";
import type { OperationResult } from "../../../../shared/shared-interfaces";
import { HTTP_STATUS } from "../../constants";
import { logWarn } from "../logger";

/**
 * Client-facing reason sent when the body is a string that is not JSON.
 */
const INVALID_JSON_ERROR = "Request body is not valid JSON";

/**
 * Returns the request body as `T`.
 *
 * Cloud Functions already parses `application/json` bodies (and answers 400
 * itself when that JSON is malformed). This covers the remaining cases: a
 * missing body becomes `{}`, and a string body (for example sent as
 * `text/plain`) is parsed as JSON here.
 *
 * Trap: the result is cast to `T`, not checked against it. Core functions
 * must validate every field they use before trusting it (§22).
 */
export function parseRequestBody<T>(request: Request): OperationResult<T> {
  const rawBody: unknown = request.body;
  if (rawBody === undefined || rawBody === null || rawBody === "") {
    return { data: {} as T, ok: true };
  }
  if (typeof rawBody !== "string") {
    return { data: rawBody as T, ok: true };
  }
  return parseJsonString<T>(rawBody);
}

/**
 * Parses a string body as JSON, or fails with 400 when it is not JSON.
 */
function parseJsonString<T>(rawBody: string): OperationResult<T> {
  try {
    return { data: JSON.parse(rawBody) as T, ok: true };
  } catch (error) {
    logWarn(parseJsonString.name, "body is not valid JSON", { error, rawBody });
    return {
      error: INVALID_JSON_ERROR,
      ok: false,
      status: HTTP_STATUS.badRequest,
    };
  }
}
