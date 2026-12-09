import {
  onSchedule,
  type ScheduleOptions,
} from "firebase-functions/v2/scheduler";
import { SCHEDULED_FUNCTION_DEFAULTS, JOB_SCHEDULES } from "../app-settings";
import { coreProcessCrawlTasks } from "../core-functions/core-process-crawl-tasks/core-process-crawl-tasks";
import { withScheduledCorrelationId } from "../utils/with-scheduled-correlation-id";

/**
 * This job's timing in the deployed phase (JOB_SCHEDULES in app-settings.ts).
 */
const SCHEDULE = JOB_SCHEDULES.crawl;

/**
 * Memory of this job's instance.
 */
const MEMORY: ScheduleOptions["memory"] = "512MiB";

/**
 * Longest a run may take, in seconds.
 */
const TIMEOUT_SECONDS = 540;

/**
 * Runs on JOB_SCHEDULES.crawl (app-settings.ts). Runs the crawl worker: claims pending crawl
 * tasks and fetches, parses and applies them politely (robots.txt, per-host
 * spacing). 512 MiB for cheerio on large pages; the 9-minute timeout covers
 * the worker's 6-minute task window plus one slow task.
 * Wrapped in withScheduledCorrelationId (one correlation ID per run); never
 * runs twice at once (SCHEDULED_FUNCTION_DEFAULTS).
 */
export const scheduledProcessCrawlTasks = onSchedule(
  {
    ...SCHEDULED_FUNCTION_DEFAULTS,
    memory: MEMORY,
    schedule: SCHEDULE,
    timeoutSeconds: TIMEOUT_SECONDS,
  },
  withScheduledCorrelationId(
    "scheduledProcessCrawlTasks",
    coreProcessCrawlTasks,
  ),
);
