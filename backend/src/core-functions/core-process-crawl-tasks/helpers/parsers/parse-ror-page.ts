import { createEmptyOutcome } from "./create-empty-outcome";
import { parseJsonBody } from "./parse-json-body";
import type { CandidateFacts, ParseInput, ParseOutcome } from "./parse-page";

/**
 * Results per page of the ROR v2 API.
 */
const ROR_PAGE_SIZE = 20;

/**
 * Most results the ROR API serves for one query (it stops paging after).
 */
const ROR_MAX_RESULTS = 10_000;

/**
 * Query parameter holding the 1-based page number.
 */
const PAGE_PARAM = "page";

/**
 * `links[].type` of an organization's official website.
 */
const WEBSITE_LINK_TYPE = "website";

/**
 * `names[].types` entry of an organization's display name.
 */
const DISPLAY_NAME_TYPE = "ror_display";

/**
 * Names that look like a degree-granting institution. ROR's "education"
 * type also holds presses, libraries and research schools.
 */
const UNIVERSITY_LIKE_NAME =
  /universit|college|collège|école|ecole|institut|hochschule|polytechn|academy|académie|akademie|conservato|school|大学|学院/i;

/**
 * Names that are never a place to study even when they match above.
 */
const NON_UNIVERSITY_NAME =
  /press|librar|bibliothè|hospital|museum|archive|foundation|stiftung/i;

/**
 * One name of an organization, as served by the ROR v2 API.
 */
interface RorName {
  types: string[];
  value: string;
}

/**
 * One location; `geonames_details` mirrors ROR's JSON (snake_case).
 */
interface RorLocation {
  geonames_details: { country_code: string; name: string };
}

/**
 * One organization record, reduced to the fields read here. Mirrors the
 * ROR v2 JSON (CC0 open data, https://ror.org).
 */
interface RorOrganization {
  id: string;
  links: { type: string; value: string }[];
  locations: RorLocation[];
  names: RorName[];
}

/**
 * One page of a ROR v2 search. `number_of_results` mirrors ROR's JSON.
 */
interface RorPage {
  items: RorOrganization[];
  number_of_results: number;
}

/**
 * Parses one page of a ROR v2 organization search (the `ror_v2` parser)
 * into university candidates, and computes the next page's URL. Records
 * without a website, a location or a university-like name are skipped:
 * a candidate is useless without an official site to read.
 *
 * @throws Error when the payload is not JSON.
 */
export function parseRorPage(input: ParseInput): ParseOutcome {
  const page = parseJsonBody<RorPage>(input.body, input.task.url);
  const items = Array.isArray(page.items) ? page.items : [];
  return {
    ...createEmptyOutcome(),
    advancesCursor: true,
    candidates: items.flatMap(toCandidateFacts),
    nextPageUrl: nextPageUrl(input.task.url, page.number_of_results),
  };
}

/**
 * The candidate for one organization, or an empty array when it is not a
 * usable university record.
 */
function toCandidateFacts(organization: RorOrganization): CandidateFacts[] {
  const { location, name, websiteUrl } = readOrganization(organization);
  if (!name || !websiteUrl || !location || !URL.canParse(websiteUrl)) return [];
  if (!UNIVERSITY_LIKE_NAME.test(name) || NON_UNIVERSITY_NAME.test(name)) {
    return [];
  }
  return [
    {
      city: location.name || null,
      countryCode: location.country_code,
      name,
      rorId: organization.id,
      websiteUrl,
    },
  ];
}

/**
 * The display name, website and first location of a record, each
 * undefined when the record lacks it.
 */
function readOrganization(organization: RorOrganization): {
  location: RorLocation["geonames_details"] | undefined;
  name: string | undefined;
  websiteUrl: string | undefined;
} {
  return {
    location: organization.locations?.[0]?.geonames_details,
    name: organization.names?.find((entry) =>
      entry.types.includes(DISPLAY_NAME_TYPE),
    )?.value,
    websiteUrl: organization.links?.find(
      (link) => link.type === WEBSITE_LINK_TYPE,
    )?.value,
  };
}

/**
 * The URL of the next page, or null when this page was the last one.
 */
function nextPageUrl(currentUrl: string, totalResults: number): string | null {
  const url = new URL(currentUrl);
  const page = Number(url.searchParams.get(PAGE_PARAM) ?? 1);
  const reachable = Math.min(Number(totalResults) || 0, ROR_MAX_RESULTS);
  if (page * ROR_PAGE_SIZE >= reachable) return null;
  url.searchParams.set(PAGE_PARAM, String(page + 1));
  return url.toString();
}
