import { load } from "cheerio";
import { CRAWL_TASK_KIND, PARSER_KEYS } from "../../../../constants";
import { logInfo } from "../../../../utils/logger";
import { createEmptyOutcome } from "./create-empty-outcome";
import type { ParseInput, ParseOutcome } from "./parse-page";

/**
 * Links to a Commons file page inside the item's "image" (P18) statement.
 * Commons file pages are allowed by its robots.txt.
 */
const IMAGE_FILE_LINK_SELECTOR =
  '#P18 a[href*="commons.wikimedia.org/wiki/File:"]';

/**
 * Scheme added to protocol-relative links (`//commons.wikimedia.org/...`).
 */
const HTTPS_PREFIX = "https:";

/**
 * Parses a Wikidata item page (the `wikidata_item` parser, step 2 of the
 * photo lookup) and queues the Commons file page of its "image" (P18)
 * statement. An item without an image ends the lookup (no follow-up).
 */
export function parseWikidataItem(input: ParseInput): ParseOutcome {
  const $ = load(input.body);
  const href = $(IMAGE_FILE_LINK_SELECTOR).first().attr("href") ?? "";
  const fileUrl = href.startsWith("//") ? `${HTTPS_PREFIX}${href}` : href;
  const usable = URL.canParse(fileUrl);
  logInfo(parseWikidataItem.name, "image file read", {
    fileUrl: usable ? fileUrl : "none",
    url: input.task.url,
  });
  if (!usable) return createEmptyOutcome();
  const followUp = {
    kind: CRAWL_TASK_KIND.universityPhotoPage,
    parserKey: PARSER_KEYS.wikimediaFile,
    url: new URL(fileUrl).href,
  };
  return { ...createEmptyOutcome(), followUps: [followUp] };
}
