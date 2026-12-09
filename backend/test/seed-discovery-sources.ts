import "./helpers/target-environment";
import type {
  DiscoverySource,
  DiscoverySourceKind,
} from "../../shared/shared-interfaces";
import { COLLECTIONS, COUNTRY_CODES, PARSER_KEYS } from "../src/constants";
import { getDocuments, setDocuments } from "../src/utils/firestore-documents";
import { logArrayInChunks, logError, logInfo } from "../src/utils/logger";

/**
 * A DiscoverySource as declared here: run state (`cursor`, `lastRunAt`) and
 * timestamps are filled in by the seed.
 */
type SourceSeed = Pick<
  DiscoverySource,
  "countryCodes" | "enabled" | "id" | "kind" | "name" | "parserKey" | "startUrl"
>;

/**
 * Kind of a university registry source.
 */
const REGISTRY: DiscoverySourceKind = "university_registry";

/**
 * Kind of a scholarship directory source.
 */
const DIRECTORY: DiscoverySourceKind = "scholarship_directory";

/**
 * ROR v2 search for active education organizations, without the country.
 */
const ROR_SEARCH_PREFIX =
  "https://api.ror.org/v2/organizations?filter=types:education,status:active,country.country_code:";

/**
 * ENABLED. Research Organization Registry (ror.org), one source per
 * country. Open CC0 data, public API without registration (2,000 requests
 * per 5 minutes per IP). api.ror.org/robots.txt answers 403, which RFC 9309
 * treats as "unavailable": crawling is allowed.
 */
const ROR_SOURCES: readonly SourceSeed[] = Object.values(COUNTRY_CODES).map(
  (code) => ({
    countryCodes: [code],
    enabled: true,
    id: `ror-${code.toLowerCase()}`,
    kind: REGISTRY,
    name: `ROR education organizations (${code})`,
    parserKey: PARSER_KEYS.rorV2,
    startUrl: `${ROR_SEARCH_PREFIX}${code}`,
  }),
);

/**
 * ENABLED. DAAD scholarship database (Germany), read from the data file the
 * public search page loads (146 programmes, 82 open to Togo when checked).
 * www2.daad.de has no robots.txt (404: allowed). The site's content is
 * copyrighted, so only facts are stored, never descriptions.
 */
const DAAD_SCHOLARSHIPS: SourceSeed = {
  countryCodes: [COUNTRY_CODES.germany],
  enabled: true,
  id: "daad-scholarship-database",
  kind: DIRECTORY,
  name: "DAAD scholarship database",
  parserKey: PARSER_KEYS.daadScholarshipList,
  startUrl:
    "https://www2.daad.de/bundles/daadstipendiendatenbanklsh/data/a/js/scholarships.js",
};

/**
 * DISABLED. Wikidata SPARQL endpoint: its robots.txt disallows `/sparql`
 * for every user agent.
 */
const WIKIDATA: SourceSeed = {
  countryCodes: Object.values(COUNTRY_CODES),
  enabled: false,
  id: "wikidata-universities",
  kind: REGISTRY,
  name: "Wikidata universities (robots.txt disallows /sparql)",
  parserKey: PARSER_KEYS.notImplemented,
  startUrl: "https://query.wikidata.org/sparql",
};

/**
 * DISABLED. CampusBourses (Campus France scholarship directory): a
 * JavaScript single-page app whose data comes from an undocumented API.
 */
const CAMPUS_BOURSES: SourceSeed = {
  countryCodes: [COUNTRY_CODES.france],
  enabled: false,
  id: "campusbourses",
  kind: DIRECTORY,
  name: "CampusBourses (undocumented API behind a JavaScript app)",
  parserKey: PARSER_KEYS.notImplemented,
  startUrl: "https://campusbourses.campusfrance.org/",
};

/**
 * DISABLED. EduCanada scholarships for international students: the site
 * timed out on every connection attempt when checked.
 */
const EDUCANADA: SourceSeed = {
  countryCodes: [COUNTRY_CODES.canada],
  enabled: false,
  id: "educanada-scholarships",
  kind: DIRECTORY,
  name: "EduCanada scholarships (unreachable when checked)",
  parserKey: PARSER_KEYS.notImplemented,
  startUrl: "https://www.educanada.ca/scholarships-bourses/non_can/index.aspx",
};

