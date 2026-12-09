import type {
  CatalogueSnapshot,
  OperationResult,
} from "../../../../shared/shared-interfaces";
import { CATALOGUE_OBJECT_PATH, HTTP_STATUS } from "../../constants";
import { logError, logInfo, logWarn } from "../../utils/logger";
import { readJsonFile } from "../../utils/storage-files";

/**
 * How long, in milliseconds, a warm instance reuses the snapshot it already
 * downloaded before reading Storage again (5 minutes). A rebuild therefore
 * reaches users within this delay plus the response's Cache-Control age.
 */
const CATALOGUE_MEMORY_TTL_MS = 300_000;

/**
 * Client-facing reasons for a catalogue that cannot be served.
 */
const CATALOGUE_ERRORS = {
  notBuilt: "Catalogue not built yet",
  unavailable: "Catalogue temporarily unavailable",
} as const;

/**
 * The snapshot held in this instance's memory and when it was loaded.
 */
interface CachedCatalogue {
  loadedAt: number;
  snapshot: CatalogueSnapshot;
}

/**
 * Per-instance cache of the last snapshot read from Storage. Module state is
 * shared by every request a warm instance serves.
 */
let cachedCatalogue: CachedCatalogue | null = null;

/**
 * Returns the CatalogueSnapshot (published listings only) built by the
 * scheduled rebuild. Served from memory when loaded less than
 * CATALOGUE_MEMORY_TTL_MS ago, otherwise read from Cloud Storage.
 *
 * Fails with 503 when the snapshot has never been built or Storage cannot be
 * read, so the frontend can retry and monitors can alert.
 */
export async function coreGetCatalogue(): Promise<
  OperationResult<CatalogueSnapshot>
> {
  const now = Date.now();
  if (
    cachedCatalogue &&
    now - cachedCatalogue.loadedAt < CATALOGUE_MEMORY_TTL_MS
  ) {
    logInfo(coreGetCatalogue.name, "serving catalogue from memory", {
      generatedAt: cachedCatalogue.snapshot.generatedAt,
      loadedAt: new Date(cachedCatalogue.loadedAt).toISOString(),
    });
    return { data: cachedCatalogue.snapshot, ok: true };
  }
  const loaded = await loadCatalogueFile();
  if (loaded.ok) {
    cachedCatalogue = { loadedAt: now, snapshot: loaded.data };
  }
  return loaded;
}

/**
 * Reads the snapshot from Storage: 503 when it is missing or unreadable.
 */
async function loadCatalogueFile(): Promise<
  OperationResult<CatalogueSnapshot>
> {
  const path = CATALOGUE_OBJECT_PATH;
  try {
    const snapshot = await readJsonFile<CatalogueSnapshot>(path);
    if (snapshot === null) {
      logWarn(loadCatalogueFile.name, "catalogue never built", { path });
      return failure(CATALOGUE_ERRORS.notBuilt);
    }
    logLoadedCatalogue(snapshot);
    return { data: snapshot, ok: true };
  } catch (error) {
    logError(loadCatalogueFile.name, "catalogue read failed", { error, path });
    return failure(CATALOGUE_ERRORS.unavailable);
  }
}

/**
 * Logs which snapshot was loaded from Storage and how many listings it holds.
 */
function logLoadedCatalogue(snapshot: CatalogueSnapshot): void {
  logInfo(logLoadedCatalogue.name, "catalogue loaded from storage", {
    generatedAt: snapshot.generatedAt,
    scholarships: snapshot.scholarships.length,
    universities: snapshot.universities.length,
  });
}

/**
 * A 503 OperationResult with the given reason.
 */
function failure(error: string): OperationResult<never> {
  return { error, ok: false, status: HTTP_STATUS.serviceUnavailable };
}
