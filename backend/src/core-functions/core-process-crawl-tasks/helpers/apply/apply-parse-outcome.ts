import type {
  CrawlTask,
  DiscoverySource,
} from "../../../../../../shared/shared-interfaces";
import { COLLECTIONS, CRAWL_TASK_KIND } from "../../../../constants";
import {
  getDocument,
  setDocument,
} from "../../../../utils/firestore-documents";
import { logInfo, logWarn } from "../../../../utils/logger";
import {
  type CrawlTaskRequest,
  enqueueCrawlTasks,
} from "../../../helpers/enqueue-crawl-tasks";
import type { ParseContext, ParseOutcome } from "../parsers/parse-page";
import { applyScholarshipFacts } from "./apply-scholarship-facts";
import { applyUniversityFacts } from "./apply-university-facts";
import { upsertCandidates } from "./upsert-candidates";

/**
 * Input of applyParseOutcome. `changed` is false when the page's content
 * hash equals the last fetch's.
 */
interface ApplyOutcomeInput {
  changed: boolean;
  context: ParseContext;
  outcome: ParseOutcome;
  task: CrawlTask;
}

/**
 * Writes everything a parsed page produced. When the page changed since its
 * last fetch: candidates, university facts and scholarship facts. Always,
 * even for an unchanged page (so pagination and stage 2 keep moving):
 * follow-up pages and the next listing page are queued, and a listing page
 * moves its source's cursor. Firestore errors propagate and fail the task.
 */
export async function applyParseOutcome(
  input: ApplyOutcomeInput,
): Promise<void> {
  const { changed, outcome, task } = input;
  if (changed) {
    await applyEntities(input);
  } else {
    logInfo(applyParseOutcome.name, "page unchanged, entity writes skipped", {
      taskId: task.id,
      url: task.url,
    });
  }
  await queueNextPages(task, outcome);
  if (outcome.advancesCursor && task.sourceId !== null) {
    await moveSourceCursor(task.sourceId, outcome.nextPageUrl);
  }
}

/**
 * Writes candidates, then university facts, then scholarship facts.
 */
async function applyEntities(input: ApplyOutcomeInput): Promise<void> {
  const { context, outcome, task } = input;
  await upsertCandidates(task.sourceId, outcome.candidates);
  if (outcome.university !== null) {
    await applyUniversityFacts({ context, facts: outcome.university, task });
  }
  await applyScholarshipFacts(outcome.scholarships);
}

/**
 * Queues the follow-up pages (inheriting the task's source and university)
 * and the next listing page, if any.
 */
async function queueNextPages(
  task: CrawlTask,
  outcome: ParseOutcome,
): Promise<void> {
  const requests: CrawlTaskRequest[] = outcome.followUps.map((followUp) => ({
    ...followUp,
    sourceId: task.sourceId,
    universityId: task.universityId,
  }));
  if (outcome.nextPageUrl !== null) {
    requests.push({
      kind: CRAWL_TASK_KIND.sourcePage,
      parserKey: task.parserKey,
      sourceId: task.sourceId,
      universityId: null,
      url: outcome.nextPageUrl,
    });
  }
  if (requests.length > 0) await enqueueCrawlTasks(requests);
}

/**
 * Stores where the source's next run starts: the next page, or null when
 * the listing is finished so the next run starts over (§20.1).
 */
async function moveSourceCursor(
  sourceId: string,
  cursor: string | null,
): Promise<void> {
  const source = await getDocument<DiscoverySource>(
    COLLECTIONS.discoverySources,
    sourceId,
  );
  if (source === null) {
    logWarn(moveSourceCursor.name, "source missing, cursor not stored", {
      sourceId,
    });
    return;
  }
  await storeCursor(source, cursor);
}

/**
 * Writes the source with its new cursor.
 */
async function storeCursor(
  source: DiscoverySource,
  cursor: string | null,
): Promise<void> {
  const updatedAt = new Date().toISOString();
  await setDocument(COLLECTIONS.discoverySources, {
    ...source,
    cursor,
    updatedAt,
  });
  logInfo(storeCursor.name, "source cursor moved", {
    cursor: cursor ?? "none",
    sourceId: source.id,
  });
}
