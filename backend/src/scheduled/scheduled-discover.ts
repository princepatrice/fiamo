import {
  onSchedule,
  type ScheduleOptions,
} from "firebase-functions/v2/scheduler";
import { SCHEDULED_FUNCTION_DEFAULTS, JOB_SCHEDULES } from "../app-settings";
import { coreDiscover } from "../core-functions/core-discover/core-discover";
import { withScheduledCorrelationId } from "../utils/with-scheduled-correlation-id";

/**
 * This job's timing in the deployed phase (JOB_SCHEDULES in app-settings.ts).
 */
const SCHEDULE = JOB_SCHEDULES.discover;

/**
 * Memory of this job's instance.
 */
const MEMORY: ScheduleOptions["memory"] = "256MiB";

/**
 * Longest a run may take, in seconds.
 */
const TIMEOUT_SECONDS = 300;

/**
 * Runs on JOB_SCHEDULES.discover (app-settings.ts). Discovery stage 1: queues the current page of
 * every enabled discovery source for the crawl worker.
 * Wrapped in withScheduledCorrelationId (one correlation ID per run); never
 * runs twice at once (SCHEDULED_FUNCTION_DEFAULTS).
 */
export const scheduledDiscover = onSchedule(
  {
    ...SCHEDULED_FUNCTION_DEFAULTS,
    memory: MEMORY,
    schedule: SCHEDULE,
    timeoutSeconds: TIMEOUT_SECONDS,
  },
  withScheduledCorrelationId("scheduledDiscover", coreDiscover),
);
