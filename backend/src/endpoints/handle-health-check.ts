import { onRequest } from "firebase-functions/v2/https";
import { HTTP_FUNCTION_OPTIONS } from "../app-settings";
import { coreGetHealthStatus } from "../core-functions/core-get-health-status/core-get-health-status";
import { logInfo } from "../utils/logger";
import { sendCoreResult } from "../utils/send-core-result";
import { validateIncomingReq } from "../utils/validate-incoming-req";
import { withCorrelationId } from "../utils/with-correlation-id";

/**
 * Name used in this endpoint's log lines.
 */
const FUNCTION_NAME = "handleHealthCheck";

/**
 * This endpoint takes no body.
 */
type HealthCheckBody = Record<string, never>;

/**
 * GET, public. Reports whether the backend is up and can reach Firestore:
 * 200 with a HealthStatus, or 503 when Firestore is unreachable. Use it to
 * check a deployment or the local emulator setup.
 */
export const handleHealthCheck = onRequest(
  HTTP_FUNCTION_OPTIONS,
  withCorrelationId(async (request, response): Promise<void> => {
    const validated = await validateIncomingReq<HealthCheckBody>({
      request,
      response,
    });
    if (!validated.isValid) return;
    logInfo(FUNCTION_NAME, "calling coreGetHealthStatus");
    const result = await coreGetHealthStatus();
    sendCoreResult(response, result);
  }),
);
