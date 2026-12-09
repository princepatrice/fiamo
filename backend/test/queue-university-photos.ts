import "./helpers/target-environment";
import type {
  University,
  UniversityCandidate,
} from "../../shared/shared-interfaces";
import {
  COLLECTIONS,
  CRAWL_TASK_KIND,
  PUBLISHED_FILTER,
} from "../src/constants";
import { photoLookupFollowUps } from "../src/core-functions/core-process-crawl-tasks/helpers/extractors/photo-lookup-follow-ups";
import {
  type CrawlTaskRequest,
  enqueueCrawlTasks,
} from "../src/core-functions/helpers/enqueue-crawl-tasks";
import { getDocuments, queryDocuments } from "../src/utils/firestore-documents";
import { logError, logInfo } from "../src/utils/logger";
import { requeueCrawlTasks } from "./helpers/requeue-crawl-tasks";

/**
 * Manual-run script for university photos, over every published university:
 * 1. starts the Wikimedia photo lookup (ROR record → Wikidata item →
 *    Commons file) for those without a Wikimedia photo;
 * 2. re-reads the home page of those with no photo at all, so its share
 *    picture is stored now instead of at the next refresh (30 days).
 * Universities refreshed later do both from their home page; this one-off
 * covers those already published. Targets the emulators by default and the
 * real project with `--production`. Usage, from backend/:
 * `npm run photos:queue:prod`. Sets a non-zero exit code on failure.
 */
async function main(): Promise<void> {
  const universities = await queryDocuments<University>(
    COLLECTIONS.universities,
    [PUBLISHED_FILTER],
  );
  const candidates = await getDocuments<UniversityCandidate>(
    COLLECTIONS.universityCandidates,
    universities.map((university) => university.id),
  );
  const lookups = universities.flatMap((university) =>
    photoRequests(university, candidates.get(university.id) ?? null),
  );
  const queued = lookups.length > 0 ? await enqueueCrawlTasks(lookups) : 0;
  const homes = await requeueHomePages(universities, candidates);
  logInfo(main.name, "photo work queued", {
    homePagesRequeued: homes,
    lookupsQueued: queued,
    published: universities.length,
  });
}

/**
 * The photo lookup tasks of one published university.
 */
function photoRequests(
  university: University,
  candidate: UniversityCandidate | null,
): CrawlTaskRequest[] {
  const context = { candidate, country: null, university };
  return photoLookupFollowUps(context).map((followUp) => ({
    ...followUp,
    sourceId: null,
    universityId: university.id,
  }));
}

/**
 * Puts the home-page task of every photo-less university back to pending
 * (requeueCrawlTasks), so its share picture is stored even when the page
 * is unchanged. Returns how many tasks were reset.
 */
async function requeueHomePages(
  universities: readonly University[],
  candidates: ReadonlyMap<string, UniversityCandidate>,
): Promise<number> {
  return requeueCrawlTasks(
    CRAWL_TASK_KIND.universityHome,
    photoLessHomeUrls(universities, candidates),
  );
}

/**
 * Home-page URLs of the published universities that have no photo at all.
 */
function photoLessHomeUrls(
  universities: readonly University[],
  candidates: ReadonlyMap<string, UniversityCandidate>,
): string[] {
  return universities
    .filter((university) => university.photo === undefined)
    .map((university) => candidates.get(university.id)?.websiteUrl ?? "")
    .filter((url) => url !== "");
}

main().catch((error: unknown) => {
  logError(main.name, "queueing photo work failed", { error });
  process.exitCode = 1;
});
