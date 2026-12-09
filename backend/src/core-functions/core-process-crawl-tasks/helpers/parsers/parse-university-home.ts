import { CRAWL_TASK_KIND, PARSER_KEYS } from "../../../../constants";
import { extractLevels } from "../extractors/extract-levels";
import { loadPage } from "../extractors/load-page";
import {
  type UniversityLinks,
  findUniversityLinks,
} from "../extractors/page-links";
import { photoLookupFollowUps } from "../extractors/photo-lookup-follow-ups";
import { readWebsitePhoto } from "../extractors/read-website-photo";
import { createEmptyOutcome } from "./create-empty-outcome";
import type { FollowUpRequest, ParseInput, ParseOutcome } from "./parse-page";

/**
 * The crawl task kind and parser of each group of linked pages.
 */
const LINKED_PAGE_TASKS: Record<
  keyof UniversityLinks,
  Pick<FollowUpRequest, "kind" | "parserKey">
> = {
  admissions: {
    kind: CRAWL_TASK_KIND.universityAdmissionsPage,
    parserKey: PARSER_KEYS.universityAdmissionsPage,
  },
  programs: {
    kind: CRAWL_TASK_KIND.universityProgramsPage,
    parserKey: PARSER_KEYS.universityProgramsPage,
  },
  scholarships: {
    kind: CRAWL_TASK_KIND.universityScholarshipPage,
    parserKey: PARSER_KEYS.universityScholarshipPage,
  },
};

/**
 * Parses a university's official home page (the `university_home` parser):
 * queues up to two international-admissions pages, two programmes pages
 * and two scholarship pages found by multilingual link keywords, starts the Wikimedia photo
 * lookup (photoLookupFollowUps), and records the study levels the page
 * names plus its share picture as a fallback photo (readWebsitePhoto). A
 * home page with no matching link yields no admissions follow-ups, so the
 * university stays a draft (no international admissions URL).
 */
export function parseUniversityHome(input: ParseInput): ParseOutcome {
  const page = loadPage(input.body);
  const followUps = [
    ...pageFollowUps(page.$, input.task.url),
    ...photoLookupFollowUps(input.context),
  ];
  const levels = extractLevels(page.lowerText);
  const photo = readWebsitePhoto({
    $: page.$,
    context: input.context,
    pageUrl: input.task.url,
  });
  return { ...createEmptyOutcome(), followUps, university: { levels, photo } };
}

/**
 * The admissions, programmes and scholarship pages linked from the home
 * page, each queued with its kind and parser (LINKED_PAGE_TASKS).
 */
function pageFollowUps(
  $: ReturnType<typeof loadPage>["$"],
  pageUrl: string,
): FollowUpRequest[] {
  const links = findUniversityLinks($, pageUrl);
  return (Object.keys(LINKED_PAGE_TASKS) as (keyof UniversityLinks)[]).flatMap(
    (group) =>
      links[group].map((url) => ({ ...LINKED_PAGE_TASKS[group], url })),
  );
}
