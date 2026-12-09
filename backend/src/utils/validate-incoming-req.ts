import type { Request } from "firebase-functions/v2/https";
import type { Response } from "express";
import type {
  AdminRole,
  AuthenticatedUser,
  OperationResult,
} from "../../../shared/shared-interfaces";
import { HTTP_METHOD, HTTP_STATUS, type HttpMethod } from "../constants";
import { applyCorsHeaders } from "./helpers/apply-cors-headers";
import { authenticateRequest } from "./helpers/authenticate-request";
import { parseRequestBody } from "./helpers/parse-request-body";
import { sendErrorResponse } from "./helpers/send-error-response";
import { logInfo } from "./logger";

/**
 * Methods accepted when an endpoint does not pass `allowedMethods`.
 */
const DEFAULT_ALLOWED_METHODS: readonly HttpMethod[] = [HTTP_METHOD.get];

/**
 * Client-facing reason sent when the HTTP method is not accepted.
 */
const METHOD_NOT_ALLOWED_ERROR = "HTTP method not allowed";

/**
 * Input of validateIncomingReq. `allowedMethods` defaults to GET only.
 * Setting `requiredRole` makes a valid ID token carrying that role mandatory.
 */
interface ValidateIncomingReqOptions {
  allowedMethods?: readonly HttpMethod[];
  request: Request;
  requiredRole?: AdminRole;
  response: Response;
}

/**
 * The request was rejected (or was a CORS preflight) and a response has
 * already been sent. The endpoint must return immediately.
 */
interface RejectedRequest {
  isValid: false;
}

/**
 * The request passed every check. `user` is null for an anonymous caller of
 * a public endpoint.
 */
interface ValidatedRequest<T> {
  body: T;
  isValid: true;
  user: AuthenticatedUser | null;
}

/**
 * A ValidatedRequest whose caller is guaranteed to be authenticated and to
 * hold the required role.
 */
interface AuthorizedRequest<T> extends ValidatedRequest<T> {
  user: AuthenticatedUser;
}

/**
 * The shared request validator that every `handle*` endpoint calls first
 * (§9). In order it: sets CORS headers; answers an OPTIONS preflight with 204;
 * rejects a disallowed method with 405; parses the body (400 on bad JSON);
 * verifies the caller's ID token and role (401/403). On any rejection it
 * sends the error response itself and returns `{ isValid: false }`.
 *
 * Usage, the endpoint's entire rejection path:
 * `const validated = await validateIncomingReq<Body>({ request, response });`
 * `if (!validated.isValid) return;`
 *
 * Preflight requests are deliberately not logged (§9). Every other request's
 * method, path, query and body are logged in full here, which discharges the
 * endpoint's "log every incoming argument" obligation (§13.3). The body is
 * cast to `T`, not validated against it.
 */
export async function validateIncomingReq<T>(
  options: ValidateIncomingReqOptions & { requiredRole: AdminRole },
): Promise<RejectedRequest | AuthorizedRequest<T>>;
export async function validateIncomingReq<T>(
  options: ValidateIncomingReqOptions,
): Promise<RejectedRequest | ValidatedRequest<T>>;
export async function validateIncomingReq<T>(
  options: ValidateIncomingReqOptions,
): Promise<RejectedRequest | ValidatedRequest<T>> {
  const { request, response } = options;
  applyCorsHeaders(request, response);
  if (request.method === HTTP_METHOD.options) {
    return answerPreflight(response);
  }
  const parsed = readRequest<T>(request, options.allowedMethods);
  if (!parsed.ok) {
    return reject(response, parsed);
  }
  const auth = await authenticateRequest(request, options.requiredRole);
  if (!auth.ok) {
    return reject(response, auth);
  }
  logInfo(validateIncomingReq.name, "request accepted", { user: auth.data });
  return { body: parsed.data, isValid: true, user: auth.data };
}

/**
 * Answers a CORS preflight with 204 and no body. Deliberately not logged:
 * endpoints must not log on preflight requests (§9).
 */
function answerPreflight(response: Response): RejectedRequest {
  response.status(HTTP_STATUS.noContent).send("");
  return { isValid: false };
}

/**
 * Logs the incoming request, refuses a disallowed method with 405, then
 * parses the body (400 on bad JSON).
 */
function readRequest<T>(
  request: Request,
  allowedMethods?: readonly HttpMethod[],
): OperationResult<T> {
  logIncomingRequest(request);
  const methodCheck = checkMethod(request, allowedMethods);
  return methodCheck.ok ? parseRequestBody<T>(request) : methodCheck;
}

/**
 * Logs everything the caller sent except headers, which may carry the
 * Authorization secret.
 */
function logIncomingRequest(request: Request): void {
  logInfo(logIncomingRequest.name, "request received", {
    body: request.body,
    method: request.method,
    origin: request.headers.origin ?? "none",
    path: request.path,
    query: request.query,
  });
}

/**
 * Refuses the request with 405 when its method is not in `allowedMethods`
 * (GET only by default).
 */
function checkMethod(
  request: Request,
  allowedMethods: readonly HttpMethod[] = DEFAULT_ALLOWED_METHODS,
): OperationResult<null> {
  if ((allowedMethods as readonly string[]).includes(request.method)) {
    return { data: null, ok: true };
  }
  return {
    error: METHOD_NOT_ALLOWED_ERROR,
    ok: false,
    status: HTTP_STATUS.methodNotAllowed,
  };
}

/**
 * Sends the failure from a validation step and returns the rejected marker.
 */
function reject(
  response: Response,
  failure: Extract<OperationResult<unknown>, { ok: false }>,
): RejectedRequest {
  sendErrorResponse(response, { error: failure.error, status: failure.status });
  return { isValid: false };
}
