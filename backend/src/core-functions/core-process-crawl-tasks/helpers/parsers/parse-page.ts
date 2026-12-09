import type {
  Country,
  CrawlTask,
  CrawlTaskKind,
  Scholarship,
  University,
  UniversityCandidate,
} from "../../../../../../shared/shared-interfaces";
import { PARSER_KEYS } from "../../../../constants";
import { logArrayInChunks, logInfo } from "../../../../utils/logger";
import { parseDaadScholarshipDetail } from "./parse-daad-scholarship-detail";
import { parseDaadScholarshipList } from "./parse-daad-scholarship-list";
import { parseRorOrganization } from "./parse-ror-organization";
import { parseRorPage } from "./parse-ror-page";
import { parseUniversityAdmissions } from "./parse-university-admissions";
import { parseUniversityHome } from "./parse-university-home";
import { parseUniversityPrograms } from "./parse-university-programs";
import { parseUniversityScholarship } from "./parse-university-scholarship";
import { parseWikidataItem } from "./parse-wikidata-item";
import { parseWikimediaFile } from "./parse-wikimedia-file";

/**
 * Documents a parser may need besides the page itself, loaded by the worker
 * before parsing. For stage-2 tasks: the university's candidate, its
 * University (null until first created) and its Country. All null for
 * discovery source pages.
 */
export interface ParseContext {
  candidate: UniversityCandidate | null;
  country: Country | null;
  university: University | null;
}

/**
 * Input of parsePage and of every parser: the fetched body (HTML, JSON or
 * JavaScript, per parser), the task, and its context.
 */
export interface ParseInput {
  body: string;
  context: ParseContext;
  task: CrawlTask;
}

/**
 * A university found in a registry, before its website has been read.
 */
export type CandidateFacts = Pick<
  UniversityCandidate,
  "city" | "countryCode" | "name" | "rorId" | "websiteUrl"
>;

/**
 * A page to queue next. The worker copies the parent task's `sourceId` and
 * `universityId` onto it.
 */
export interface FollowUpRequest {
  kind: CrawlTaskKind;
  parserKey: string;
  url: string;
}

/**
 * What a page established about one scholarship. Only determined fields are
 * present: an absent field means "this page did not say", never "none", so
 * merging facts from several pages never erases a known value.
 */
export type ScholarshipFacts = Partial<Scholarship> &
  Pick<Scholarship, "id" | "sourceUrl">;

/**
 * What a page established about the task's university, under the same
 * "only determined fields" rule as ScholarshipFacts.
 */
export type UniversityFacts = Partial<University>;

/**
 * Everything a parser extracted from one page. `advancesCursor` is true for
 * a paginated source listing: the worker then stores `nextPageUrl` (null at
 * the end) as the source's cursor.
 */
export interface ParseOutcome {
  advancesCursor: boolean;
  candidates: CandidateFacts[];
  followUps: FollowUpRequest[];
  nextPageUrl: string | null;
  scholarships: ScholarshipFacts[];
  university: UniversityFacts | null;
}

/**
 * A page parser: pure, synchronous, throws on a page it cannot read.
 */
type PageParser = (input: ParseInput) => ParseOutcome;

/**
 * Every implemented parser, keyed by PARSER_KEYS. `not_implemented` is
 * deliberately absent so its tasks fail with a recorded error.
 */
const PARSERS: Readonly<Record<string, PageParser>> = {
  [PARSER_KEYS.daadScholarshipDetail]: parseDaadScholarshipDetail,
  [PARSER_KEYS.daadScholarshipList]: parseDaadScholarshipList,
  [PARSER_KEYS.rorOrganization]: parseRorOrganization,
  [PARSER_KEYS.rorV2]: parseRorPage,
  [PARSER_KEYS.universityAdmissionsPage]: parseUniversityAdmissions,
  [PARSER_KEYS.universityHome]: parseUniversityHome,
  [PARSER_KEYS.universityProgramsPage]: parseUniversityPrograms,
  [PARSER_KEYS.universityScholarshipPage]: parseUniversityScholarship,
  [PARSER_KEYS.wikidataItem]: parseWikidataItem,
  [PARSER_KEYS.wikimediaFile]: parseWikimediaFile,
};

/**
 * Runs the parser named by the task's `parserKey` and logs what it found.
 *
 * @throws Error naming the parser key and task when no parser exists, or
 *   the parser's own error when the page cannot be read.
 */
export function parsePage(input: ParseInput): ParseOutcome {
  const { parserKey, id, url } = input.task;
  const parser = PARSERS[parserKey];
  if (parser === undefined) {
    throw new Error(
      `[parsePage] no parser for parserKey=${parserKey} task=${id}`,
    );
  }
  logInfo(parsePage.name, "parsing page", {
    bodyLength: input.body.length,
    parserKey,
    taskId: id,
    url,
  });
  const outcome = parser(input);
  logOutcome(input.task, outcome);
  return outcome;
}

/**
 * Logs a parse outcome: counts, the next page, the university facts, and
 * the scholarship facts in chunks.
 */
function logOutcome(task: CrawlTask, outcome: ParseOutcome): void {
  logInfo(logOutcome.name, "page parsed", {
    candidates: outcome.candidates.length,
    followUps: outcome.followUps.map((followUp) => followUp.url),
    nextPageUrl: outcome.nextPageUrl ?? "none",
    taskId: task.id,
    university: outcome.university ?? "none",
  });
  logArrayInChunks(logOutcome.name, "scholarship facts", outcome.scholarships);
}
