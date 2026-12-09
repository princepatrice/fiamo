import robotsParser from "robots-parser";
import { COLLECTIONS, CRAWLER_USER_AGENT } from "../../../constants";
import { getDocument, setDocument } from "../../../utils/firestore-documents";
import {
  type HttpRequestOptions,
  sendHttpRequest,
} from "../../../utils/http-request";
import { logInfo, logWarn } from "../../../utils/logger";
import { slugify } from "../../../utils/slugify";

/**
 * How long a stored robots.txt is trusted before it is fetched again
 * (24 hours, the refresh period RFC 9309 recommends at most).
 */
const ROBOTS_CACHE_TTL_MS = 86_400_000;

/**
 * Longest robots.txt `Crawl-delay` honoured, in milliseconds; a longer one
 * is capped so one host cannot stall a whole run.
 */
const MAX_CRAWL_DELAY_MS = 60_000;

/**
 * Milliseconds in a second (`Crawl-delay` is in seconds).
 */
const MS_PER_SECOND = 1_000;

/**
 * Where robots.txt lives on every origin.
 */
const ROBOTS_PATH = "/robots.txt";

/**
 * Largest robots.txt read (512 KiB, above RFC 9309's 500 KiB minimum).
 */
const ROBOTS_MAX_BYTES = 524_288;

/**
 * Accept header for robots.txt.
 */
const ROBOTS_ACCEPT = "text/plain";

/**
 * Time allowed for the robots.txt request (8 seconds). A live site serves
 * this small file quickly; a dead one would otherwise hold the run for the
 * full default timeout.
 */
const ROBOTS_TIMEOUT_MS = 8_000;

/**
 * Retries within one run for robots.txt: none. An unreachable origin's task
 * is already retried on later runs (up to CRAWL_MAX_ATTEMPTS), so retrying
 * here only costs run time: with the defaults a dead site took about 66
 * seconds of the run's 6-minute start window.
 */
const ROBOTS_MAX_RETRIES = 0;

/**
 * Request options shared by every robots.txt fetch; the URL is added per
 * origin.
 */
const ROBOTS_REQUEST: Omit<HttpRequestOptions, "url"> = {
  accept: ROBOTS_ACCEPT,
  maxBodyBytes: ROBOTS_MAX_BYTES,
  maxRetries: ROBOTS_MAX_RETRIES,
  timeoutMs: ROBOTS_TIMEOUT_MS,
};

/**
 * Longest cache document ID built from an origin.
 */
const MAX_CACHE_ID_LENGTH = 200;

/**
 * Lowest status of the range RFC 9309 calls "unavailable" (4xx): the
 * crawler may then access everything.
 */
const CLIENT_ERROR_MIN_STATUS = 400;

/**
 * Lowest server-error status: robots.txt is "unreachable", crawling stops.
 */
const SERVER_ERROR_MIN_STATUS = 500;

/**
 * "Too Many Requests": excluded from "unavailable", treated as unreachable.
 */
const TOO_MANY_REQUESTS_STATUS = 429;

/**
 * Registry of RobotsVerdict decisions.
 */
const DECISION = {
  allowed: "allowed",
  disallowed: "disallowed",
  unreachable: "unreachable",
} as const;

/**
 * A parsed robots.txt, as returned by robots-parser.
 */
type Robot = ReturnType<typeof robotsParser>;

/**
 * `robotsCache/{id}`: an origin's robots.txt body ("" when the site has
 * none, meaning allow all) and when it was fetched. Backend-only.
 */
interface RobotsCacheEntry {
  body: string;
  fetchedAt: string;
  id: string;
  origin: string;
}

/**
 * Whether a URL may be fetched. `unreachable` means robots.txt could not be
 * read (network error, 429 or 5xx); RFC 9309 then forbids crawling, and the
 * caller retries later rather than recording a robots refusal.
 * `crawlDelayMs` is the host's capped `Crawl-delay`, 0 when none.
 */
export interface RobotsVerdict {
  crawlDelayMs: number;
  decision: (typeof DECISION)[keyof typeof DECISION];
}

/**
 * Obeys robots.txt for the crawl worker (RFC 9309, user agent
 * CRAWLER_USER_AGENT). Each origin's file is read once per run (kept in
 * memory) and shared across runs through the `robotsCache` collection for
 * ROBOTS_CACHE_TTL_MS. A missing file (4xx) allows everything; an
 * unreachable one blocks the origin for this run without being cached.
 * `beforeFetch` is awaited before each robots.txt request so it obeys the
 * same per-host spacing as page requests.
 */
