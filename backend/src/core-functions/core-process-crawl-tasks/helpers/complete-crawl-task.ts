import type { CrawlTask } from "../../../../../shared/shared-interfaces";
import { CRAWL_TASK_STATUS } from "../../../constants";
import { hashText } from "../../../utils/hash-text";
import { logInfo, logWarn } from "../../../utils/logger";
import { applyParseOutcome } from "./apply/apply-parse-outcome";
import { loadParseContext } from "./load-parse-context";
import { parsePage } from "./parsers/parse-page";

/**
 * Content types the parsers can read: HTML, JSON, JavaScript data files and
 * plain text. Anything else (PDF, images) is refused.
 */
const PARSABLE_CONTENT_TYPE = /html|json|javascript|text\/plain|xml/;

/**
 * The fields of a CrawlTask that change when it finishes.
 */
export type TaskUpdate = Pick<CrawlTask, "contentHash" | "error" | "status">;

/**
 * A fetched page, as returned by the shared HTTP helper.
 */
export interface FetchedPage {
  body: string;
  contentType: string;
}

/**
 * Turns a fetched page into results: refuses unparsable content types,
 * hashes the body to detect an unchanged page, loads the task's context,
 * parses with the task's parser, and writes the outcome (entity writes are
 * skipped for an unchanged page). Returns the `done` update with the new
 * content hash. Parser and Firestore errors propagate, so the caller marks
 * the task failed.
 */
export async function completeCrawlTask(
  task: CrawlTask,
  page: FetchedPage,
): Promise<TaskUpdate> {
  if (!PARSABLE_CONTENT_TYPE.test(page.contentType.toLowerCase())) {
    return refuseContentType(task, page.contentType);
  }
  const contentHash = hashText(page.body);
  const changed = contentHash !== task.contentHash;
  const context = await loadParseContext(task);
  const outcome = parsePage({ body: page.body, context, task });
  await applyParseOutcome({ changed, context, outcome, task });
  logInfo(completeCrawlTask.name, "task completed", {
    changed,
    taskId: task.id,
  });
  return { contentHash, error: null, status: CRAWL_TASK_STATUS.done };
}

/**
 * The `failed` update for a page whose content type no parser reads.
 * Not retried: the same URL will serve the same type.
 */
function refuseContentType(task: CrawlTask, contentType: string): TaskUpdate {
  const error = `unsupported content type ${contentType || "none"}`;
  logWarn(refuseContentType.name, "page not parsable", {
    error,
    taskId: task.id,
  });
  return {
    contentHash: task.contentHash,
    error,
    status: CRAWL_TASK_STATUS.failed,
  };
}
