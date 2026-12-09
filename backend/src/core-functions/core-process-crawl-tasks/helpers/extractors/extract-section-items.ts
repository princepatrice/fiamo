import type { Cheerio, CheerioAPI } from "cheerio";
import type { AnyNode, Element } from "domhandler";

/**
 * Elements that can title a section: real headings, accordion toggles,
 * definition terms, and bold text standing alone as a pseudo-heading.
 */
const HEADING_SELECTOR =
  "h1, h2, h3, h4, h5, h6, summary, dt, button, [role=heading], strong, b";

/**
 * Longest text a heading can have; longer bold runs are sentences.
 */
const MAX_HEADING_LENGTH = 90;

/**
 * Most sibling blocks read after a heading before giving up.
 */
const MAX_SECTION_BLOCKS = 15;

/**
 * Shortest item kept, in characters: shorter ones are labels ("Yes").
 */
const MIN_ITEM_LENGTH = 8;

/**
 * Longest item kept, in characters: longer ones are whole articles.
 */
const MAX_ITEM_LENGTH = 400;

/**
 * Most items kept from one section.
 */
const MAX_ITEMS = 10;

/**
 * Any run of whitespace, collapsed to one space.
 */
const WHITESPACE_RUN = /\s+/g;

/**
 * Reads the items of the first section whose heading matches `heading`
 * (tested on the lower-cased heading text): the section's list items, or
 * its paragraphs when it has no list. A section runs from its heading to
 * the next heading of the same or a higher level (see sectionBlocks).
 * Items are copied word for word with whitespace collapsed, deduplicated,
 * kept between MIN_ITEM_LENGTH and MAX_ITEM_LENGTH characters, and capped
 * at MAX_ITEMS. Returns [] when no matching section has items.
 */
export function extractSectionItems($: CheerioAPI, heading: RegExp): string[] {
  for (const element of $(HEADING_SELECTOR).toArray()) {
    const title = cleanText($(element).text()).toLowerCase();
    if (title.length > MAX_HEADING_LENGTH || !heading.test(title)) continue;
    const items = itemsOf($, sectionBlocks($, element));
    if (items.length > 0) return items;
  }
  return [];
}

/**
 * The blocks belonging to a heading's section. A definition term owns its
 * definitions; an accordion toggle owns the rest of its `<details>` or its
 * next block; other headings own their following siblings (or their
 * parent's, when the heading is wrapped alone) up to the next heading of
 * the same or a higher level.
 */
function sectionBlocks($: CheerioAPI, element: Element): Cheerio<AnyNode> {
  const node = $(element);
  if (element.tagName === "dt") return node.nextUntil("dt");
  if (element.tagName === "summary") return node.siblings();
  if (element.tagName === "button") return node.next();
  const anchor = node.next().length > 0 ? node : node.parent();
  return blocksUntilHeading($, anchor, stopSelector(element));
}

/**
 * Following siblings of `anchor` until one that is or contains a heading
 * matching `stop`, at most MAX_SECTION_BLOCKS.
 */
function blocksUntilHeading(
  $: CheerioAPI,
  anchor: Cheerio<AnyNode>,
  stop: string,
): Cheerio<AnyNode> {
  const blocks: AnyNode[] = [];
  for (const sibling of anchor.nextAll().toArray()) {
    const block = $(sibling);
    if (block.is(stop) || block.find(stop).length > 0) break;
    blocks.push(sibling);
    if (blocks.length >= MAX_SECTION_BLOCKS) break;
  }
  return $(blocks);
}

/**
 * The headings that end a section: for an `<hN>`, any heading of level N
 * or higher; for a pseudo-heading, any real heading or bold run.
 */
function stopSelector(element: Element): string {
  const level = /^h([1-6])$/.exec(element.tagName)?.[1];
  if (level === undefined) return HEADING_SELECTOR;
  return Array.from({ length: Number(level) }, (_, i) => `h${i + 1}`).join(
    ", ",
  );
}

/**
 * The list items of the blocks, else their paragraphs, else the blocks'
 * own text, cleaned and capped (see extractSectionItems).
 */
function itemsOf($: CheerioAPI, blocks: Cheerio<AnyNode>): string[] {
  const listItems = blocks.find("li").addBack("li");
  const paragraphs = blocks.find("p").addBack("p");
  const chosen = [listItems, paragraphs, blocks].find((set) => set.length > 0);
  const texts = (chosen?.toArray() ?? []).map((node) =>
    cleanText($(node).text()),
  );
  const kept = texts.filter(
    (text) => text.length >= MIN_ITEM_LENGTH && text.length <= MAX_ITEM_LENGTH,
  );
  return [...new Set(kept)].slice(0, MAX_ITEMS);
}

/**
 * Collapses whitespace runs to single spaces and trims the ends.
 */
function cleanText(text: string): string {
  return text.replace(WHITESPACE_RUN, " ").trim();
}
