import type {
  AdminRole,
  CrawlTaskKind,
  CrawlTaskStatus,
  FirestoreQueryFilter,
  PublicationStatus,
  UniversityPhotoSource,
} from "../../shared/shared-interfaces";

/**
 * Registry of every top-level Firestore collection name. All Firestore access
 * goes through utils/firestore-documents.ts with one of these names, never a
 * literal string. `system` holds infrastructure documents such as the health
 * probe and the catalogue build state; `robotsCache` holds each crawled
 * origin's robots.txt (backend-only, see RobotsGate); the rest hold the types
 * defined in shared/shared-interfaces.
 */
export const COLLECTIONS = {
  adminUsers: "adminUsers",
  countries: "countries",
  crawlTasks: "crawlTasks",
  discoverySources: "discoverySources",
  fieldsOfStudy: "fieldsOfStudy",
  guides: "guides",
  programs: "programs",
  robotsCache: "robotsCache",
  scholarships: "scholarships",
  system: "system",
  universities: "universities",
  universityCandidates: "universityCandidates",
} as const;

/**
 * A valid top-level Firestore collection name, derived from COLLECTIONS.
 */
export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];

/**
 * Registry of HTTP status codes sent by endpoints and the request validator.
 * Extend this registry rather than writing a numeric status anywhere else.
 */
export const HTTP_STATUS = {
  badRequest: 400,
  forbidden: 403,
  internalServerError: 500,
  methodNotAllowed: 405,
  noContent: 204,
  notFound: 404,
  ok: 200,
  serviceUnavailable: 503,
  unauthorized: 401,
} as const;

/**
 * Registry of HTTP method names, used by the request validator to reject
 * unsupported methods and to recognize CORS preflight requests.
 */
export const HTTP_METHOD = {
  delete: "DELETE",
  get: "GET",
  options: "OPTIONS",
  patch: "PATCH",
  post: "POST",
  put: "PUT",
} as const;

/**
 * An HTTP method name, derived from HTTP_METHOD.
 */
export type HttpMethod = (typeof HTTP_METHOD)[keyof typeof HTTP_METHOD];

/**
 * Name of the Firebase Auth custom claim that marks a user as a Fiamo admin.
 * Set to `true` by test/grant-admin-role.ts and checked by the request
 * validator when an endpoint requires the admin role.
 */
export const ADMIN_CLAIM = "admin";

/**
 * HTTP header carrying the request's correlation ID. Read from incoming
 * requests and echoed on responses by withCorrelationId; exposed to browsers
 * by the CORS headers so the frontend can show it in error reports.
 */
export const CORRELATION_ID_HEADER = "X-Correlation-Id";

/**
 * The admin role value: required by admin-only endpoints through the request
 * validator's `requiredRole`, and stored on AdminUser documents by
 * test/grant-admin-role.ts.
 */
export const ADMIN_ROLE: AdminRole = "admin";

/**
 * User-Agent sent with every outgoing request by utils/http-request.ts, and
 * the product token matched against robots.txt groups by the crawl worker's
 * RobotsGate. A generic bot identity: it carries no personal name or email.
 */
export const CRAWLER_USER_AGENT = "FiamoBot/1.0";

/**
 * IANA time zone of Togo (UTC+0, no daylight saving). Scheduled functions run
 * on this clock and "today" for scholarship deadlines is the Lomé date.
 */
export const LOME_TIME_ZONE = "Africa/Lome";

/**
 * Registry of the backend-only documents stored in the `system` collection:
 * `catalogueDirty` is written whenever published content changes and
 * `catalogueBuild` records the last catalogue snapshot build. Both are read
 * and written only through core-functions/helpers/catalogue-state.ts.
 */
export const SYSTEM_DOCUMENT_IDS = {
  catalogueBuild: "catalogueBuild",
  catalogueDirty: "catalogueDirty",
} as const;

