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
import { getDocuments, queryDocuments } from "../src/utils/firestore-documents";
import { logError, logInfo } from "../src/utils/logger";
import { requeueCrawlTasks } from "./helpers/requeue-crawl-tasks";

/**
 * Manual-run script, after the crawler learned to read eligibility,
 * application steps, required documents and programmes: re-reads, for
 * every published university, its home page (which now queues its
 * programmes pages) and its international admissions page (which now
 * yields the three admission sections), instead of waiting for the next
 * refresh (30 days). Targets the emulators by default and the real project
 * with `--production`. Usage, from backend/: `npm run pages:requeue:prod`.
 * Sets a non-zero exit code on failure.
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
  const { admissions, homes } = await requeuePages(universities, candidates);
  logInfo(main.name, "university pages requeued", {
    admissions,
    homes,
    published: universities.length,
  });
}

/**
 * Requeues the universities' home pages and admissions pages; returns how
 * many tasks of each were reset.
 */
async function requeuePages(
  universities: readonly University[],
  candidates: ReadonlyMap<string, UniversityCandidate>,
): Promise<{ admissions: number; homes: number }> {
  const homes = await requeueCrawlTasks(
    CRAWL_TASK_KIND.universityHome,
    homeUrls(universities, candidates),
  );
  const admissions = await requeueCrawlTasks(
    CRAWL_TASK_KIND.universityAdmissionsPage,
    admissionsUrls(universities),
  );
  return { admissions, homes };
}

/**
 * Home-page URLs of the universities, from their candidates.
 */
function homeUrls(
  universities: readonly University[],
  candidates: ReadonlyMap<string, UniversityCandidate>,
): string[] {
  return universities
    .map((university) => candidates.get(university.id)?.websiteUrl ?? "")
    .filter((url) => url !== "");
}

/**
 * International admissions page URLs of the universities that have one.
 */
function admissionsUrls(universities: readonly University[]): string[] {
  return universities.flatMap((university) =>
    university.internationalAdmissionsUrl === null
      ? []
      : [university.internationalAdmissionsUrl],
  );
}

main().catch((error: unknown) => {
  logError(main.name, "requeueing university pages failed", { error });
  process.exitCode = 1;
});
