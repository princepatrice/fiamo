import type { HttpsOptions } from "firebase-functions/v2/https";
import type { ScheduleOptions } from "firebase-functions/v2/scheduler";
import { LOME_TIME_ZONE, PARSER_KEYS } from "./constants";

/**
 * Region of every deployed function. `us-central1` (Iowa) sits beside the
 * Firestore database (`nam5`, US central multi-region), so each read and write
 * stays in the same area instead of crossing the Atlantic. The frontend's
 * `apiBaseUrl` and shared/endpoints.ts name the same region.
 */
export const FUNCTION_REGION = "us-central1";

/**
 * Runtime options applied to every HTTP endpoint (`handle*`).
 *
 * Deployed in FUNCTION_REGION. `maxInstances` caps scale-out so a traffic
 * spike or abuse cannot run up an unbounded bill on a project that starts on
 * a small budget.
 *
 * `cors: false` turns off firebase-functions' own CORS middleware so the
 * shared request validator owns CORS (§9). Leaving `cors` unset is not
 * enough: the Functions emulator then force-enables that middleware, which
 * reflects ANY origin and answers preflights before the validator runs.
 */
export const HTTP_FUNCTION_OPTIONS: HttpsOptions = {
  cors: false,
  maxInstances: 10,
  region: FUNCTION_REGION,
};

/**
 * Options shared by every scheduled function (`scheduled*`); each one adds
 * its own `schedule`, `memory` and `timeoutSeconds`. Schedules run on the Lomé
 * clock. `maxInstances: 1` with `concurrency: 1` guarantees a job never runs
 * twice at once, which keeps per-host crawl spacing valid and stops two runs
 * from claiming the same work. `retryCount: 0`: a failed run is simply
 * picked up by the next scheduled run, whose state is in Firestore (§20.1).
 */
export const SCHEDULED_FUNCTION_DEFAULTS: Omit<ScheduleOptions, "schedule"> = {
  concurrency: 1,
  maxInstances: 1,
  region: FUNCTION_REGION,
  retryCount: 0,
  timeZone: LOME_TIME_ZONE,
};

/**
 * Minimum gap, in milliseconds, between two requests the crawler sends to the
 * same host. A robots.txt `Crawl-delay` longer than this wins. Read by the
 * crawl worker's CrawlRun.
 */
export const CRAWL_HOST_MIN_DELAY_MS = 5_000;

/**
 * Browser and CDN cache lifetime, in seconds, of the detail endpoints'
 * responses (university, scholarship, country, guide). Short enough that a
 * corrected listing shows within minutes.
 */
export const DETAIL_CACHE_MAX_AGE_SECONDS = 300;

/**
 * Attempts a crawl task gets before it is marked `failed`. Each claim by the
 * worker counts one attempt; read by the worker's task claiming (stale
 * tasks) and by CrawlRun (fetch failures).
 */
export const CRAWL_MAX_ATTEMPTS = 3;

/**
 * Which set of job timings is deployed. "fill": fast, while the site is
 * first being filled (about the first one to two weeks; the crawl worker
 * needs about 85 full runs for ~10,000 pages). "maintain": slower upkeep
 * once it is full. Switching is this one value plus a functions deploy.
 */
const SCHEDULE_PHASE: "fill" | "maintain" = "fill";

/**
 * Timings of the five scheduled jobs for each phase, in Cloud Scheduler
 * syntax on the Lomé clock. Fill: worker every 5 minutes, refresh hourly
 * (REFRESH_BATCH_SIZE universities a run: 150, all 3,000 in about 20
 * hours), discover daily,
 * rebuild every 30 minutes (it only rebuilds when something changed).
 * Maintain: discover every two weeks (1st and 15th), refresh every 6 hours
 * (each university rechecked about every two weeks), worker and rebuild
 * hourly. Expire stays daily in both, so closed scholarships disappear on
 * time.
 */
const JOB_SCHEDULES_BY_PHASE: Record<
  "fill" | "maintain",
  Record<"crawl" | "discover" | "expire" | "rebuild" | "refresh", string>
> = {
  fill: {
    crawl: "every 5 minutes",
    discover: "0 3 * * *",
    expire: "30 0 * * *",
    rebuild: "every 30 minutes",
    refresh: "every 60 minutes",
  },
  maintain: {
    crawl: "every 60 minutes",
    discover: "0 3 1,15 * *",
    expire: "30 0 * * *",
    rebuild: "every 60 minutes",
    refresh: "every 6 hours",
  },
};

/**
 * Timings of the five scheduled jobs in the deployed phase (SCHEDULE_PHASE),
 * read by each `scheduled*` function.
 */
export const JOB_SCHEDULES = JOB_SCHEDULES_BY_PHASE[SCHEDULE_PHASE];

/**
 * Parsers whose sites refuse connections from Google Cloud, so their tasks
 * are only run from the owner's machine (`npm run job:prod -- crawl-local`)
 * and the deployed worker leaves them pending. DAAD's servers time out on
 * every request from the deployed functions (seen 2026-12-08) while
 * answering normally from a home connection.
 */
export const LOCAL_ONLY_PARSER_KEYS: readonly string[] = [
  PARSER_KEYS.daadScholarshipDetail,
  PARSER_KEYS.daadScholarshipList,
];

/**
 * University candidates the hourly refresh job (coreRefreshUniversities)
 * queues per run, for each phase. Fill: 150 an hour, which the crawl
 * worker's parallel lanes absorb with their follow-up pages (about 5 tasks
 * per university). Maintain: 50 every 6 hours, each university rechecked
 * about every two weeks.
 */
const REFRESH_BATCH_SIZES_BY_PHASE: Record<"fill" | "maintain", number> = {
  fill: 150,
  maintain: 50,
};

/**
 * University candidates queued per refresh run in the deployed phase
 * (SCHEDULE_PHASE), read by coreRefreshUniversities.
 */
export const REFRESH_BATCH_SIZE = REFRESH_BATCH_SIZES_BY_PHASE[SCHEDULE_PHASE];