/**
 * Path, in the project's default Cloud Storage bucket, of the CatalogueSnapshot
 * JSON. Written by the catalogue rebuild helper and read by coreGetCatalogue.
 * The snapshot lives in Storage because it exceeds Firestore's 1 MiB limit.
 */
export const CATALOGUE_OBJECT_PATH = "catalogue/latest.json";

/**
 * Registry of the parsers the crawl worker can run, keyed by the
 * `parserKey` stored on DiscoverySource and CrawlTask documents.
 * `notImplemented` marks a registered but disabled source that has no parser
 * yet; a task carrying it fails with a recorded error.
 */
export const PARSER_KEYS = {
  daadScholarshipDetail: "daad_scholarship_detail",
  daadScholarshipList: "daad_scholarship_list",
  notImplemented: "not_implemented",
  rorOrganization: "ror_organization",
  rorV2: "ror_v2",
  universityAdmissionsPage: "university_admissions_page",
  universityHome: "university_home",
  universityProgramsPage: "university_programs_page",
  universityScholarshipPage: "university_scholarship_page",
  wikidataItem: "wikidata_item",
  wikimediaFile: "wikimedia_file",
} as const;

/**
 * Registry of PublicationStatus values, used wherever code filters on or sets
 * a listing's status.
 */
export const PUBLICATION_STATUS = {
  draft: "draft",
  expired: "expired",
  published: "published",
} as const satisfies Record<string, PublicationStatus>;

/**
 * Registry of CrawlTaskStatus values, used by the enqueue helper and the
 * crawl worker.
 */
export const CRAWL_TASK_STATUS = {
  done: "done",
  failed: "failed",
  pending: "pending",
  processing: "processing",
  skippedRobots: "skipped_robots",
} as const satisfies Record<string, CrawlTaskStatus>;

/**
 * Registry of CrawlTaskKind values, used by discovery, refresh and the crawl
 * worker's parsers when they queue pages.
 */
export const CRAWL_TASK_KIND = {
  sourcePage: "source_page",
  universityAdmissionsPage: "university_admissions_page",
  universityHome: "university_home",
  universityPhotoPage: "university_photo_page",
  universityProgramsPage: "university_programs_page",
  universityScholarshipPage: "university_scholarship_page",
} as const satisfies Record<string, CrawlTaskKind>;

/**
 * Registry of the ISO 3166-1 alpha-2 codes of the five destination countries
 * covered in this phase. Used by the reference-data and discovery seed
 * scripts and by country-specific extraction rules (Studienkolleg for
 * Germany, Études en France for France, dollar sign for Canada and the USA).
 */
export const COUNTRY_CODES = {
  canada: "CA",
  china: "CN",
  france: "FR",
  germany: "DE",
  unitedStates: "US",
} as const;

/**
 * The `where` clause that keeps only published listings (universities,
 * scholarships, programs, guides). Used by every public read so drafts and
 * expired listings never leave the backend.
 */
export const PUBLISHED_FILTER: FirestoreQueryFilter = {
  field: "status",
  operator: "==",
  value: PUBLICATION_STATUS.published,
};

/**
 * Where a crawl worker run executes. "cloud": the deployed
 * scheduledProcessCrawlTasks, which skips the parsers in
 * LOCAL_ONLY_PARSER_KEYS. "local": a run from the owner's machine
 * (test/run-scheduled-job.ts `crawl-local`), which takes only those.
 */
export const CRAWL_SCOPE = {
  cloud: "cloud",
  local: "local",
} as const;

/**
 * A CRAWL_SCOPE value.
 */
export type CrawlScope = (typeof CRAWL_SCOPE)[keyof typeof CRAWL_SCOPE];

/**
 * Registry of UniversityPhotoSource values. Set by the university home-page
 * parser (`website`) and the Commons file-page parser (`wikimedia`); a
 * `wikimedia` photo is never replaced by a `website` one.
 */
export const UNIVERSITY_PHOTO_SOURCE = {
  website: "website",
  wikimedia: "wikimedia",
} as const satisfies Record<string, UniversityPhotoSource>;
