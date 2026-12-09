import { randomUUID } from "node:crypto";
import { runWithCorrelationId } from "./helpers/correlation-context";
import { logError, logInfo } from "./logger";

/**
 * A scheduled job body as passed to `onSchedule`.
 */
type ScheduledJob = () => Promise<void>;

/**
 * How a run ended, for logJobEnd: `error` is null on success.
 */
interface JobEnd {
  error: unknown;
  jobName: string;
  startedAt: number;
}

/**
 * Wraps every `scheduled*` function body, the scheduled counterpart of
 * withCorrelationId (§13.5). Sets one correlation ID per run,
 * `<jobName>-<uuid>`, attached to every log line of the run, and logs the
 * run's start, end and duration.
 *
 * A job that throws is logged with its duration and re-thrown with the job
 * name added, so Cloud Scheduler records the run as failed.
 */
export function withScheduledCorrelationId(
  jobName: string,
  job: ScheduledJob,
): ScheduledJob {
  return async (): Promise<void> => {
    const correlationId = `${jobName}-${randomUUID()}`;
    await runWithCorrelationId(correlationId, () =>
      runJobWithLogging(jobName, job),
    );
  };
}

/**
 * Runs the job between a start and an end log line, converting a failure
 * into a logged, re-thrown error that names the job.
 */
async function runJobWithLogging(
  jobName: string,
  job: ScheduledJob,
): Promise<void> {
  const startedAt = Date.now();
  logInfo(runJobWithLogging.name, "scheduled job started", { jobName });
  try {
    await job();
  } catch (error) {
    logJobEnd({ error, jobName, startedAt });
    throw new Error(`[${jobName}] scheduled job failed`, { cause: error });
  }
  logJobEnd({ error: null, jobName, startedAt });
}

/**
 * Logs the end of a run with its duration: info on success, error with the
 * caught value on failure.
 */
function logJobEnd(end: JobEnd): void {
  const fields = {
    durationMs: Date.now() - end.startedAt,
    jobName: end.jobName,
  };
  if (end.error === null) {
    logInfo(logJobEnd.name, "scheduled job finished", fields);
    return;
  }
  logError(logJobEnd.name, "scheduled job failed", {
    ...fields,
    error: end.error,
  });
}
