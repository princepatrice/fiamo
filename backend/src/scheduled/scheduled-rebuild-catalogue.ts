import {
  onSchedule,
  type ScheduleOptions,
} from "firebase-functions/v2/scheduler";
import { SCHEDULED_FUNCTION_DEFAULTS, JOB_SCHEDULES } from "../app-settings";
import { coreRebuildCatalogue } from "../core-functions/core-rebuild-catalogue/core-rebuild-catalogue";
import { withScheduledCorrelationId } from "../utils/with-scheduled-correlation-id";

/**
 * This job's timing in the deployed phase (JOB_SCHEDULES in app-settings.ts).
 */
const SCHEDULE = JOB_SCHEDULES.rebuild;

/**
 * Memory of this job's instance.
 */
const MEMORY: ScheduleOptions["memory"] = "1GiB";

/**
 * Longest a run may take, in seconds.
 */
const TIMEOUT_SECONDS = 300;

/**
 * Runs on JOB_SCHEDULES.rebuild (app-settings.ts). Rebuilds the catalogue snapshot in Cloud Storage when a
 * listing change has marked it dirty; does nothing otherwise. 1 GiB because
 * the whole published catalogue is held in memory while it is built.
 * Wrapped in withScheduledCorrelationId (one correlation ID per run); never
 * runs twice at once (SCHEDULED_FUNCTION_DEFAULTS).
 */
export const scheduledRebuildCatalogue = onSchedule(
  {
    ...SCHEDULED_FUNCTION_DEFAULTS,
    memory: MEMORY,
    schedule: SCHEDULE,
    timeoutSeconds: TIMEOUT_SECONDS,
  },
  withScheduledCorrelationId("scheduledRebuildCatalogue", coreRebuildCatalogue),
);