export class RobotsGate {
  private readonly robots = new Map<string, Robot | null>();

  /**
   * @param beforeFetch Called with the host before fetching its robots.txt.
   */
  constructor(private readonly beforeFetch: (host: string) => Promise<void>) {}

  /**
   * Decides whether `url` may be fetched and returns the host's crawl
   * delay. Logs every refusal. Firestore errors propagate.
   */
  async check(url: string): Promise<RobotsVerdict> {
    const robot = await this.robotFor(new URL(url).origin);
    if (robot === null) {
      logWarn(RobotsGate.name, "robots.txt unreachable, url not fetched", {
        url,
      });
      return { crawlDelayMs: 0, decision: DECISION.unreachable };
    }
    const delaySeconds = robot.getCrawlDelay(CRAWLER_USER_AGENT) ?? 0;
    const crawlDelayMs = Math.min(
      delaySeconds * MS_PER_SECOND,
      MAX_CRAWL_DELAY_MS,
    );
    if (robot.isAllowed(url, CRAWLER_USER_AGENT) === false) {
      logInfo(RobotsGate.name, "url disallowed by robots.txt", { url });
      return { crawlDelayMs, decision: DECISION.disallowed };
    }
    return { crawlDelayMs, decision: DECISION.allowed };
  }

  /**
   * The parsed robots.txt of an origin, null when unreachable, memoized
   * for the run.
   */
  private async robotFor(origin: string): Promise<Robot | null> {
    const known = this.robots.get(origin);
    if (known !== undefined) return known;
    const body = await this.loadBody(origin);
    const robot =
      body === null ? null : robotsParser(`${origin}${ROBOTS_PATH}`, body);
    this.robots.set(origin, robot);
    return robot;
  }

  /**
   * The robots.txt body from the cache when fresh, else fetched and cached.
   */
  private async loadBody(origin: string): Promise<string | null> {
    const cached = await readCachedRobots(origin);
    if (
      cached !== null &&
      Date.now() - Date.parse(cached.fetchedAt) < ROBOTS_CACHE_TTL_MS
    ) {
      logInfo(RobotsGate.name, "robots.txt from cache", {
        fetchedAt: cached.fetchedAt,
        origin,
      });
      return cached.body;
    }
    const body = await this.fetchBody(origin);
    if (body !== null) await writeCachedRobots(origin, body);
    return body;
  }

  /**
   * Fetches robots.txt in one short attempt (ROBOTS_REQUEST): its body, ""
   * when the site has none (4xx except 429), or null when unreachable (no
   * answer within ROBOTS_TIMEOUT_MS, 429 or 5xx).
   */
  private async fetchBody(origin: string): Promise<string | null> {
    await this.beforeFetch(new URL(origin).host);
    const response = await sendHttpRequest({
      ...ROBOTS_REQUEST,
      url: `${origin}${ROBOTS_PATH}`,
    });
    if (response.ok) return response.body;
    const status = response.status ?? SERVER_ERROR_MIN_STATUS;
    const unavailable =
      status >= CLIENT_ERROR_MIN_STATUS &&
      status < SERVER_ERROR_MIN_STATUS &&
      status !== TOO_MANY_REQUESTS_STATUS;
    logInfo(RobotsGate.name, "robots.txt not served", {
      origin,
      status,
      unavailable,
    });
    return unavailable ? "" : null;
  }
}

/**
 * The cache document ID of an origin.
 */
function cacheId(origin: string): string {
  return slugify(origin, MAX_CACHE_ID_LENGTH);
}

/**
 * Reads an origin's cached robots.txt, or null.
 */
function readCachedRobots(origin: string): Promise<RobotsCacheEntry | null> {
  return getDocument<RobotsCacheEntry>(
    COLLECTIONS.robotsCache,
    cacheId(origin),
  );
}

/**
 * Stores an origin's robots.txt body with the current time.
 */
async function writeCachedRobots(origin: string, body: string): Promise<void> {
  const entry: RobotsCacheEntry = {
    body,
    fetchedAt: new Date().toISOString(),
    id: cacheId(origin),
    origin,
  };
  await setDocument(COLLECTIONS.robotsCache, entry);
}
