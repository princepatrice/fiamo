import {
  CRAWL_TASK_KIND,
  PARSER_KEYS,
  UNIVERSITY_PHOTO_SOURCE,
} from "../../../../constants";
import type { FollowUpRequest, ParseContext } from "../parsers/parse-page";

/**
 * The ROR v2 API record of one organization, by its ROR ID's last segment.
 */
const ROR_ORGANIZATION_API = "https://api.ror.org/v2/organizations/";

/**
 * The first step of the Wikimedia photo lookup for the task's university:
 * its ROR record, which names its Wikidata item (then the Wikidata item
 * names its Commons photo). Empty when the university has no ROR ID or
 * already has a Wikimedia photo.
 */
export function photoLookupFollowUps(context: ParseContext): FollowUpRequest[] {
  const rorId = context.candidate?.rorId ?? null;
  const source = context.university?.photo?.source;
  if (rorId === null || source === UNIVERSITY_PHOTO_SOURCE.wikimedia) {
    return [];
  }
  const rorKey = rorId.split("/").filter(Boolean).pop() ?? "";
  if (rorKey === "") return [];
  return [
    {
      kind: CRAWL_TASK_KIND.universityPhotoPage,
      parserKey: PARSER_KEYS.rorOrganization,
      url: `${ROR_ORGANIZATION_API}${encodeURIComponent(rorKey)}`,
    },
  ];
}
