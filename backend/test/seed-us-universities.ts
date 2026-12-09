import "./helpers/target-environment";
import { readFileSync } from "node:fs";
import type { UniversityCandidate } from "../../shared/shared-interfaces";
import {
  COLLECTIONS,
  COUNTRY_CODES,
  CRAWL_TASK_KIND,
  PARSER_KEYS,
} from "../src/constants";
import { upsertCandidates } from "../src/core-functions/core-process-crawl-tasks/helpers/apply/upsert-candidates";
import type { CandidateFacts } from "../src/core-functions/core-process-crawl-tasks/helpers/parsers/parse-page";
import {
  type CrawlTaskRequest,
  enqueueCrawlTasks,
} from "../src/core-functions/helpers/enqueue-crawl-tasks";
import { getDocuments, setDocuments } from "../src/utils/firestore-documents";
import { logError, logInfo } from "../src/utils/logger";
import { slugify } from "../src/utils/slugify";
import { parseCsv } from "./helpers/parse-csv";

/**
 * Source ID recorded in each candidate's `sourceIds`: the IPEDS
 * institutional directory of the U.S. Department of Education (NCES). It
 * is a manual seed, not a DiscoverySource document.
 */
const IPEDS_SOURCE_ID = "ipeds-us";

/**
 * IPEDS `SECTOR` codes kept: 1 public 4-year, 2 private non-profit 4-year,
 * 4 public 2-year (community colleges). For-profit sectors are left out.
 */
const KEPT_SECTORS: ReadonlySet<string> = new Set(["1", "2", "4"]);

/**
 * IPEDS value of a yes/no flag (`DEGGRANT`, `CYACTIVE`) meaning yes.
 */
const IPEDS_YES = "1";

/**
 * The 50 states and DC by IPEDS `STABBR` code; territories are left out.
 */
const STATE_NAMES: Readonly<Record<string, string>> = {
  AK: "Alaska",
  AL: "Alabama",
  AR: "Arkansas",
  AZ: "Arizona",
  CA: "California",
  CO: "Colorado",
  CT: "Connecticut",
  DC: "District of Columbia",
  DE: "Delaware",
  FL: "Florida",
  GA: "Georgia",
  HI: "Hawaii",
  IA: "Iowa",
  ID: "Idaho",
  IL: "Illinois",
  IN: "Indiana",
  KS: "Kansas",
  KY: "Kentucky",
  LA: "Louisiana",
  MA: "Massachusetts",
  MD: "Maryland",
  ME: "Maine",
  MI: "Michigan",
  MN: "Minnesota",
  MO: "Missouri",
  MS: "Mississippi",
  MT: "Montana",
  NC: "North Carolina",
  ND: "North Dakota",
  NE: "Nebraska",
  NH: "New Hampshire",
  NJ: "New Jersey",
  NM: "New Mexico",
  NV: "Nevada",
  NY: "New York",
  OH: "Ohio",
  OK: "Oklahoma",
  OR: "Oregon",
  PA: "Pennsylvania",
  RI: "Rhode Island",
  SC: "South Carolina",
  SD: "South Dakota",
  TN: "Tennessee",
  TX: "Texas",
  UT: "Utah",
  VA: "Virginia",
  VT: "Vermont",
  WA: "Washington",
  WI: "Wisconsin",
  WV: "West Virginia",
  WY: "Wyoming",
};

/**
 * Byte-order mark at the start of the IPEDS file.
 */
const BYTE_ORDER_MARK = /^﻿/;

/**
 * Prefix dropped from a website's host before it becomes an ID.
 */
const WWW_PREFIX = /^www\./;

/**
 * An address that already names its scheme.
 */
const HAS_SCHEME = /^https?:\/\//i;

/**
 * Scheme given to IPEDS addresses, which are stored without one.
 */
const HTTPS_PREFIX = "https://";

/**
 * Reads one named column of an IPEDS row, trimmed; "" when absent.
 */
