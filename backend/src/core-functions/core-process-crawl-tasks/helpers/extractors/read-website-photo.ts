import type { CheerioAPI } from "cheerio";
import type { UniversityPhoto } from "../../../../../../shared/shared-interfaces";
import { UNIVERSITY_PHOTO_SOURCE } from "../../../../constants";
import type { ParseContext } from "../parsers/parse-page";

/**
 * Share-picture tags a home page may declare, most specific first.
 */
const SHARE_IMAGE_SELECTOR =
  'meta[property="og:image"], meta[name="og:image"], ' +
  'meta[name="twitter:image"], meta[property="twitter:image"]';

/**
 * Protocols a photo URL may use.
 */
const WEB_PROTOCOLS: readonly string[] = ["http:", "https:"];

/**
 * Input of readWebsitePhoto: the loaded home page, its URL and the task's
 * context.
 */
interface ReadWebsitePhotoInput {
  $: CheerioAPI;
  context: ParseContext;
  pageUrl: string;
}

/**
 * The home page's share picture (`og:image`, else `twitter:image`) as a
 * `website` photo credited to the page, or undefined when the page declares
 * none or the university already has a Wikimedia photo (which always
 * wins). The picture URL is resolved against the page URL.
 */
export function readWebsitePhoto(
  input: ReadWebsitePhotoInput,
): UniversityPhoto | undefined {
  const { $, context, pageUrl } = input;
  const source = context.university?.photo?.source;
  if (source === UNIVERSITY_PHOTO_SOURCE.wikimedia) return undefined;
  const raw = $(SHARE_IMAGE_SELECTOR).first().attr("content")?.trim() ?? "";
  if (raw === "" || !URL.canParse(raw, pageUrl)) return undefined;
  const url = new URL(raw, pageUrl);
  if (!WEB_PROTOCOLS.includes(url.protocol)) return undefined;
  return {
    credit: null,
    license: null,
    pageUrl,
    source: UNIVERSITY_PHOTO_SOURCE.website,
    url: url.href,
  };
}
