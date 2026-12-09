import { CRAWL_TASK_KIND, PARSER_KEYS } from "../../../../constants";
import { logInfo } from "../../../../utils/logger";
import { createEmptyOutcome } from "./create-empty-outcome";
import { parseJsonBody } from "./parse-json-body";
import type { ParseInput, ParseOutcome } from "./parse-page";

/**
 * Item pages on Wikidata, by Q-identifier. Allowed by wikidata.org's
 * robots.txt (only /w/, /api/ and Special: pages are disallowed).
 */
const WIKIDATA_ITEM_PAGE = "https://www.wikidata.org/wiki/";

/**
 * `external_ids[].type` of a Wikidata identifier in a ROR record.
 */
const WIKIDATA_ID_TYPE = "wikidata";

/**
 * A Wikidata item identifier (Q followed by digits).
 */
const WIKIDATA_ITEM_ID = /^Q\d+$/;

/**
 * One external identifier of a ROR v2 record; mirrors ROR's JSON (CC0).
 */
interface RorExternalId {
  all: string[];
  preferred: string | null;
  type: string;
}

/**
 * A ROR v2 organization record, reduced to its external identifiers.
 */
interface RorOrganizationRecord {
  external_ids?: RorExternalId[];
}

/**
 * Parses one ROR v2 organization record (the `ror_organization` parser,
 * step 1 of the photo lookup) and queues its Wikidata item page. A record
 * without a Wikidata identifier ends the lookup (no follow-up).
 *
 * @throws Error when the payload is not JSON.
 */
export function parseRorOrganization(input: ParseInput): ParseOutcome {
  const record = parseJsonBody<RorOrganizationRecord>(
    input.body,
    input.task.url,
  );
  const itemId = wikidataItemId(record);
  logInfo(parseRorOrganization.name, "wikidata item read", {
    itemId: itemId ?? "none",
    url: input.task.url,
  });
  if (itemId === null) return createEmptyOutcome();
  const followUp = {
    kind: CRAWL_TASK_KIND.universityPhotoPage,
    parserKey: PARSER_KEYS.wikidataItem,
    url: `${WIKIDATA_ITEM_PAGE}${itemId}`,
  };
  return { ...createEmptyOutcome(), followUps: [followUp] };
}

/**
 * The record's Wikidata item ID (preferred, else first), or null.
 */
function wikidataItemId(record: RorOrganizationRecord): string | null {
  const entry = (record.external_ids ?? []).find(
    (externalId) => externalId.type === WIKIDATA_ID_TYPE,
  );
  const itemId = entry?.preferred ?? entry?.all?.[0] ?? "";
  return WIKIDATA_ITEM_ID.test(itemId) ? itemId : null;
}
