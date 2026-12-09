import { CRAWL_SCOPE, type CrawlScope } from "../../constants";
import { logInfo } from "../../utils/logger";
import {
  claimPendingTasks,
  releaseStaleTasks,
} from "./helpers/claim-crawl-tasks";
import { CrawlRun } from "./helpers/crawl-run";

/**
 * Time after the run starts during which new tasks may be started (3
 * minutes). Most runs then end within about 4 minutes, before the next
 * 5-minute run in the fill phase (an overlapping run is simply skipped).
 * With the worst case of one task (robots.txt and page fetch with retries,
 * a capped Crawl-delay, parse and writes, about 3 minutes), the run ends
 * inside the 9-minute function timeout (§20.1).
 */
const TASK_START_WINDOW_MS = 180_000;

/**
 * The crawl worker. Releases tasks left `processing` by a crashed run,
 * claims a batch of pending tasks, and processes them with a CrawlRun
 * (robots.txt, per-host spacing, fetch, parse, apply). Tasks it has no time
 * for go back to `pending` for the next run. `scope` picks which tasks it
 * claims: "cloud" (the default, used by the deployed schedule) skips the
 * local-only parsers, "local" takes only them. Firestore errors propagate.
 */
export async function coreProcessCrawlTasks(
  scope: CrawlScope = CRAWL_SCOPE.cloud,
): Promise<void> {
  const startDeadline = Date.now() + TASK_START_WINDOW_MS;
  logInfo(coreProcessCrawlTasks.name, "crawl run starting", { scope });
  await releaseStaleTasks();
  const tasks = await claimPendingTasks(scope);
  if (tasks.length === 0) {
    logInfo(coreProcessCrawlTasks.name, "no pending tasks", { scope });
    return;
  }
  await new CrawlRun(startDeadline).processAll(tasks);
}
