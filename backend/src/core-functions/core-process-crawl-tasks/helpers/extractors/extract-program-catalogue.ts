import type { CheerioAPI } from "cheerio";
import type { Element } from "domhandler";
import type {
  OfferedProgram,
  ProgramCatalogue,
  StudyLevel,
} from "../../../../../../shared/shared-interfaces";
import { readPageLanguage } from "./read-page-language";

/**
 * Elements that may name one programme by its degree: links, list items,
 * table cells, small headings and the options of a programme picker.
 */
const DEGREE_SELECTOR = "a, li, td, h3, h4, h5, option";

/**
 * Page chrome whose links are menus, never the programme list.
 */
const CHROME_SELECTOR = "header, nav, footer, [role=navigation], aside";

/**
 * URL path segments of programme pages ("/programs/biology",
 * "/formations/licence-droit", "/studiengaenge/informatik").
 */
const PROGRAM_PATH =
  /\/(?:programs?|programmes?|majors?|degrees?|courses?|study|studies|formations?|diplomes?|studiengaenge|studiengange|studium|zhuanye)\//;

/**
 * Shortest programme name kept, in characters.
 */
const MIN_NAME_LENGTH = 4;

/**
 * Longest programme name kept, in characters: longer text is a sentence.
 */
const MAX_NAME_LENGTH = 120;

/**
 * Most programmes kept from one page.
 */
const MAX_PROGRAMS = 80;

/**
 * Fewest programmes for a page to count as a programme list: a page naming
 * one or two in passing is not a catalogue.
 */
const MIN_PROGRAMS = 3;

/**
 * Degree words and abbreviations giving a programme's level, tried in
 * order (doctorates first, since "Doctor of Business Administration" also
 * contains a master's abbreviation). Abbreviations are case-sensitive so
 * "BA" or "MS" are not found inside ordinary words.
 */
