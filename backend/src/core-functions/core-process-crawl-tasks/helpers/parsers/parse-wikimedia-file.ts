import { type CheerioAPI, load } from "cheerio";
import type { UniversityPhoto } from "../../../../../../shared/shared-interfaces";
import { UNIVERSITY_PHOTO_SOURCE } from "../../../../constants";
import { logInfo } from "../../../../utils/logger";
import { createEmptyOutcome } from "./create-empty-outcome";
import type { ParseInput, ParseOutcome } from "./parse-page";

/**
 * The thumbnail Commons declares for sharing (1280px wide).
 */
const SHARE_IMAGE_SELECTOR = 'meta[property="og:image"]';

/**
 * Width segment of that thumbnail, swapped for the lighter
 * PHOTO_WIDTH_SEGMENT (960px is one of Commons' standard thumbnail sizes),
 * which is enough for a card or a detail cover on mobile data.
 */
const SHARE_WIDTH_SEGMENT = "/1280px-";

/**
 * Width segment of the stored thumbnail.
 */
const PHOTO_WIDTH_SEGMENT = "/960px-";

/**
 * Machine-readable license name Commons license templates carry.
 */
const LICENSE_SELECTOR = ".licensetpl_short";

/**
 * Attribution text a license template requires, when it names one.
 */
const ATTRIBUTION_SELECTOR = ".licensetpl_attr";

/**
 * The value cell of the file description's "Author" row.
 */
const AUTHOR_CELL_SELECTOR = "#fileinfotpl_aut + td";

/**
 * Inside the author cell: a Creator template's name, else the first link.
 */
const AUTHOR_NAME_SELECTOR = ".fn, #creator, a";

/**
 * Longest credit kept, in characters; longer author cells are cut.
 */
const MAX_CREDIT_LENGTH = 80;

/**
 * Any run of whitespace, collapsed to one space.
 */
const WHITESPACE_RUN = /\s+/g;

/**
 * A leading "Photo:", "Photo by", "Photograph by", "Foto:" or "Photo de"
 * some authors write in their own attribution. Removed because the site
 * already shows "Photo:" before the credit ("Photo: Photo: …" otherwise).
 */
const PHOTO_PREFIX =
  /^(?:photo(?:graph)?(?:\s+(?:by|de|par))?|foto(?:\s+von)?)\b\s*[:：–-]?\s*/i;

/**
 * Parses a Wikimedia Commons file page (the `wikimedia_file` parser, the
 * last step of the photo lookup) into a `wikimedia` photo: a 960px
 * thumbnail, the author and the license, credited to the file page. A page
 * without a thumbnail or a machine-readable license yields no photo: an
 * unlicensed file is never shown.
 */
export function parseWikimediaFile(input: ParseInput): ParseOutcome {
  const $ = load(input.body);
  const photo = readPhoto($, input.task.url);
  logInfo(parseWikimediaFile.name, "commons photo read", {
    credit: photo?.credit ?? "none",
    license: photo?.license ?? "none",
    photoUrl: photo?.url ?? "none",
    url: input.task.url,
  });
  if (photo === null) return createEmptyOutcome();
  return { ...createEmptyOutcome(), university: { photo } };
}

/**
 * The photo described by the page, or null without thumbnail or license.
 */
function readPhoto($: CheerioAPI, pageUrl: string): UniversityPhoto | null {
  const thumbnail = $(SHARE_IMAGE_SELECTOR).first().attr("content") ?? "";
  const license = cleanText($(LICENSE_SELECTOR).first().text());
  if (!URL.canParse(thumbnail) || license === "") return null;
  const url = new URL(thumbnail);
  url.search = "";
  return {
    credit: readCredit($),
    license,
    pageUrl,
    source: UNIVERSITY_PHOTO_SOURCE.wikimedia,
    url: url.href.replace(SHARE_WIDTH_SEGMENT, PHOTO_WIDTH_SEGMENT),
  };
}

/**
 * Who to credit: the license's required attribution, else the author's
 * name from the description, else the author cell's text, without a
 * leading PHOTO_PREFIX; null when the page names no author.
 */
function readCredit($: CheerioAPI): string | null {
  const cell = $(AUTHOR_CELL_SELECTOR).first();
  const credit =
    cleanText($(ATTRIBUTION_SELECTOR).first().text()) ||
    cleanText(cell.find(AUTHOR_NAME_SELECTOR).first().text()) ||
    cleanText(cell.text());
  const name = credit.replace(PHOTO_PREFIX, "");
  return name === "" ? null : name.slice(0, MAX_CREDIT_LENGTH);
}

/**
 * Collapses whitespace runs to single spaces and trims the ends.
 */
function cleanText(text: string): string {
  return text.replace(WHITESPACE_RUN, " ").trim();
}
