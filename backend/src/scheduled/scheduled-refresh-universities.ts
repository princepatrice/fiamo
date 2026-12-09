import {
  onSchedule,
  type ScheduleOptions,
} from "firebase-functions/v2/scheduler";
import { SCHEDULED_FUNCTION_DEFAULTS, JOB_SCHEDULES } from "../app-settings";
import { coreRefreshUniversities } from "../core-functions/core-refresh-universities/core-refresh-universities";
import { withScheduledCorrelationId } from "../utils/with-scheduled-correlation-id";

/**
 * This job's timing in the deployed phase (JOB_SCHEDULES in app-settings.ts).
 */
const SCHEDULE = JOB_SCHEDULES.refresh;

/**
 * Memory of this job's instance.
 */
const MEMORY: ScheduleOptions["memory"] = "256MiB";

/**
 * Longest a run may take, in seconds.
 */
const TIMEOUT_SECONDS = 120;

/**
 * Runs on JOB_SCHEDULES.refresh (app-settings.ts). Discovery stage 2: queues the official home pages of the
 * university candidates refreshed longest ago.
 * Wrapped in withScheduledCorrelationId (one correlation ID per run); never
 * runs twice at once (SCHEDULED_FUNCTION_DEFAULTS).
 */
export const scheduledRefreshUniversities = onSchedule(
  {
    ...SCHEDULED_FUNCTION_DEFAULTS,
    memory: MEMORY,
    schedule: SCHEDULE,
    timeoutSeconds: TIMEOUT_SECONDS,
  },
  withScheduledCorrelationId(
    "scheduledRefreshUniversities",
    coreRefreshUniversities,
  ),
);