const LEVEL_MARKERS: readonly { level: StudyLevel; pattern: RegExp }[] = [
  {
    level: "phd",
    pattern: /\b(?:ph\.? ?d|doctorat\w*|doctoral|doctorate|doktor\w*)\b|博士/i,
  },
  { level: "phd", pattern: /\b(?:DBA|EdD|DPhil)\b/ },
  {
    level: "master",
    pattern: /\bmaster\w*|\bmagist\w*|diplôme d['’]ingénieur|硕士|研究生/i,
  },
  {
    level: "master",
    pattern:
      /\b(?:MSc|M\.Sc\.?|MA|M\.A\.|MEng|M\.Eng\.?|MBA|MPhil|MS|M\.S\.|LLM|LL\.M\.?|MPH|MFA|MEd)\b/,
  },
  {
    level: "bachelor",
    pattern:
      /\bbachelor\w*|\blicence\b|\bbachelier\b|\bundergraduate\b|学士|本科/i,
  },
  {
    level: "bachelor",
    pattern:
      /\b(?:BSc|B\.Sc\.?|BA|B\.A\.|BEng|B\.Eng\.?|BBA|BS|B\.S\.|LLB|BFA|BEd|BArch)\b/,
  },
];

/**
 * Words that, with the degree word, make up a category heading rather than
 * a programme ("Master's programmes", "Undergraduate degrees").
 */
const GENERIC_WORDS =
  /\b(?:degrees?|programs?|programmes?|courses?|studies|study|options?|list|all|our|of|in|and|the|et|en|de|des|du|la|le|les|und|im|studiengänge|studiengang|studium|professionnelle?s?|graduate|majors?|minors?|online|areas?)\b|[^\p{L}\s]/giu;

/**
 * Text marking an element as navigation or advice rather than a programme.
 */
const NOISE =
  /apply|requirement|tuition|fee|scholarship|deadline|view all|explore|find a|search|more info|learn more|read more|admission|contact|faq|calendar|news|event|visit|login|log in|home|menu|back to|skip to|i['’]m a|faculty|staff|alumni|donate|giving|library|athletics|careers?\b|\?/i;

/**
 * Any run of whitespace, collapsed to one space.
 */
const WHITESPACE_RUN = /\s+/g;

/**
 * Reads the degree programmes a programmes page lists, from two signals:
 * elements naming a degree (LEVEL_MARKERS), and links in the page body
 * (outside menus) to programme pages, that is under the page's own path
 * or a programme path segment (PROGRAM_PATH), which catches lists of
 * subjects such as "Accounting". A programme's level comes from its name,
 * else from the page's URL and title (an undergraduate list → bachelor),
 * else null. Category headings and navigation (NOISE) are skipped.
 * Deduplicated by name, capped at MAX_PROGRAMS, in page order; null when
 * fewer than MIN_PROGRAMS are found.
 */
export function extractProgramCatalogue(
  $: CheerioAPI,
  pageUrl: string,
): ProgramCatalogue | null {
  const pageLevel = levelOf(`${pageUrl} ${$("title").text()}`);
  const byName = new Map<string, OfferedProgram>();
  for (const program of [
    ...degreePrograms($, pageUrl, pageLevel),
    ...linkedPrograms($, pageUrl, pageLevel),
  ]) {
    const key = program.name.toLowerCase();
    if (!byName.has(key)) byName.set(key, program);
  }
  const programs = [...byName.values()].slice(0, MAX_PROGRAMS);
  if (programs.length < MIN_PROGRAMS) return null;
  return { language: readPageLanguage($), programs, sourceUrl: pageUrl };
}

/**
 * Programmes named by a degree word anywhere in the page body.
 */
function degreePrograms(
  $: CheerioAPI,
  pageUrl: string,
  pageLevel: StudyLevel | null,
): OfferedProgram[] {
  return bodyElements($, DEGREE_SELECTOR).flatMap((element) => {
    const name = textOf($, element);
    if (levelOf(name) === null) return [];
    const program = toProgram(name, pageLevel, linkOf($, element, pageUrl));
    return program === null ? [] : [program];
  });
}

/**
 * Programmes named by body links to programme pages (see
 * extractProgramCatalogue).
 */
function linkedPrograms(
  $: CheerioAPI,
  pageUrl: string,
  pageLevel: StudyLevel | null,
): OfferedProgram[] {
  const basePath = new URL(pageUrl).pathname.replace(/\/$/, "");
  return bodyElements($, "a[href]").flatMap((element) => {
    const url = linkOf($, element, pageUrl);
    if (url === null || !isProgramLink(url, basePath, pageUrl)) return [];
    const program = toProgram(textOf($, element), pageLevel, url);
    return program === null ? [] : [program];
  });
}

/**
 * True for a same-site link below the page's own path, or with a
 * programme path segment, but not to the page itself (skip links).
 */
function isProgramLink(
  url: string,
  basePath: string,
  pageUrl: string,
): boolean {
  const target = new URL(url);
  if (target.hostname !== new URL(pageUrl).hostname) return false;
  const path = target.pathname.toLowerCase();
  const base = basePath.toLowerCase();
  const isPageItself = path.replace(/\/$/, "") === base;
  const below = base.length > 1 && path.startsWith(`${base}/`);
  return !isPageItself && (below || PROGRAM_PATH.test(path));
}

/**
 * The programme a name describes, or null when it is too short or long,
 * navigation, or a category heading.
 */
function toProgram(
  name: string,
  pageLevel: StudyLevel | null,
  url: string | null,
): OfferedProgram | null {
  if (name.length < MIN_NAME_LENGTH || name.length > MAX_NAME_LENGTH) {
    return null;
  }
  if (NOISE.test(name) || isCategory(name) || isShouted(name)) return null;
  return { level: levelOf(name) ?? pageLevel, name, url };
}

/**
 * True for a name written in capitals without a degree word, which on
 * programme pages is a faculty or group heading ("HUMANITIES"). Scripts
 * without letter case (Chinese) are never shouted.
 */
function isShouted(name: string): boolean {
  const capitals = /\p{Lu}/u.test(name) && !/\p{Ll}/u.test(name);
  return capitals && levelOf(name) === null;
}

/**
 * The leaf elements matching `selector` outside the page chrome: an
 * element holding a nested list is a menu or group, not one programme.
 */
function bodyElements($: CheerioAPI, selector: string): Element[] {
  return $(selector)
    .toArray()
    .filter(
      (node): node is Element =>
        "tagName" in node &&
        $(node).closest(CHROME_SELECTOR).length === 0 &&
        $(node).find("li, ul, ol").length === 0,
    );
}

/**
 * An element's text with whitespace collapsed.
 */
function textOf($: CheerioAPI, element: Element): string {
  return $(element).text().replace(WHITESPACE_RUN, " ").trim();
}

/**
 * The level of the first degree marker the text contains, or null.
 */
function levelOf(text: string): StudyLevel | null {
  return LEVEL_MARKERS.find(({ pattern }) => pattern.test(text))?.level ?? null;
}

/**
 * True when nothing but degree and generic words remain once they are
 * removed, so the text is a category heading.
 */
function isCategory(name: string): boolean {
  const rest = LEVEL_MARKERS.reduce(
    (text, { pattern }) => text.replace(new RegExp(pattern, "giu"), " "),
    name,
  ).replace(GENERIC_WORDS, " ");
  return !/\p{L}{3,}/u.test(rest);
}

/**
 * The absolute HTTP(S) URL of the element's link (itself, or its only
 * link inside), without fragment, or null.
 */
function linkOf(
  $: CheerioAPI,
  element: Element,
  pageUrl: string,
): string | null {
  const node = $(element);
  const anchors = node.is("a") ? node : node.find("a");
  const href = anchors.length === 1 ? (anchors.attr("href") ?? "") : "";
  if (href === "" || !URL.canParse(href, pageUrl)) return null;
  const url = new URL(href, pageUrl);
  url.hash = "";
  return url.protocol.startsWith("http") ? url.href : null;
}
