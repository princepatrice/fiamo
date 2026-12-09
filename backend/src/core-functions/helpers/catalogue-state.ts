import { COLLECTIONS, SYSTEM_DOCUMENT_IDS } from "../../constants";
import { getDocument, setDocument } from "../../utils/firestore-documents";
import { logInfo } from "../../utils/logger";

/**
 * `system/catalogueDirty`: the last time published content changed, and why.
 */
interface CatalogueDirtyMarker {
  dirtiedAt: string;
  id: string;
  reason: string;
}

/**
 * `system/catalogueBuild`: the last catalogue snapshot build. `builtAt` is
 * the instant the build STARTED reading Firestore, so a change made during
 * the build is newer than it and triggers the next build.
 */
interface CatalogueBuildRecord {
  builtAt: string;
  id: string;
  objectPath: string;
  scholarshipCount: number;
  universityCount: number;
}

/**
 * Records that published content changed, so the next scheduled catalogue
 * rebuild regenerates the snapshot. Called by every write that touches
 * published listings or reference data (crawl worker, expiry, seed scripts).
 * Firestore errors propagate.
 */
export async function markCatalogueDirty(reason: string): Promise<void> {
  const marker: CatalogueDirtyMarker = {
    dirtiedAt: new Date().toISOString(),
    id: SYSTEM_DOCUMENT_IDS.catalogueDirty,
    reason,
  };
  logInfo(markCatalogueDirty.name, "marking catalogue dirty", { marker });
  await setDocument(COLLECTIONS.system, marker);
}

/**
 * True when the catalogue must be rebuilt: it was never built, or content
 * changed at or after the last build started. Firestore errors propagate.
 */
export async function isCatalogueDirty(): Promise<boolean> {
  const [marker, build] = await Promise.all([
    getDocument<CatalogueDirtyMarker>(
      COLLECTIONS.system,
      SYSTEM_DOCUMENT_IDS.catalogueDirty,
    ),
    getDocument<CatalogueBuildRecord>(
      COLLECTIONS.system,
      SYSTEM_DOCUMENT_IDS.catalogueBuild,
    ),
  ]);
  const dirty =
    build === null || (marker !== null && marker.dirtiedAt >= build.builtAt);
  logInfo(isCatalogueDirty.name, "catalogue state read", {
    build,
    dirty,
    marker,
  });
  return dirty;
}

/**
 * Stores the record of a finished catalogue build. Firestore errors
 * propagate.
 */
export async function recordCatalogueBuild(
  record: Omit<CatalogueBuildRecord, "id">,
): Promise<void> {
  const build: CatalogueBuildRecord = {
    ...record,
    id: SYSTEM_DOCUMENT_IDS.catalogueBuild,
  };
  logInfo(recordCatalogueBuild.name, "recording catalogue build", { build });
  await setDocument(COLLECTIONS.system, build);
}
