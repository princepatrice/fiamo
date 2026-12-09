import "./helpers/target-environment";
import { rebuildCatalogueSnapshot } from "../src/core-functions/helpers/rebuild-catalogue-snapshot";
import { logError, logInfo } from "../src/utils/logger";

/**
 * Manual-run script that rebuilds the catalogue snapshot now, without waiting
 * for scheduledRebuildCatalogue or the dirty flag. Targets the emulators by
 * default and the real project with `--production` (see
 * helpers/target-environment.ts). Usage, from backend/: `npm run
 * catalogue:rebuild` (emulators running) or `npm run catalogue:rebuild:prod`.
 * Sets a non-zero exit code on failure.
 */
function main(): void {
  rebuildCatalogueSnapshot()
    .then((snapshot) => {
      logInfo(main.name, "catalogue rebuilt", {
        generatedAt: snapshot.generatedAt,
        scholarships: snapshot.scholarships.length,
        universities: snapshot.universities.length,
      });
    })
    .catch((error: unknown) => {
      logError(main.name, "catalogue rebuild failed", { error });
      process.exitCode = 1;
    });
}

main();