type ColumnReader = (row: readonly string[], name: string) => string;

/**
 * One kept IPEDS institution: its candidate ID and the official pages the
 * directory lists for it.
 */
interface IpedsSchool {
  admissionsUrl: string | null;
  aidUrl: string | null;
  city: string;
  id: string;
  name: string;
  state: string;
  websiteUrl: string;
}

/**
 * Manual-run script: seeds every active, degree-granting public,
 * private non-profit and community college of the 50 states and DC from
 * the IPEDS directory file (HD2024.csv) as university candidates, then
 * queues, state by state in alphabetical order of state name, each
 * school's home page, its official admissions page (`ADMINURL`) and its
 * financial aid page (`FAIDURL`). The worker claims tasks oldest first, so
 * states are crawled in that order. Each seeded candidate's
 * `lastEnrichedAt` is stamped so the hourly refresh moves on to others.
 * Safe to re-run: candidates merge and pages already queued are skipped.
 * Usage, from backend/: `npx tsx test/seed-us-universities.ts <HD2024.csv>
 * --production`. Sets a non-zero exit code on failure.
 */
async function main(): Promise<void> {
  const csvPath = process.argv.slice(2).find((arg) => arg.endsWith(".csv"));
  if (csvPath === undefined) {
    throw new Error("missing argument: path to the IPEDS HD2024.csv file");
  }
  const schools = readSchools(csvPath);
  logInfo(main.name, "IPEDS schools read", {
    csvPath,
    schools: schools.length,
  });
  await upsertCandidates(IPEDS_SOURCE_ID, schools.map(toCandidateFacts));
  const queued = await queueByState(schools);
  logInfo(main.name, "US universities seeded", {
    queued,
    schools: schools.length,
  });
}

/**
 * The kept schools of the IPEDS file, one per website domain (the first
 * row wins; branch campuses often share their system's domain).
 */
function readSchools(csvPath: string): IpedsSchool[] {
  const text = readFileSync(csvPath, "utf8").replace(BYTE_ORDER_MARK, "");
  const [header = [], ...rows] = parseCsv(text);
  const column = columnReader(header);
  const byId = new Map<string, IpedsSchool>();
  for (const row of rows.filter((candidate) => isKept(candidate, column))) {
    const school = toSchool(row, column);
    if (school.id !== "" && !byId.has(school.id)) byId.set(school.id, school);
  }
  return [...byId.values()];
}

/**
 * A reader of the file's columns by header name.
 */
function columnReader(header: readonly string[]): ColumnReader {
  const indexes = new Map(header.map((name, index) => [name.trim(), index]));
  return (row, name) => {
    const index = indexes.get(name);
    return index === undefined ? "" : (row[index] ?? "").trim();
  };
}

/**
 * True for an active, degree-granting school of a kept sector in one of
 * the 50 states or DC.
 */
function isKept(row: readonly string[], column: ColumnReader): boolean {
  return (
    column(row, "STABBR") in STATE_NAMES &&
    column(row, "DEGGRANT") === IPEDS_YES &&
    column(row, "CYACTIVE") === IPEDS_YES &&
    KEPT_SECTORS.has(column(row, "SECTOR"))
  );
}

/**
 * The school of one IPEDS row.
 */
function toSchool(row: readonly string[], column: ColumnReader): IpedsSchool {
  const websiteUrl = toUrl(column(row, "WEBADDR")) ?? "";
  return {
    admissionsUrl: toUrl(column(row, "ADMINURL")),
    aidUrl: toUrl(column(row, "FAIDURL")),
    city: column(row, "CITY"),
    id: candidateId(websiteUrl),
    name: column(row, "INSTNM"),
    state: column(row, "STABBR"),
    websiteUrl,
  };
}

/**
 * A full https address for an IPEDS address (stored without scheme), or
 * null when empty or unparsable.
 */
