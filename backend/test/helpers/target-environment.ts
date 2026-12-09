/**
 * Demo project ID used for every local run. The `demo-` prefix makes the
 * Firebase emulators refuse to reach any real Google Cloud resource.
 */
const EMULATOR_PROJECT_ID = "demo-fiamo";

/**
 * Default Firestore emulator address (firebase.json `emulators.firestore`).
 */
const DEFAULT_FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";

/**
 * Default Storage emulator address (firebase.json `emulators.storage`).
 */
const DEFAULT_STORAGE_EMULATOR_HOST = "127.0.0.1:9199";

/**
 * Default bucket of the demo project in the Storage emulator.
 */
const EMULATOR_STORAGE_BUCKET = `${EMULATOR_PROJECT_ID}.appspot.com`;

/**
 * Command-line flag that sends a manual script to the real project instead
 * of the emulators. Only an explicit flag does it, never an environment
 * variable left over in the shell.
 */
const PRODUCTION_FLAG = "--production";

/**
 * The real Firebase project and its default Storage bucket.
 */
const PRODUCTION_PROJECT_ID = "fiamo-576f0";

/**
 * Default Storage bucket of the real project.
 */
const PRODUCTION_STORAGE_BUCKET = "fiamo-576f0.firebasestorage.app";

/**
 * Emulator variables cleared in production mode, so no leftover value in the
 * shell can send a production run to an emulator or the reverse.
 */
const EMULATOR_ENV_VARS = [
  "FIREBASE_AUTH_EMULATOR_HOST",
  "FIREBASE_STORAGE_EMULATOR_HOST",
  "FIRESTORE_EMULATOR_HOST",
  "STORAGE_EMULATOR_HOST",
];

/**
 * Points this process at its target BEFORE firebase-admin is initialized.
 * Imported for its side effect as the very first import of every manual
 * script in test/.
 * - Default: the local emulators. The project ID is forced to the demo
 *   project, and the Firestore and Storage emulator addresses default to
 *   firebase.json's ports (an address already set is kept, to allow other
 *   ports), so a plain run can never write to the real project.
 * - With `--production`: the real project fiamo-576f0, using Application
 *   Default Credentials (`gcloud auth application-default login`), never a
 *   key file. Writes go to live data, so this is run only on purpose.
 */
function targetEnvironment(): void {
  if (process.argv.includes(PRODUCTION_FLAG)) {
    targetProduction();
    return;
  }
  targetEmulator();
}

/**
 * Sets the real project and bucket and clears every emulator variable.
 */
function targetProduction(): void {
  for (const name of EMULATOR_ENV_VARS) delete process.env[name];
  process.env.GCLOUD_PROJECT = PRODUCTION_PROJECT_ID;
  process.env.FIREBASE_CONFIG = JSON.stringify({
    projectId: PRODUCTION_PROJECT_ID,
    storageBucket: PRODUCTION_STORAGE_BUCKET,
  });
}

/**
 * Sets the demo project and the emulator addresses.
 */
function targetEmulator(): void {
  process.env.GCLOUD_PROJECT = EMULATOR_PROJECT_ID;
  process.env.FIREBASE_CONFIG = JSON.stringify({
    projectId: EMULATOR_PROJECT_ID,
    storageBucket: EMULATOR_STORAGE_BUCKET,
  });
  process.env.FIRESTORE_EMULATOR_HOST ??= DEFAULT_FIRESTORE_EMULATOR_HOST;
  process.env.FIREBASE_STORAGE_EMULATOR_HOST ??= DEFAULT_STORAGE_EMULATOR_HOST;
  process.env.STORAGE_EMULATOR_HOST ??= `http://${process.env.FIREBASE_STORAGE_EMULATOR_HOST}`;
}

targetEnvironment();
