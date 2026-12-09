import {
  onSchedule,
  type ScheduleOptions,
} from "firebase-functions/v2/scheduler";
import { SCHEDULED_FUNCTION_DEFAULTS, JOB_SCHEDULES } from "../app-settings";
import { coreExpireScholarships } from "../core-functions/core-expire-scholarships/core-expire-scholarships";
import { withScheduledCorrelationId } from "../utils/with-scheduled-correlation-id";

/**
 * This job's timing in the deployed phase (JOB_SCHEDULES in app-settings.ts).
 */
const SCHEDULE = JOB_SCHEDULES.expire;

/**
 * Memory of this job's instance.
 */
const MEMORY: ScheduleOptions["memory"] = "256MiB";

/**
 * Longest a run may take, in seconds.
 */
const TIMEOUT_SECONDS = 300;

/**
 * Runs on JOB_SCHEDULES.expire (app-settings.ts). Marks published scholarships whose deadline is
 * before today's Lomé date as expired.
 * Wrapped in withScheduledCorrelationId (one correlation ID per run); never
 * runs twice at once (SCHEDULED_FUNCTION_DEFAULTS).
 */
export const scheduledExpireScholarships = onSchedule(
  {
    ...SCHEDULED_FUNCTION_DEFAULTS,
    memory: MEMORY,
    schedule: SCHEDULE,
    timeoutSeconds: TIMEOUT_SECONDS,
  },
  withScheduledCorrelationId(
    "scheduledExpireScholarships",
    coreExpireScholarships,
  ),
);
