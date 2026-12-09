import type { OperationResult } from "../../../../shared/shared-interfaces";
import { HTTP_STATUS } from "../../constants";
import { logWarn } from "../../utils/logger";

/**
 * Shape of a listing document ID: lowercase letters, digits and hyphens
 * (double hyphens allowed, as in `{universityId}--{slug}`), 1 to 200
 * characters, starting with a letter or digit.
 */
const LISTING_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,199}$/;

/**
 * Client-facing reasons for a rejected `?id=`.
 */
const ID_ERRORS = {
  malformed: "Malformed id query parameter",
  missing: "Missing id query parameter",
} as const;

/**
 * Validates the `?id=` of a detail endpoint (DetailQuery) before it reaches
 * Firestore (§22): 400 when absent or empty, 400 when it is not a single
 * slug-shaped string (arrays from a repeated `?id=` are refused). Returns
 * the ID unchanged otherwise.
 */
export function readListingId(rawId: unknown): OperationResult<string> {
  if (rawId === undefined || rawId === "") {
    logWarn(readListingId.name, "id missing", { rawId: rawId ?? "undefined" });
    return {
      error: ID_ERRORS.missing,
      ok: false,
      status: HTTP_STATUS.badRequest,
    };
  }
  if (typeof rawId !== "string" || !LISTING_ID_PATTERN.test(rawId)) {
    logWarn(readListingId.name, "id malformed", { rawId });
    return {
      error: ID_ERRORS.malformed,
      ok: false,
      status: HTTP_STATUS.badRequest,
    };
  }
  return { data: rawId, ok: true };
}
