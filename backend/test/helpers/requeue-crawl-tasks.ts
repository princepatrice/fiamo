import type {
  CrawlTask,
  CrawlTaskKind,
} from "../../../shared/shared-interfaces";
import { COLLECTIONS, CRAWL_TASK_STATUS } from "../../src/constants";
import {
  getDocuments,
  setDocuments,
} from "../../src/utils/firestore-documents";
import { hashText } from "../../src/utils/hash-text";
import { logInfo } from "../../src/utils/logger";

/**
 * Statuses of a task a run currently holds or will pick up anyway.
 */
const ACTIVE_STATUSES: readonly string[] = [
  CRAWL_TASK_STATUS.pending,
  CRAWL_TASK_STATUS.processing,
];

/**
 * For manual-run scripts: puts the finished crawl tasks of `kind` at
 * `urls` back to pending, bypassing enqueueCrawlTasks' 30-day requeue
 * delay, with attempts reset and the content hash cleared so the page is
 * parsed again even when unchanged. Tasks that do not exist yet, or are
 * already pending or processing, are left alone. Returns how many were
 * reset. Firestore errors propagate.
 */
export async function requeueCrawlTasks(
  kind: CrawlTaskKind,
  urls: readonly string[],
): Promise<number> {
  const ids = urls.map((url) => hashText(`${kind} ${url}`));
  const tasks = await getDocuments<CrawlTask>(COLLECTIONS.crawlTasks, ids);
  const resets = [...tasks.values()]
    .filter((task) => !ACTIVE_STATUSES.includes(task.status))
    .map(resetTask);
  await setDocuments(COLLECTIONS.crawlTasks, resets);
  logInfo(requeueCrawlTasks.name, "crawl tasks requeued", {
    found: tasks.size,
    kind,
    requested: urls.length,
    reset: resets.length,
  });
  return resets.length;
}

/**
 * A finished task made pending again, unchanged-page skip disabled. The ID
 * scheme (SHA-256 of kind and URL) must stay in step with
 * enqueueCrawlTasks' `taskId`.
 */
function resetTask(task: CrawlTask): CrawlTask {
  return {
    ...task,
    attempts: 0,
    contentHash: null,
    error: null,
    status: CRAWL_TASK_STATUS.pending,
    updatedAt: new Date().toISOString(),
  };
}
