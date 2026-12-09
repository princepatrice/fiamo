import type { CrawlTask } from "../../../../shared/shared-interfaces";
import {
  COLLECTIONS,
  CRAWL_TASK_KIND,
  CRAWL_TASK_STATUS,
} from "../../constants";
import { getDocuments, setDocuments } from "../../utils/firestore-documents";
import { hashText } from "../../utils/hash-text";
import { logArrayInChunks, logInfo } from "../../utils/logger";

/**
 * How long a finished source page (registry or directory page) waits before
 * it may be queued again: 6 days, so the daily discovery run re-reads each
 * source about once a week.
 */
const SOURCE_PAGE_REQUEUE_AFTER_MS = 518_400_000;

/**
 * How long a finished university page waits before it may be queued again:
 * 30 days. University sites change slowly and each page costs a request.
 */
const UNIVERSITY_PAGE_REQUEUE_AFTER_MS = 2_592_000_000;

/**
 * One page to queue. `sourceId` is set for discovery pages, `universityId`
 * for stage-2 university pages.
 */
export type CrawlTaskRequest = Pick<
  CrawlTask,
  "kind" | "parserKey" | "sourceId" | "universityId" | "url"
>;

/**
 * Input of planTask: the request, its task ID, the stored task if any, and
 * the current time.
 */
interface PlanTaskInput {
  existing: CrawlTask | undefined;
  id: string;
  now: Date;
  request: CrawlTaskRequest;
}

/**
 * Queues pages for the crawl worker. A task's ID is the hash of its kind and
 * URL, so the same page is never queued twice:
 * - unknown page → new `pending` task;
 * - page already `pending` or `processing` → left alone;
 * - page finished (`done`, `failed`, `skipped_robots`) longer ago than its
 *   requeue delay → reset to `pending` with attempts 0, keeping its
 *   `contentHash` so an unchanged page is not re-parsed.
 *
 * Returns how many tasks were written. Firestore errors propagate.
 */
export async function enqueueCrawlTasks(
  requests: readonly CrawlTaskRequest[],
): Promise<number> {
  const byId = new Map(requests.map((request) => [taskId(request), request]));
  const toWrite = await planTasks(byId);
  await setDocuments(COLLECTIONS.crawlTasks, toWrite);
  const queued = toWrite.map(describe);
  logArrayInChunks(enqueueCrawlTasks.name, "queued tasks", queued);
  logInfo(enqueueCrawlTasks.name, "enqueue finished", {
    queued: toWrite.length,
    requested: byId.size,
  });
  return toWrite.length;
}

/**
 * Reads the existing tasks for every requested ID in one round-trip and
 * plans the writes.
 */
async function planTasks(
  byId: ReadonlyMap<string, CrawlTaskRequest>,
): Promise<CrawlTask[]> {
  const ids = [...byId.keys()];
  const existing = await getDocuments<CrawlTask>(COLLECTIONS.crawlTasks, ids);
  const now = new Date();
  return [...byId].flatMap(([id, request]) =>
    planTask({ existing: existing.get(id), id, now, request }),
  );
}

/**
 * The deterministic task ID of a page: SHA-256 of `kind` and `url`.
 */
function taskId(request: CrawlTaskRequest): string {
  return hashText(`${request.kind} ${request.url}`);
}

/**
 * Decides what to write for one request: a new task, a reset task, or
 * nothing (returned as an empty array for flatMap).
 */
function planTask(input: PlanTaskInput): CrawlTask[] {
  const { existing, id, now, request } = input;
  const nowIso = now.toISOString();
  if (existing === undefined) {
    return [{ ...newTaskFields(id, nowIso), ...request }];
  }
  if (!isRequeueDue(existing, now.getTime())) return [];
  const reset: CrawlTask = {
    ...existing,
    ...request,
    attempts: 0,
    error: null,
    status: CRAWL_TASK_STATUS.pending,
    updatedAt: nowIso,
  };
  return [reset];
}

/**
 * The bookkeeping fields of a brand-new pending task.
 */
function newTaskFields(
  id: string,
  nowIso: string,
): Omit<CrawlTask, keyof CrawlTaskRequest> {
  return {
    attempts: 0,
    contentHash: null,
    createdAt: nowIso,
    error: null,
    id,
    status: CRAWL_TASK_STATUS.pending,
    updatedAt: nowIso,
  };
}

/**
 * True when a finished task is old enough to be queued again. Pending and
 * processing tasks are never re-queued.
 */
function isRequeueDue(task: CrawlTask, nowMs: number): boolean {
  const active: readonly string[] = [
    CRAWL_TASK_STATUS.pending,
    CRAWL_TASK_STATUS.processing,
  ];
  if (active.includes(task.status)) return false;
  const delay =
    task.kind === CRAWL_TASK_KIND.sourcePage
      ? SOURCE_PAGE_REQUEUE_AFTER_MS
      : UNIVERSITY_PAGE_REQUEUE_AFTER_MS;
  return nowMs - Date.parse(task.updatedAt) >= delay;
}

/**
 * Compact identification of a queued task for the log.
 */
function describe(task: CrawlTask): string {
  return `${task.id} ${task.kind} ${task.url}`;
}
