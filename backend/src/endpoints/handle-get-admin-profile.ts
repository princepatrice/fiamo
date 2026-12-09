import { onRequest } from "firebase-functions/v2/https";
import { HTTP_FUNCTION_OPTIONS } from "../app-settings";
import { ADMIN_ROLE } from "../constants";
import { coreGetAdminProfile } from "../core-functions/core-get-admin-profile/core-get-admin-profile";
import { logInfo } from "../utils/logger";
import { sendCoreResult } from "../utils/send-core-result";
import { validateIncomingReq } from "../utils/validate-incoming-req";
import { withCorrelationId } from "../utils/with-correlation-id";

/**
 * Name used in this endpoint's log lines.
 */
const FUNCTION_NAME = "handleGetAdminProfile";

/**
 * This endpoint takes no body.
 */
type GetAdminProfileBody = Record<string, never>;

/**
 * GET, admin only. Returns the signed-in admin's AdminUser profile. Requires
 * `Authorization: Bearer <Firebase ID token>` carrying the `admin` claim:
 * 401 without a valid token, 403 without the claim, 404 when the profile
 * document is missing.
 */
export const handleGetAdminProfile = onRequest(
  HTTP_FUNCTION_OPTIONS,
  withCorrelationId(async (request, response): Promise<void> => {
    const validated = await validateIncomingReq<GetAdminProfileBody>({
      request,
      requiredRole: ADMIN_ROLE,
      response,
    });
    if (!validated.isValid) return;
    logInfo(FUNCTION_NAME, "calling coreGetAdminProfile", {
      uid: validated.user.uid,
    });
    const result = await coreGetAdminProfile(validated.user.uid);
    sendCoreResult(response, result);
  }),
);
