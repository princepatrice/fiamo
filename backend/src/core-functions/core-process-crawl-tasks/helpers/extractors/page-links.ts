import type { CheerioAPI } from "cheerio";

/**
 * Most admissions, programmes and scholarship pages queued from one home
 * page each.
 */
const MAX_LINKS_PER_KIND = 2;

/**
 * Words in a link's text or URL marking it as aimed at international
 * students.
 */
const INTERNATIONAL_LINK =
  /international|internationaux|étranger|ausländ|留学生|国际/;

/**
 * Words in a link's text or URL marking it as about admission or applying.
 */
const ADMISSION_LINK =
  /admission|apply|application|candidat|bewerb|zulassung|étudier|study|studieren|prospective|future student|招生|申请/;

/**
 * Narrower admission words, for the fallback when a home page links no
 * international-admissions page: generic admissions pages, where the
 * admissions parser still requires international applicants to be named.
 */
const GENERAL_ADMISSION_LINK =
  /admission|apply|bewerb|zulassung|candidature|招生/;

/**
 * Words in a link's text or URL marking it as about scholarships or aid.
 */
const SCHOLARSHIP_LINK =
  /scholarship|bourse|financial aid|aide financière|stipendi|funding|financement|fellowship|奖学金/;

/**
 * Words in a link's text or URL marking it as the list of degree
 * programmes.
 */
const PROGRAMS_LINK =
  /programs|programmes|degrees|majors|areas of study|fields of study|study options|course finder|find a course|formations|offre de formation|nos diplômes|studiengänge|studienangebot|studienfächer|专业设置|学科专业|招生专业/;

/**
 * Words marking a programmes-looking link as something else: calendars,
 * course catalogues, schedules, news and continuing education.
 */
const NOT_PROGRAMS_LINK =
  /calendar|catalog|schedule|news|event|continuing|online-learning|class-search|timetable/;

/**
 * Words in a link's text marking it as the way to apply.
 */
const APPLY_LINK =
  /apply|application form|postuler|candidater|bewerben|zur bewerbung|申请/;

/**
 * Links never followed: documents the crawler cannot parse.
 */
const UNPARSABLE_LINK = /\.(?:pdf|docx?|xlsx?|zip|jpe?g|png)(?:$|\?)/;

/**
 * Protocols the crawler follows.
 */
const WEB_PROTOCOLS: readonly string[] = ["http:", "https:"];

/**
 * Prefix stripped from host names before comparing sites.
 */
const WWW_PREFIX = /^www\./;

/**
 * A link on a page: its absolute URL, its lower-cased text, and that text
 * plus the URL, which is what keywords are matched against.
 */
interface PageLink {
  haystack: string;
  text: string;
  url: string;
}

/**
 * Links found on a university home page: up to two international-admissions
 * pages, two programmes pages and two scholarship pages, same site only.
 */
export interface UniversityLinks {
  admissions: string[];
  programs: string[];
  scholarships: string[];
}

/**
 * Finds the admissions and scholarship pages linked from a university home
 * page. A link counts as admissions when it names both international
 * students and admission or applying; when the page has no such link, the
 * generic admissions links (GENERAL_ADMISSION_LINK) are taken instead. A
 * link counts as programmes when it names the degree list (PROGRAMS_LINK),
 * and as scholarships when it names scholarships or financial aid.
 * Only same-site HTTP(S) links, without fragments, never documents (PDF,
 * Word…).
 */
export function findUniversityLinks(
  $: CheerioAPI,
  pageUrl: string,
): UniversityLinks {
  const links = readSameSiteLinks($, pageUrl);
  const admissions = admissionLinks(links);
  const matching = (pattern: RegExp): string[] =>
    uniqueUrls(links.filter(({ haystack }) => pattern.test(haystack))).slice(
      0,
      MAX_LINKS_PER_KIND,
    );
  return {
    admissions: uniqueUrls(admissions).slice(0, MAX_LINKS_PER_KIND),
    programs: uniqueUrls(programLinks(links)).slice(0, MAX_LINKS_PER_KIND),
    scholarships: matching(SCHOLARSHIP_LINK),
  };
}

/**
 * Returns the absolute URL of the first link whose text says "apply" (in
 * any supported language), on any site, or null.
 */
export function findApplyLink($: CheerioAPI, pageUrl: string): string | null {
  const link = readLinks($, pageUrl).find(({ haystack }) =>
    APPLY_LINK.test(haystack),
  );
  return link?.url ?? null;
}

/**
 * The programmes links (PROGRAMS_LINK, minus NOT_PROGRAMS_LINK), those
 * whose visible text names programmes first, since a URL alone ("/academics-
 * programs/academic-calendar") misleads more often.
 */
function programLinks(links: readonly PageLink[]): PageLink[] {
  const candidates = links.filter(
    ({ haystack }) =>
      PROGRAMS_LINK.test(haystack) && !NOT_PROGRAMS_LINK.test(haystack),
  );
  const byText = candidates.filter(({ text }) => PROGRAMS_LINK.test(text));
  return [...byText, ...candidates.filter((link) => !byText.includes(link))];
}

/**
 * The international-admissions links, or the generic admissions links when
 * there are none (see findUniversityLinks).
 */
function admissionLinks(links: readonly PageLink[]): PageLink[] {
  const international = links.filter(
    ({ haystack }) =>
      INTERNATIONAL_LINK.test(haystack) && ADMISSION_LINK.test(haystack),
  );
  if (international.length > 0) return international;
  return links.filter(({ haystack }) => GENERAL_ADMISSION_LINK.test(haystack));
}

/**
 * Every followable link on the page that stays on the page's own site.
 */
function readSameSiteLinks($: CheerioAPI, pageUrl: string): PageLink[] {
  const site = siteOf(pageUrl);
  return readLinks($, pageUrl).filter((link) => {
    const host = siteOf(link.url);
    return host === site || host.endsWith(`.${site}`);
  });
}

/**
 * Every `<a href>` resolved to an absolute HTTP(S) URL without fragment,
 * excluding documents.
 */
function readLinks($: CheerioAPI, pageUrl: string): PageLink[] {
  return $("a[href]")
    .toArray()
    .flatMap((anchor) => {
      const href = $(anchor).attr("href") ?? "";
      if (!URL.canParse(href, pageUrl)) return [];
      const url = new URL(href, pageUrl);
      url.hash = "";
      if (!WEB_PROTOCOLS.includes(url.protocol)) return [];
      if (UNPARSABLE_LINK.test(url.pathname.toLowerCase())) return [];
      const text = $(anchor).text().toLowerCase();
      const haystack = `${text} ${url.href.toLowerCase()}`;
      return [{ haystack, text, url: url.href }];
    });
}

/**
 * The host of a URL without its `www.` prefix.
 */
function siteOf(url: string): string {
  return new URL(url).hostname.toLowerCase().replace(WWW_PREFIX, "");
}

/**
 * Distinct URLs, in order of first appearance.
 */
function uniqueUrls(links: readonly PageLink[]): string[] {
  return [...new Set(links.map(({ url }) => url))];
}
