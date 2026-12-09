import type {
  CatalogueSnapshot,
  Country,
  FieldOfStudy,
  Guide,
  Scholarship,
  University,
} from "../../../../shared/shared-interfaces";
import {
  CATALOGUE_OBJECT_PATH,
  COLLECTIONS,
  PUBLISHED_FILTER,
} from "../../constants";
import { queryDocuments } from "../../utils/firestore-documents";
import { logInfo } from "../../utils/logger";
import { writeJsonFile } from "../../utils/storage-files";
import { recordCatalogueBuild } from "./catalogue-state";
import { toScholarshipSummary, toUniversitySummary } from "./listing-summaries";

/**
 * Regenerates the CatalogueSnapshot from Firestore and writes it to
 * CATALOGUE_OBJECT_PATH in Cloud Storage, then records the build so the
 * dirty flag is cleared. Holds published universities, scholarships and
 * guides only, plus every country and field of study.
 *
 * Called by coreRebuildCatalogue when the catalogue is dirty and by the
 * manual script test/rebuild-catalogue.ts. Firestore and Storage errors
 * propagate; on failure the build is not recorded, so the next run retries.
 */
export async function rebuildCatalogueSnapshot(): Promise<CatalogueSnapshot> {
  const builtAt = new Date().toISOString();
  logInfo(rebuildCatalogueSnapshot.name, "rebuilding catalogue", { builtAt });
  const snapshot = await loadCatalogueSnapshot(builtAt);
  await writeJsonFile(CATALOGUE_OBJECT_PATH, snapshot);
  const counts = {
    scholarshipCount: snapshot.scholarships.length,
    universityCount: snapshot.universities.length,
  };
  await recordCatalogueBuild({
    ...counts,
    builtAt,
    objectPath: CATALOGUE_OBJECT_PATH,
  });
  logInfo(rebuildCatalogueSnapshot.name, "catalogue rebuilt", counts);
  return snapshot;
}

/**
 * Reads the five collections the catalogue is made of, in parallel, and
 * reduces listings to their summaries.
 */
async function loadCatalogueSnapshot(
  generatedAt: string,
): Promise<CatalogueSnapshot> {
  const [universities, scholarships, guides, countries, fieldsOfStudy] =
    await Promise.all([
      queryDocuments<University>(COLLECTIONS.universities, [PUBLISHED_FILTER]),
      queryDocuments<Scholarship>(COLLECTIONS.scholarships, [PUBLISHED_FILTER]),
      queryDocuments<Guide>(COLLECTIONS.guides, [PUBLISHED_FILTER]),
      queryDocuments<Country>(COLLECTIONS.countries, []),
      queryDocuments<FieldOfStudy>(COLLECTIONS.fieldsOfStudy, []),
    ]);
  return {
    countries,
    fieldsOfStudy,
    generatedAt,
    guides: guides.map(({ category, id, title }) => ({ category, id, title })),
    scholarships: scholarships.map(toScholarshipSummary),
    universities: universities.map(toUniversitySummary),
  };
}
