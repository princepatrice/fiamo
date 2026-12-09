import type {
  Guide,
  OperationResult,
} from "../../../../shared/shared-interfaces";
import { COLLECTIONS } from "../../constants";
import { loadPublishedListing } from "../helpers/load-published-listing";
import { readListingId } from "../helpers/read-listing-id";
import { logInfo } from "../../utils/logger";

/**
 * Returns one published Guide by its `?id=` (DetailQuery). 400 for a missing
 * or malformed ID, 404 for an unknown or unpublished guide. Firestore errors
 * propagate and become a 500.
 */
export async function coreGetGuide(
  rawId: unknown,
): Promise<OperationResult<Guide>> {
  logInfo(coreGetGuide.name, "loading guide", { rawId: rawId ?? "undefined" });
  const id = readListingId(rawId);
  if (!id.ok) return id;
  const guide = await loadPublishedListing<Guide>(COLLECTIONS.guides, id.data);
  if (guide.ok) {
    logInfo(coreGetGuide.name, "guide loaded", { id: id.data });
  }
  return guide;
}
