import type {
  OperationResult,
  PublicationStatus,
} from "../../../../shared/shared-interfaces";
import {
  type CollectionName,
  HTTP_STATUS,
  PUBLICATION_STATUS,
} from "../../constants";
import { getDocument } from "../../utils/firestore-documents";
import { logInfo, logWarn } from "../../utils/logger";

/**
 * Client-facing reason for an unknown or unpublished listing. The same text
 * for both, so the API never reveals that a draft exists.
 */
const NOT_FOUND_ERROR = "Listing not found";

/**
 * Loads one listing (university, scholarship, guide) for a public endpoint.
 * Fails with 404 when the document does not exist or is not `published`.
 * Firestore errors propagate and become a 500.
 */
export async function loadPublishedListing<
  T extends { status: PublicationStatus },
>(collection: CollectionName, id: string): Promise<OperationResult<T>> {
  const listing = await getDocument<T>(collection, id);
  if (listing === null || listing.status !== PUBLICATION_STATUS.published) {
    logWarn(loadPublishedListing.name, "listing not public", {
      collection,
      id,
      status: listing?.status ?? "missing",
    });
    return { error: NOT_FOUND_ERROR, ok: false, status: HTTP_STATUS.notFound };
  }
  logInfo(loadPublishedListing.name, "listing loaded", { collection, id });
  return { data: listing, ok: true };
}
