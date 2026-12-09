import type {
  OpenToTogolese,
  StudyLevel,
} from "../../../../../../shared/shared-interfaces";
import {
  COUNTRY_CODES,
  CRAWL_TASK_KIND,
  PARSER_KEYS,
} from "../../../../constants";
import { createEmptyOutcome } from "./create-empty-outcome";
import { parseJsonBody } from "./parse-json-body";
import type {
  FollowUpRequest,
  ParseInput,
  ParseOutcome,
  ScholarshipFacts,
} from "./parse-page";

/**
 * Opening of the data array in DAAD's `scholarships.js`
 * (`var scholarships = TAFFY([...]);`).
 */
const TAFFY_OPEN = "TAFFY(";

/**
 * DAAD's own ID for Togo in a scholarship's `origin` list (the nationalities
 * that may apply), read from DAAD's `origin.js` on 2026-12-07.
 */
const DAAD_TOGO_ORIGIN_ID = 179;

/**
 * DAAD applicant statuses mapped to the study level the award funds:
 * 1 Undergraduates → bachelor, 3 Graduates → master, 4 Doctoral candidates
 * → PhD. Postdocs (2) and faculty (5) are out of scope and absent.
 */
const DAAD_STATUS_LEVELS: Readonly<Record<number, StudyLevel>> = {
  1: "bachelor",
  3: "master",
  4: "phd",
};

/**
 * DAAD "intentions" in scope: 1 Study, 2 Research/Doctorate. Internships,
 * language courses and teaching stays are excluded.
 */
const DAAD_STUDY_INTENTIONS: readonly number[] = [1, 2];

/**
 * DAAD scholarship database detail page; `?detail=<sapProgid>` selects the
 * programme and `origin` the applicant's country (Togo).
 */
const DAAD_DETAIL_PAGE =
  "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/";

/**
 * Prefix of every DAAD scholarship's Fiamo ID: `daad-<sapProgid>`.
 */
const DAAD_ID_PREFIX = "daad-";

/**
 * Funder name of programmes DAAD itself runs (`isDaad` 1).
 */
const DAAD_FUNDER = "DAAD";

/**
 * Separator between funder and programme in DAAD names
 * ("Konrad-Adenauer-Stiftung (KAS): Scholarship Programme…").
 */
const FUNDER_SEPARATOR = ":";

/**
 * Togo appears in the programme's nationality list: an explicit "yes".
 */
const OPEN_TO_TOGO: OpenToTogolese = "yes";

/**
 * One record of DAAD's `scholarships.js`, reduced to the fields read here.
 */
interface DaadScholarship {
  intentions: number[];
  isDaad: number;
  origin: number[];
  programmnameEn: string;
  sapProgid: number;
  status: number[];
}

/**
 * Parses DAAD's scholarship database data file (the `daad_scholarship_list`
 * parser). Keeps programmes whose nationality list includes Togo, that fund
 * study or a doctorate at bachelor, master or PhD level; writes their known
 * facts (name, funder, levels, Germany, open to Togolese) and queues each
 * programme's detail page, which supplies the deadline, amounts and the
 * application link. One file holds the whole database, so it ends the
 * source's pagination (`nextPageUrl` null).
 *
 * @throws Error when the file does not contain the expected JSON array.
 */
export function parseDaadScholarshipList(input: ParseInput): ParseOutcome {
  const records = parseJsonBody<DaadScholarship[]>(
    extractTaffyJson(input.body, input.task.url),
    input.task.url,
  );
  const scholarships = records.filter(isInScope).map(toScholarshipFacts);
  const followUps: FollowUpRequest[] = scholarships.map(({ sourceUrl }) => ({
    kind: CRAWL_TASK_KIND.sourcePage,
    parserKey: PARSER_KEYS.daadScholarshipDetail,
    url: sourceUrl,
  }));
  return {
    ...createEmptyOutcome(),
    advancesCursor: true,
    followUps,
    scholarships,
  };
}

/**
 * The JSON array inside `TAFFY( … )`.
 *
 * @throws Error naming the URL when the wrapper is missing.
 */
function extractTaffyJson(body: string, url: string): string {
  const start = body.indexOf(TAFFY_OPEN);
  const end = body.lastIndexOf(")");
  if (start === -1 || end <= start) {
    throw new Error(`[extractTaffyJson] no TAFFY data array in ${url}`);
  }
  return body.slice(start + TAFFY_OPEN.length, end);
}

/**
 * True for programmes open to Togolese applicants that fund study or a
 * doctorate at a level Fiamo lists.
 */
function isInScope(record: DaadScholarship): boolean {
  return (
    record.origin?.includes(DAAD_TOGO_ORIGIN_ID) === true &&
    record.intentions?.some((id) => DAAD_STUDY_INTENTIONS.includes(id)) ===
      true &&
    levelsOf(record).length > 0
  );
}

/**
 * The facts the data file establishes about one programme.
 */
function toScholarshipFacts(record: DaadScholarship): ScholarshipFacts {
  const name = record.programmnameEn.trim();
  const funder = funderOf(record, name);
  return {
    destinationCountryCodes: [COUNTRY_CODES.germany],
    ...(funder === null ? {} : { funder }),
    id: `${DAAD_ID_PREFIX}${record.sapProgid}`,
    levels: levelsOf(record),
    name: { en: name, fr: name },
    openToTogolese: OPEN_TO_TOGO,
    sourceUrl: `${DAAD_DETAIL_PAGE}?origin=${DAAD_TOGO_ORIGIN_ID}&detail=${record.sapProgid}`,
  };
}

/**
 * The study levels a programme funds, from its applicant statuses.
 */
function levelsOf(record: DaadScholarship): StudyLevel[] {
  const levels = (record.status ?? []).map((id) => DAAD_STATUS_LEVELS[id]);
  return [...new Set(levels.filter((level) => level !== undefined))];
}

/**
 * "DAAD" for DAAD's own programmes, else the part of the name before the
 * colon, else null (unknown, never guessed).
 */
function funderOf(record: DaadScholarship, name: string): string | null {
  if (record.isDaad === 1) return DAAD_FUNDER;
  const separator = name.indexOf(FUNDER_SEPARATOR);
  return separator > 0 ? name.slice(0, separator).trim() : null;
}
