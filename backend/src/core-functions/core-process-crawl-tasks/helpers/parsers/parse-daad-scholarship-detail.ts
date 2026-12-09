import type { CheerioAPI } from "cheerio";
import { getLomeDate } from "../../../helpers/lome-date";
import { extractCoverage } from "../extractors/extract-coverage";
import { extractDeadline } from "../extractors/extract-deadline";
import { extractLanguageRequirements } from "../extractors/extract-language-requirements";
import { extractMonthlyStipend } from "../extractors/extract-monthly-stipend";
import { loadPage } from "../extractors/load-page";
import {
  extractAgeLimit,
  extractWorkExperienceYears,
} from "../extractors/scholarship-terms";
import { createEmptyOutcome } from "./create-empty-outcome";
import type { ParseInput, ParseOutcome, ScholarshipFacts } from "./parse-page";

/**
 * Query parameter of a DAAD detail URL holding the programme ID.
 */
const DETAIL_PARAM = "detail";

/**
 * Prefix of every DAAD scholarship's Fiamo ID (same as the list parser).
 */
const DAAD_ID_PREFIX = "daad-";

/**
 * Section headings of a DAAD detail page that the facts are read from,
 * lower-cased as they appear in the English page. Each fact lists every
 * heading it appears under: programmes of other funders use the first
 * form, DAAD's own programmes the second ("application documents", "what
 * requirements must be met?").
 */
const SECTIONS = {
  academic: ["academic requirements"],
  deadline: ["application deadline"],
  papers: ["application papers", "application documents"],
  requirements: ["application requirements", "what requirements must be met?"],
  target: ["target group"],
  value: ["scholarship value"],
} as const;

/**
 * Suffix the page adds to the title of DAAD's own programmes
 * (`<title> • DAAD`), dropped so the name matches the list parser's.
 */
const TITLE_SUFFIX = /\s+•\s+[^•]+$/;

/**
 * Container of the detail tabs; section headings are its `h3` elements.
 */
const DETAIL_CONTAINER = ".stipdb-detail";

/**
 * Text of the contact box link to the funder's official programme page.
 */
const WEBLINK_TEXT = "weblink";

/**
 * Programme title.
 */
const TITLE_SELECTOR = "h2.title";

/**
 * Funding type of an explicitly fully funded programme.
 */
const FULL_FUNDING = "full";

/**
 * Protocol prefix of an external link.
 */
const HTTP_PREFIX = "http";

/**
 * Links to documents (announcements, forms), never taken as the place to
 * apply.
 */
const DOCUMENT_LINK = /\.(?:pdf|docx?)(?:$|\?)/i;

/**
 * One section of the detail page: its text (lower-cased) and its links.
 */
interface Section {
  links: string[];
  text: string;
}

/**
 * Parses a DAAD scholarship database detail page (the
 * `daad_scholarship_detail` parser) into facts for `daad-<id>`: deadline
 * (from the "Application Deadline" section), monthly stipend and coverage
 * ("Scholarship Value"), language, age and work-experience requirements,
 * and the application URL (first link in "Application Papers", else in
 * "Application Deadline", else the funder's "Weblink"). Only facts the page
 * states are returned; descriptions are not copied (DAAD content is
 * copyrighted).
 *
 * @throws Error when the URL carries no programme ID.
 */
export function parseDaadScholarshipDetail(input: ParseInput): ParseOutcome {
  const page = loadPage(input.body);
  const sections = readSections(page.$);
  const facts: ScholarshipFacts = {
    ...valueFacts(sections),
    ...requirementFacts(sections),
    ...deadlineFacts(sections),
    ...applicationUrlFact(page.$, sections),
    ...nameFact(page.$),
    id: daadScholarshipId(input.task.url),
    sourceUrl: input.task.url,
  };
  return { ...createEmptyOutcome(), scholarships: [facts] };
}

/**
 * The Fiamo ID from the detail URL's `detail` parameter.
 *
 * @throws Error naming the URL when the parameter is missing.
 */
function daadScholarshipId(url: string): string {
  const detail = new URL(url).searchParams.get(DETAIL_PARAM);
  if (!detail) {
    throw new Error(
      `[daadScholarshipId] no ${DETAIL_PARAM} parameter in ${url}`,
    );
  }
  return `${DAAD_ID_PREFIX}${detail}`;
}

