import type { DecodedIdToken } from "firebase-admin/auth";
import type { Request } from "firebase-functions/v2/https";
import type {
  AdminRole,
  AuthenticatedUser,
  OperationResult,
} from "../../../../shared/shared-interfaces";
import { ADMIN_CLAIM, HTTP_STATUS } from "../../constants";
import { firebaseAuth } from "../firebase-app";
import { logError, logInfo, logWarn } from "../logger";

/**
 * Prefix of an `Authorization` header that carries a Firebase ID token.
 */
const BEARER_PREFIX = "Bearer ";

/**
 * Passed to verifyIdToken so revoked sessions are refused, at the cost of one
 * extra Auth lookup per authenticated request.
 */
const CHECK_REVOKED = true;

/**
 * Client-facing reasons for each authentication failure.
 */
const AUTH_ERRORS = {
  forbidden: "This action requires the admin role",
  invalidToken: "Invalid or expired ID token",
  missingToken: "Missing bearer token",
} as const;

/**
 * Identifies the caller from the `Authorization: Bearer <Firebase ID token>`
 * header and enforces `requiredRole` when given.
 *
 * Outcomes:
 * - no header, no role required: ok with `null` (anonymous caller);
 * - no header, role required: 401;
 * - a header with an invalid, expired or revoked token: 401, even on public
 *   endpoints, so a broken client session is surfaced instead of ignored;
 * - a valid token without the required role: 403;
 * - otherwise: ok with the AuthenticatedUser.
 *
 * The token itself is a secret and is never logged.
 */
export async function authenticateRequest(
  request: Request,
  requiredRole?: AdminRole,
): Promise<OperationResult<AuthenticatedUser | null>> {
  const token = readBearerToken(request);
  logInfo(authenticateRequest.name, "authenticating", {
    hasToken: token !== null,
    requiredRole: requiredRole ?? "none",
  });
  if (token === null) {
    return requiredRole === undefined
      ? { data: null, ok: true }
      : rejectAuth(HTTP_STATUS.unauthorized, AUTH_ERRORS.missingToken);
  }
  const verified = await verifyToken(token);
  if (!verified.ok) {
    return verified;
  }
  return authorize(verified.data, requiredRole);
}

/**
 * Extracts the token from a `Bearer` Authorization header, or returns null
 * when the header is absent or uses another scheme.
 */
function readBearerToken(request: Request): string | null {
  const header = request.headers.authorization;
  if (header === undefined || !header.startsWith(BEARER_PREFIX)) {
    return null;
  }
  const token = header.slice(BEARER_PREFIX.length).trim();
  return token === "" ? null : token;
}

/**
 * Verifies the ID token with Firebase Auth, including a revocation check so
 * an admin whose access was removed is refused immediately.
 */
async function verifyToken(
  token: string,
): Promise<OperationResult<DecodedIdToken>> {
  try {
    const decoded = await firebaseAuth.verifyIdToken(token, CHECK_REVOKED);
    logInfo(verifyToken.name, "token verified", { uid: decoded.uid });
    return { data: decoded, ok: true };
  } catch (error) {
    logError(verifyToken.name, "token verification failed", { error });
    return rejectAuth(HTTP_STATUS.unauthorized, AUTH_ERRORS.invalidToken);
  }
}

/**
 * Builds the AuthenticatedUser and refuses it with 403 when `requiredRole`
 * is set and the token lacks the matching custom claim.
 */
function authorize(
  decoded: DecodedIdToken,
  requiredRole?: AdminRole,
): OperationResult<AuthenticatedUser> {
  const user: AuthenticatedUser = {
    email: decoded.email ?? null,
    isAdmin: decoded[ADMIN_CLAIM] === true,
    uid: decoded.uid,
  };
  if (requiredRole !== undefined && !user.isAdmin) {
    logWarn(authorize.name, "caller lacks required role", {
      requiredRole,
      user,
    });
    return rejectAuth(HTTP_STATUS.forbidden, AUTH_ERRORS.forbidden);
  }
  logInfo(authorize.name, "caller authorized", { requiredRole, user });
  return { data: user, ok: true };
}

/**
 * Builds a failed OperationResult for an authentication or authorization
 * refusal.
 */
function rejectAuth(
  status: number,
  error: string,
): Extract<OperationResult<never>, { ok: false }> {
  return { error, ok: false, status };
}
