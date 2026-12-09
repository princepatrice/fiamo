import type {
  HealthStatus,
  OperationResult,
} from "../../../../shared/shared-interfaces";
import { COLLECTIONS, HTTP_STATUS } from "../../constants";
import { getDocument } from "../../utils/firestore-documents";
import { logError, logInfo } from "../../utils/logger";

/**
 * ID of the document read to probe Firestore. It does not need to exist: a
 * successful read of a missing document still proves Firestore is reachable.
 */
const HEALTH_PROBE_DOCUMENT_ID = "health";

/**
 * Client-facing reason sent when the Firestore probe fails.
 */
const FIRESTORE_UNREACHABLE_ERROR = "Firestore is unreachable";

/**
 * Checks that the backend can reach Firestore by timing one read of
 * `system/health`. Succeeds with the read latency, or fails with 503 so
 * uptime monitors can alert on the status code alone.
 */
export async function coreGetHealthStatus(): Promise<
  OperationResult<HealthStatus>
> {
  logInfo(coreGetHealthStatus.name, "starting health check");
  const latency = await measureFirestoreLatency();
  if (!latency.ok) {
    return latency;
  }
  const status: HealthStatus = {
    checkedAt: new Date().toISOString(),
    firestoreLatencyMs: latency.data,
  };
  logInfo(coreGetHealthStatus.name, "health check passed", { status });
  return { data: status, ok: true };
}

/**
 * Times one read of the probe document. Returns the latency in milliseconds,
 * or a 503 failure when the read throws.
 */
async function measureFirestoreLatency(): Promise<OperationResult<number>> {
  const probe = {
    collection: COLLECTIONS.system,
    documentId: HEALTH_PROBE_DOCUMENT_ID,
  };
  logInfo(measureFirestoreLatency.name, "probing Firestore", probe);
  const startedAt = Date.now();
  try {
    await getDocument(probe.collection, probe.documentId);
    return { data: Date.now() - startedAt, ok: true };
  } catch (error) {
    logError(measureFirestoreLatency.name, "probe failed", { error, probe });
    return {
      error: FIRESTORE_UNREACHABLE_ERROR,
      ok: false,
      status: HTTP_STATUS.serviceUnavailable,
    };
  }
}
