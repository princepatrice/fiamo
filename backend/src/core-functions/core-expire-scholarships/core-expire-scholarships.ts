import type { Scholarship } from "../../../../shared/shared-interfaces";
import {
  COLLECTIONS,
  PUBLICATION_STATUS,
  PUBLISHED_FILTER,
} from "../../constants";
import { queryDocuments, setDocuments } from "../../utils/firestore-documents";
import { fieldFilter } from "../../utils/firestore-filter";
import { logArrayInChunks, logInfo } from "../../utils/logger";
import { markCatalogueDirty } from "../helpers/catalogue-state";
import { getLomeDate } from "../helpers/lome-date";

/**
 * Reason recorded on the catalogue dirty marker.
 */
const DIRTY_REASON = "scholarships expired";

/**
 * Sets `status: "expired"` on every published scholarship whose deadline is
 * before today in Lomé, then marks the catalogue dirty so they leave the
 * public catalogue. Scholarships without a deadline are never expired here.
 * Firestore errors propagate; the job is idempotent, so a failed run is
 * completed by the next one.
 */
export async function coreExpireScholarships(): Promise<void> {
  const today = getLomeDate();
  logInfo(coreExpireScholarships.name, "expiring past deadlines", { today });
  const overdue = await queryDocuments<Scholarship>(COLLECTIONS.scholarships, [
    PUBLISHED_FILTER,
    fieldFilter<Scholarship>("deadline", "<", today),
  ]);
  const ids = overdue.map((scholarship) => scholarship.id);
  logArrayInChunks(coreExpireScholarships.name, "scholarships to expire", ids);
  if (overdue.length === 0) return;
  await setDocuments(COLLECTIONS.scholarships, overdue.map(toExpired));
  await markCatalogueDirty(DIRTY_REASON);
  logInfo(coreExpireScholarships.name, "scholarships expired", {
    count: overdue.length,
  });
}

/**
 * The expired version of a scholarship, stamped with the current time.
 */
function toExpired(scholarship: Scholarship): Scholarship {
  return {
    ...scholarship,
    status: PUBLICATION_STATUS.expired,
    updatedAt: new Date().toISOString(),
  };
}
