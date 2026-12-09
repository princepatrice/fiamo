import type { DiscoverySource } from "../../../../shared/shared-interfaces";
import { COLLECTIONS, CRAWL_TASK_KIND } from "../../constants";
import { queryDocuments, setDocument } from "../../utils/firestore-documents";
import { fieldFilter } from "../../utils/firestore-filter";
import {
  logArrayInChunks,
  logError,
  logInfo,
  logWarn,
} from "../../utils/logger";
import {
  type CrawlTaskRequest,
  enqueueCrawlTasks,
} from "../helpers/enqueue-crawl-tasks";

/**
 * Time this run may spend queuing sources (2 minutes), well inside the
 * function timeout; sources left over wait for the next daily run (§20.1).
 */
const DISCOVER_BUDGET_MS = 120_000;

/**
 * Time kept in reserve before the budget ends; a source is only started
 * when at least this much remains.
 */
const PER_SOURCE_RESERVE_MS = 10_000;

/**
 * Stage 1 of discovery. For every enabled DiscoverySource, queues the page
 * where its last run stopped (`cursor`, or `startUrl` when null) as a
 * `source_page` crawl task and stamps `lastRunAt`. The crawl worker then
 * fetches that page, writes candidates or scholarships, and queues the next
 * page itself, moving the cursor.
 *
 * One failing source does not stop the others; failures are logged one by
 * one and, if any occurred, the run ends with an error naming them.
 */
export async function coreDiscover(): Promise<void> {
  const deadline = Date.now() + DISCOVER_BUDGET_MS;
  const sources = await queryDocuments<DiscoverySource>(
    COLLECTIONS.discoverySources,
    [fieldFilter<DiscoverySource>("enabled", "==", true)],
  );
  const sourceIds = sources.map((source) => source.id);
  logArrayInChunks(coreDiscover.name, "enabled sources", sourceIds);
  const failedIds: string[] = [];
  for (const [index, source] of sources.entries()) {
    if (Date.now() + PER_SOURCE_RESERVE_MS > deadline) {
      logBudgetSpent(sourceIds.slice(index));
      break;
    }
    if (!(await queueSourceSafely(source))) failedIds.push(source.id);
  }
  if (failedIds.length > 0) {
    throw new Error(`[coreDiscover] sources failed: ${failedIds.join(", ")}`);
  }
}

/**
 * Logs the sources left for the next run when the budget runs out (§20.1).
 */
function logBudgetSpent(waiting: readonly string[]): void {
  logWarn(logBudgetSpent.name, "budget spent, sources wait for next run", {
    waiting,
  });
}

/**
 * Queues one source and returns true, or logs the failure with the source
 * and returns false so the run continues with the next source.
 */
async function queueSourceSafely(source: DiscoverySource): Promise<boolean> {
  try {
    await queueSource(source);
    return true;
  } catch (error) {
    logError(queueSourceSafely.name, "queuing source failed", {
      error,
      sourceId: source.id,
    });
    return false;
  }
}

/**
 * Queues the source's current page and records the run on the source.
 */
async function queueSource(source: DiscoverySource): Promise<void> {
  const url = source.cursor ?? source.startUrl;
  const queued = await enqueueCrawlTasks([toSourceTask(source, url)]);
  const now = new Date().toISOString();
  await setDocument(COLLECTIONS.discoverySources, {
    ...source,
    lastRunAt: now,
    updatedAt: now,
  });
  logInfo(queueSource.name, "source queued", {
    queued,
    sourceId: source.id,
    url,
  });
}

/**
 * The `source_page` task request for a source's page at `url`.
 */
function toSourceTask(source: DiscoverySource, url: string): CrawlTaskRequest {
  return {
    kind: CRAWL_TASK_KIND.sourcePage,
    parserKey: source.parserKey,
    sourceId: source.id,
    universityId: null,
    url,
  };
}
