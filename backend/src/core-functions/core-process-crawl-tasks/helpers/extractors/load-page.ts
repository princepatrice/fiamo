import { type CheerioAPI, load } from "cheerio";

/**
 * Elements whose text is never page content.
 */
const NON_CONTENT_SELECTOR = "script, style, noscript, svg, template, iframe";

/**
 * Block-level elements after which a space is inserted, so text from
 * adjacent blocks ("Deadline</h3><p>15 January") does not run together.
 */
const BLOCK_SELECTOR =
  "address, article, br, dd, div, dt, h1, h2, h3, h4, h5, h6, header, li, " +
  "p, section, td, th, tr";

/**
 * Any run of whitespace, collapsed to one space.
 */
const WHITESPACE_RUN = /\s+/g;

/**
 * An HTML page ready for the extractors: the cheerio handle (for links and
 * sections), the visible text with collapsed whitespace, the same text
 * lower-cased for keyword matching, and the page title (first `<h1>`, else
 * `<title>`, else "").
 */
export interface LoadedPage {
  $: CheerioAPI;
  lowerText: string;
  text: string;
  title: string;
}

/**
 * Parses HTML with cheerio and extracts its visible text. Scripts, styles
 * and similar non-content elements are removed first. cheerio is lenient:
 * malformed HTML never throws, it just yields less text.
 */
export function loadPage(html: string): LoadedPage {
  const $ = load(html);
  $(NON_CONTENT_SELECTOR).remove();
  $(BLOCK_SELECTOR).append(" ");
  const text = collapseWhitespace($("body").text());
  const heading = collapseWhitespace($("h1").first().text());
  const title = heading || collapseWhitespace($("title").first().text());
  return { $, lowerText: text.toLowerCase(), text, title };
}

/**
 * Collapses whitespace runs to single spaces and trims the ends.
 */
function collapseWhitespace(text: string): string {
  return text.replace(WHITESPACE_RUN, " ").trim();
}