/**
 * Every `h3` section of the detail tabs, keyed by lower-cased heading. A
 * section's content is everything up to the next heading; its links are
 * the absolute external ones that are not documents (PDF, Word).
 */
function readSections($: CheerioAPI): Map<string, Section> {
  const sections = new Map<string, Section>();
  $(`${DETAIL_CONTAINER} h3`).each((_, heading) => {
    const content = $(heading).nextUntil("h3");
    const links = content
      .find("a[href]")
      .toArray()
      .map((anchor) => $(anchor).attr("href") ?? "")
      .filter((href) => href.startsWith(HTTP_PREFIX))
      .filter((href) => !DOCUMENT_LINK.test(href));
    const key = $(heading).text().trim().toLowerCase();
    sections.set(key, { links, text: content.text().toLowerCase() });
  });
  return sections;
}

/**
 * Text of every section filed under one of `headings`, joined; "" when the
 * page has none of them.
 */
function textOf(
  sections: ReadonlyMap<string, Section>,
  headings: readonly string[],
): string {
  return headings.map((heading) => sections.get(heading)?.text ?? "").join(" ");
}

/**
 * Links of every section filed under one of `headings`, in heading order.
 */
function linksOf(
  sections: ReadonlyMap<string, Section>,
  headings: readonly string[],
): string[] {
  return headings.flatMap((heading) => sections.get(heading)?.links ?? []);
}

/**
 * Stipend, coverage and full funding from "Scholarship Value".
 */
function valueFacts(
  sections: ReadonlyMap<string, Section>,
): Partial<ScholarshipFacts> {
  const value = textOf(sections, SECTIONS.value);
  const coverage = extractCoverage(value, false);
  const monthlyStipend = extractMonthlyStipend(value, null);
  return {
    ...(coverage.coverageItems.length > 0
      ? { coverageItems: coverage.coverageItems }
      : {}),
    ...(coverage.fullyFunded ? { fundingType: FULL_FUNDING } : {}),
    ...(monthlyStipend === null ? {} : { monthlyStipend }),
  };
}

/**
 * Language, age and work-experience requirements from the requirement and
 * target-group sections.
 */
function requirementFacts(
  sections: ReadonlyMap<string, Section>,
): Partial<ScholarshipFacts> {
  const text = [SECTIONS.requirements, SECTIONS.academic, SECTIONS.target]
    .map((headings) => textOf(sections, headings))
    .join(" ");
  const languageRequirements = extractLanguageRequirements(text);
  const age = extractAgeLimit(text);
  const workExperienceYears = extractWorkExperienceYears(text);
  return {
    ...(age === null
      ? {}
      : { ageLimits: { bachelor: age, master: age, phd: age } }),
    ...(languageRequirements.length > 0 ? { languageRequirements } : {}),
    ...(workExperienceYears === null ? {} : { workExperienceYears }),
  };
}

/**
 * The deadline from the "Application Deadline" section, read in full.
 */
function deadlineFacts(
  sections: ReadonlyMap<string, Section>,
): Partial<ScholarshipFacts> {
  const deadline = extractDeadline(textOf(sections, SECTIONS.deadline), {
    requireCue: false,
    today: getLomeDate(),
  });
  return deadline === null ? {} : { deadline };
}

/**
 * The official application URL, by order of preference described on
 * parseDaadScholarshipDetail, or nothing when the page has none.
 */
function applicationUrlFact(
  $: CheerioAPI,
  sections: ReadonlyMap<string, Section>,
): Partial<ScholarshipFacts> {
  const weblink = $("a[href]")
    .toArray()
    .find((anchor) => $(anchor).text().trim().toLowerCase() === WEBLINK_TEXT);
  const applicationUrl =
    linksOf(sections, SECTIONS.papers)[0] ??
    linksOf(sections, SECTIONS.deadline)[0] ??
    (weblink === undefined ? undefined : $(weblink).attr("href"));
  return applicationUrl?.startsWith(HTTP_PREFIX) ? { applicationUrl } : {};
}

/**
 * The programme title, in the page's language (English), without the
 * ` • DAAD` suffix.
 */
function nameFact($: CheerioAPI): Partial<ScholarshipFacts> {
  const title = $(TITLE_SELECTOR)
    .first()
    .text()
    .trim()
    .replace(TITLE_SUFFIX, "");
  return title === "" ? {} : { name: { en: title, fr: title } };
}