/**
 * DISABLED. Erasmus Mundus joint master catalogue: allowed by robots.txt,
 * but its pages give neither host countries nor deadlines (they point to
 * each consortium's site), so no publishable scholarship comes from it.
 */
const ERASMUS_MUNDUS: SourceSeed = {
  countryCodes: [COUNTRY_CODES.france, COUNTRY_CODES.germany],
  enabled: false,
  id: "erasmus-mundus-catalogue",
  kind: DIRECTORY,
  name: "Erasmus Mundus catalogue (no countries or deadlines on its pages)",
  parserKey: PARSER_KEYS.notImplemented,
  startUrl:
    "https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en",
};

/**
 * DISABLED. Campus China: answers automated clients with a JavaScript bot
 * challenge (HTTP 412/403), which the crawler must not circumvent.
 */
const CAMPUS_CHINA: SourceSeed = {
  countryCodes: [COUNTRY_CODES.china],
  enabled: false,
  id: "campus-china",
  kind: DIRECTORY,
  name: "Campus China (bot challenge)",
  parserKey: PARSER_KEYS.notImplemented,
  startUrl: "https://www.campuschina.org/",
};

/**
 * DISABLED. Study in China (China Scholarship Council portal): served a
 * maintenance page when checked.
 */
const STUDY_IN_CHINA: SourceSeed = {
  countryCodes: [COUNTRY_CODES.china],
  enabled: false,
  id: "study-in-china-csc",
  kind: DIRECTORY,
  name: "Study in China CSC portal (maintenance page when checked)",
  parserKey: PARSER_KEYS.notImplemented,
  startUrl: "https://www.studyinchina.edu.cn/",
};

/**
 * Every discovery source, enabled or not, so the registry documents why
 * each candidate source is or is not read.
 */
const SOURCES: readonly SourceSeed[] = [
  ...ROR_SOURCES,
  DAAD_SCHOLARSHIPS,
  WIKIDATA,
  CAMPUS_BOURSES,
  EDUCANADA,
  ERASMUS_MUNDUS,
  CAMPUS_CHINA,
  STUDY_IN_CHINA,
];

/**
 * Manual-run script that writes the discovery source registry to Firestore:
 * the emulator by default, the real project with `--production`
 * (`npm run seed:sources:prod`, helpers/target-environment.ts). Re-running is safe: each source keeps its `cursor`,
 * `lastRunAt` and `createdAt`, while its declared fields (including
 * `enabled`) are reset from this file. Usage, from backend/ with the
 * emulators running: `npm run seed:sources`.
 */
async function seedDiscoverySources(): Promise<void> {
  const now = new Date().toISOString();
  const existing = await getDocuments<DiscoverySource>(
    COLLECTIONS.discoverySources,
    SOURCES.map((source) => source.id),
  );
  const sources: DiscoverySource[] = SOURCES.map((seed) => {
    const previous = existing.get(seed.id);
    return {
      ...seed,
      createdAt: previous?.createdAt ?? now,
      cursor: previous?.cursor ?? null,
      lastRunAt: previous?.lastRunAt ?? null,
      updatedAt: now,
    };
  });
  await setDocuments(COLLECTIONS.discoverySources, sources);
  logSeeded(sources);
}

/**
 * Logs which sources are enabled and which are disabled.
 */
function logSeeded(sources: readonly DiscoverySource[]): void {
  const enabled = sources.filter((source) => source.enabled);
  const disabled = sources.filter((source) => !source.enabled);
  logArrayInChunks(
    logSeeded.name,
    "enabled sources",
    enabled.map((source) => source.id),
  );
  logArrayInChunks(
    logSeeded.name,
    "disabled sources",
    disabled.map((source) => source.id),
  );
  logInfo(logSeeded.name, "discovery sources seeded", {
    count: sources.length,
  });
}

/**
 * Runs the seed and sets a non-zero exit code on failure.
 */
function main(): void {
  seedDiscoverySources().catch((error: unknown) => {
    logError(main.name, "seeding discovery sources failed", { error });
    process.exitCode = 1;
  });
}

main();