function toUrl(raw: string): string | null {
  if (raw === "") return null;
  const address = HAS_SCHEME.test(raw) ? raw : `${HTTPS_PREFIX}${raw}`;
  return URL.canParse(address) ? new URL(address).href : null;
}

/**
 * The candidate (and University) ID of a website: its host without
 * `www.`, dots turned into hyphens; "" without a host. Must stay identical
 * to upsertCandidates' rule so tasks point at the candidates it writes.
 */
function candidateId(websiteUrl: string): string {
  if (!URL.canParse(websiteUrl)) return "";
  const host = new URL(websiteUrl).hostname.toLowerCase();
  return slugify(host.replace(WWW_PREFIX, ""));
}

/**
 * The candidate facts of a school.
 */
function toCandidateFacts(school: IpedsSchool): CandidateFacts {
  return {
    city: school.city === "" ? null : school.city,
    countryCode: COUNTRY_CODES.unitedStates,
    name: school.name,
    rorId: null,
    websiteUrl: school.websiteUrl,
  };
}

/**
 * Queues the schools' pages one state after another, in alphabetical order
 * of state name, so each state's tasks are older than the next state's.
 * Returns how many tasks were written.
 */
async function queueByState(schools: readonly IpedsSchool[]): Promise<number> {
  const states = Object.keys(STATE_NAMES).sort((a, b) =>
    STATE_NAMES[a].localeCompare(STATE_NAMES[b]),
  );
  let queued = 0;
  for (const state of states) {
    const inState = schools.filter((school) => school.state === state);
    if (inState.length > 0) queued += await queueState(state, inState);
  }
  return queued;
}

/**
 * Queues one state's pages and stamps its candidates as refreshed.
 */
async function queueState(
  state: string,
  schools: readonly IpedsSchool[],
): Promise<number> {
  const queued = await enqueueCrawlTasks(schools.flatMap(toTasks));
  await stampCandidates(schools.map((school) => school.id));
  logInfo(queueState.name, "state queued", {
    queued,
    schools: schools.length,
    state,
  });
  return queued;
}

/**
 * The home, admissions and financial aid page tasks of one school; a page
 * IPEDS does not list is left out.
 */
function toTasks(school: IpedsSchool): CrawlTaskRequest[] {
  const pages: Omit<CrawlTaskRequest, "sourceId" | "universityId">[] = [
    {
      kind: CRAWL_TASK_KIND.universityHome,
      parserKey: PARSER_KEYS.universityHome,
      url: school.websiteUrl,
    },
    ...optionalPage(school.admissionsUrl, "universityAdmissionsPage"),
    ...optionalPage(school.aidUrl, "universityScholarshipPage"),
  ];
  return pages.map((page) => ({
    ...page,
    sourceId: null,
    universityId: school.id,
  }));
}

/**
 * The page task fields for a URL with the kind and parser of the same
 * name, or nothing when the URL is null.
 */
function optionalPage(
  url: string | null,
  key: "universityAdmissionsPage" | "universityScholarshipPage",
): Omit<CrawlTaskRequest, "sourceId" | "universityId">[] {
  if (url === null) return [];
  return [{ kind: CRAWL_TASK_KIND[key], parserKey: PARSER_KEYS[key], url }];
}

/**
 * Sets `lastEnrichedAt` to now on the candidates, so the hourly refresh
 * does not queue their home pages again.
 */
async function stampCandidates(ids: readonly string[]): Promise<void> {
  const candidates = await getDocuments<UniversityCandidate>(
    COLLECTIONS.universityCandidates,
    ids,
  );
  const lastEnrichedAt = new Date().toISOString();
  await setDocuments(
    COLLECTIONS.universityCandidates,
    [...candidates.values()].map((candidate) => ({
      ...candidate,
      lastEnrichedAt,
    })),
  );
}

main().catch((error: unknown) => {
  logError(main.name, "seeding US universities failed", { error });
  process.exitCode = 1;
});
