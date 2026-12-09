import "./helpers/target-environment";
import { coreDiscover } from "../src/core-functions/core-discover/core-discover";
import { coreExpireScholarships } from "../src/core-functions/core-expire-scholarships/core-expire-scholarships";
import { coreProcessCrawlTasks } from "../src/core-functions/core-process-crawl-tasks/core-process-crawl-tasks";
import { coreRebuildCatalogue } from "../src/core-functions/core-rebuild-catalogue/core-rebuild-catalogue";
import { coreRefreshUniversities } from "../src/core-functions/core-refresh-universities/core-refresh-universities";
import { CRAWL_SCOPE } from "../src/constants";
import { logError, logInfo } from "../src/utils/logger";
import { withScheduledCorrelationId } from "../src/utils/with-scheduled-correlation-id";

/**
 * The scheduled jobs this script can run, by the short name given on the
 * command line, each with the name its deployed function logs under. Order
 * carries meaning: it is the order `all` runs them in (expire, discover,
 * refresh, crawl worker, local-only crawl, rebuild). `crawl-local` takes
 * only the tasks the deployed worker skips (LOCAL_ONLY_PARSER_KEYS).
 */
const JOBS: ReadonlyArray<[string, string, () => Promise<void>]> = [
  ["expire", "scheduledExpireScholarships", coreExpireScholarships],
  ["discover", "scheduledDiscover", coreDiscover],
  ["refresh", "scheduledRefreshUniversities", coreRefreshUniversities],
  ["crawl", "scheduledProcessCrawlTasks", coreProcessCrawlTasks],
  [
    "crawl-local",
    "scheduledProcessCrawlTasks",
    (): Promise<void> => coreProcessCrawlTasks(CRAWL_SCOPE.local),
  ],
  ["rebuild", "scheduledRebuildCatalogue", coreRebuildCatalogue],
];

/**
 * Short name that runs every job once, in order.
 */
const ALL_JOBS = "all";

/**
 * Manual-run script that runs one scheduled job now, or all of them in
 * order, from this machine, instead of waiting for the 1st or 15th. Each job
 * runs through the same withScheduledCorrelationId wrapper as the deployed
 * function, so it logs and fails the same way. Targets the emulators by
 * default and the real project with `--production` (helpers/
 * target-environment.ts). Usage, from backend/:
 * `npm run job:prod -- <expire|discover|refresh|crawl|crawl-local|rebuild|all>`.
 * The crawl worker handles one batch of pages per run, so run `crawl`
 * several times to drain the queue. Sets a non-zero exit code on failure.
 */
async function main(): Promise<void> {
  const requested = process.argv[2] ?? "";
  const jobs = JOBS.filter(
    ([name]) => requested === ALL_JOBS || name === requested,
  );
  logInfo(main.name, "running scheduled jobs from this machine", {
    jobs: jobs.map(([name]) => name).join(","),
    requested,
  });
  if (jobs.length === 0) {
    logError(main.name, "unknown job name", { requested });
    process.exitCode = 1;
    return;
  }
  for (const [, jobName, job] of jobs) {
    await withScheduledCorrelationId(jobName, job)();
  }
}

main().catch((error: unknown) => {
  logError(main.name, "scheduled job run failed", { error });
  process.exitCode = 1;
});
