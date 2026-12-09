import type {
  FirestoreQueryOptions,
  UniversityCandidate,
} from "../../../../shared/shared-interfaces";
import { REFRESH_BATCH_SIZE } from "../../app-settings";
import { COLLECTIONS, CRAWL_TASK_KIND, PARSER_KEYS } from "../../constants";
import { queryDocuments, setDocuments } from "../../utils/firestore-documents";
import { logArrayInChunks, logInfo } from "../../utils/logger";
import {
  type CrawlTaskRequest,
  enqueueCrawlTasks,
} from "../helpers/enqueue-crawl-tasks";

/**
 * Oldest-first order on `lastEnrichedAt`, REFRESH_BATCH_SIZE (app-settings,
 * per phase) candidates a run. Firestore sorts null before any
 * string, so never-refreshed candidates come first.
 */
const OLDEST_FIRST: FirestoreQueryOptions = {
  limit: REFRESH_BATCH_SIZE,
  orderBy: {
    direction: "asc",
    field: "lastEnrichedAt" satisfies keyof UniversityCandidate,
  },
};

/**
 * Stage 2 of discovery. Picks the university candidates refreshed longest
 * ago (or never), queues each one's official home page as a
 * `university_home` task, and stamps `lastEnrichedAt` with the time it was
 * queued so the next run moves on to other candidates. Every University is
 * created from its candidate (same ID), so ordering candidates covers both.
 * The crawl worker's home parser then queues the admissions and
 * scholarship pages it finds. Firestore errors propagate.
 */
export async function coreRefreshUniversities(): Promise<void> {
  const candidates = await queryDocuments<UniversityCandidate>(
    COLLECTIONS.universityCandidates,
    [],
    OLDEST_FIRST,
  );
  const ids = candidates.map((candidate) => candidate.id);
  logArrayInChunks(coreRefreshUniversities.name, "candidates to refresh", ids);
  if (candidates.length === 0) return;
  const queued = await enqueueCrawlTasks(candidates.map(toHomeTask));
  const lastEnrichedAt = new Date().toISOString();
  await setDocuments(
    COLLECTIONS.universityCandidates,
    candidates.map((candidate) => ({ ...candidate, lastEnrichedAt })),
  );
  logInfo(coreRefreshUniversities.name, "refresh queued", {
    candidates: candidates.length,
    queued,
  });
}

/**
 * The `university_home` task request for one candidate.
 */
function toHomeTask(candidate: UniversityCandidate): CrawlTaskRequest {
  return {
    kind: CRAWL_TASK_KIND.universityHome,
    parserKey: PARSER_KEYS.universityHome,
    sourceId: null,
    universityId: candidate.id,
    url: candidate.websiteUrl,
  };
}
