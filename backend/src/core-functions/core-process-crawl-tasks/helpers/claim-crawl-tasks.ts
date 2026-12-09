import type {
  CrawlTask,
  FirestoreQueryFilter,
  FirestoreQueryOptions,
} from "../../../../../shared/shared-interfaces";
import {
  CRAWL_MAX_ATTEMPTS,
  LOCAL_ONLY_PARSER_KEYS,
} from "../../../app-settings";
import {
  COLLECTIONS,
  CRAWL_SCOPE,
  CRAWL_TASK_STATUS,
  type CrawlScope,
  PARSER_KEYS,
} from "../../../constants";
import { claimDocuments } from "../../../utils/firestore-documents";
import { fieldFilter } from "../../../utils/firestore-filter";
import { logInfo } from "../../../utils/logger";

/**
 * Tasks claimed per worker run. More than one run can finish is fine: the
 * leftovers are released back to pending.
 */
const WORKER_BATCH_SIZE = 120;

/**
 * A task still `processing` this long after its last update belonged to a
 * run that crashed or timed out (30 minutes, over three times the worker's
 * 9-minute timeout); the next scheduled run releases it.
 */
const STALE_AFTER_MS = 1_800_000;

/**
 * Error recorded on a task released after a crashed run.
 */
const STALE_ERROR = "released after a worker run ended while processing it";

/**
 * Oldest pending tasks first.
 */
const OLDEST_FIRST: FirestoreQueryOptions = {
  limit: WORKER_BATCH_SIZE,
  orderBy: { direction: "asc", field: "createdAt" satisfies keyof CrawlTask },
};

/**
 * Claims up to WORKER_BATCH_SIZE pending tasks of this scope's parsers
 * (parserKeysFor), oldest first, in one transaction: each becomes
 * `processing` with one more attempt, so no other run can take it.
 * Firestore errors propagate.
 */
export async function claimPendingTasks(
  scope: CrawlScope,
): Promise<CrawlTask[]> {
  const updatedAt = new Date().toISOString();
  const parserKeys = parserKeysFor(scope);
  const claimed = await claimDocuments<CrawlTask>({
    claim: (task) => markProcessing(task, updatedAt),
    collection: COLLECTIONS.crawlTasks,
    filters: pendingTaskFilters(parserKeys),
    options: OLDEST_FIRST,
  });
  logInfo(claimPendingTasks.name, "tasks claimed", {
    count: claimed.length,
    parserKeys: parserKeys.join(","),
    scope,
  });
  return claimed;
}

/**
 * Returns tasks stuck in `processing` (their run crashed or timed out) to
 * `pending`, or marks them `failed` once they have used every attempt, so a
 * page that crashes the worker cannot loop forever. Firestore errors
 * propagate.
 */
export async function releaseStaleTasks(): Promise<void> {
  const nowMs = Date.now();
  const cutoff = new Date(nowMs - STALE_AFTER_MS).toISOString();
  const released = await claimDocuments<CrawlTask>({
    claim: (task) => releaseTask(task, new Date(nowMs).toISOString()),
    collection: COLLECTIONS.crawlTasks,
    filters: [
      fieldFilter<CrawlTask>("status", "==", CRAWL_TASK_STATUS.processing),
      fieldFilter<CrawlTask>("updatedAt", "<", cutoff),
    ],
    options: { limit: WORKER_BATCH_SIZE },
  });
  logInfo(releaseStaleTasks.name, "stale tasks released", {
    count: released.length,
    cutoff,
  });
}

/**
 * A stale task back to `pending`, or `failed` when its attempts are used.
 */
function releaseTask(task: CrawlTask, updatedAt: string): CrawlTask {
  const exhausted = task.attempts >= CRAWL_MAX_ATTEMPTS;
  return {
    ...task,
    error: STALE_ERROR,
    status: exhausted ? CRAWL_TASK_STATUS.failed : CRAWL_TASK_STATUS.pending,
    updatedAt,
  };
}

/**
 * Filters for pending tasks whose parser is one of `parserKeys` (backed by
 * the status + parserKey + createdAt index in firestore.indexes.json).
 */
function pendingTaskFilters(parserKeys: string[]): FirestoreQueryFilter[] {
  return [
    fieldFilter<CrawlTask>("status", "==", CRAWL_TASK_STATUS.pending),
    fieldFilter<CrawlTask>("parserKey", "in", parserKeys),
  ];
}

/**
 * A claimed task: `processing`, with one more attempt counted.
 */
function markProcessing(task: CrawlTask, updatedAt: string): CrawlTask {
  return {
    ...task,
    attempts: task.attempts + 1,
    status: CRAWL_TASK_STATUS.processing,
    updatedAt,
  };
}

/**
 * Parser keys a run of this scope may claim: the local-only parsers for a
 * local run, every other registered parser for the deployed worker.
 */
function parserKeysFor(scope: CrawlScope): string[] {
  if (scope === CRAWL_SCOPE.local) return [...LOCAL_ONLY_PARSER_KEYS];
  return Object.values(PARSER_KEYS).filter(
    (key) => !LOCAL_ONLY_PARSER_KEYS.includes(key),
  );
}
