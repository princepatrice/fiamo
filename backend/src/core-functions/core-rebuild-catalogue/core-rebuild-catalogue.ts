import { logInfo } from "../../utils/logger";
import { isCatalogueDirty } from "../helpers/catalogue-state";
import { rebuildCatalogueSnapshot } from "../helpers/rebuild-catalogue-snapshot";

/**
 * Rebuilds the catalogue snapshot in Cloud Storage only when published
 * content changed since the last build (or it was never built); otherwise
 * does nothing, so a run with no changes costs two document reads.
 * Firestore and Storage errors propagate, failing the run; the dirty flag
 * stays set and the next run retries.
 */
export async function coreRebuildCatalogue(): Promise<void> {
  const dirty = await isCatalogueDirty();
  if (!dirty) {
    logInfo(coreRebuildCatalogue.name, "catalogue up to date, nothing to do");
    return;
  }
  const snapshot = await rebuildCatalogueSnapshot();
  logInfo(coreRebuildCatalogue.name, "catalogue rebuild finished", {
    generatedAt: snapshot.generatedAt,
  });
}
