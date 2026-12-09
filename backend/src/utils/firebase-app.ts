import { type App, getApps, initializeApp } from "firebase-admin/app";
import { type Auth, getAuth } from "firebase-admin/auth";
import { type Firestore, getFirestore } from "firebase-admin/firestore";
import { type Storage, getStorage } from "firebase-admin/storage";
import { logInfo } from "./logger";

/**
 * The single Firebase Admin app for this process.
 *
 * Credentials come from Application Default Credentials only, never from keys
 * in code or env files (§22):
 * - deployed: the Cloud Function's runtime service account;
 * - emulator: no credentials needed, the emulator env vars are set
 *   automatically by `firebase emulators:start`;
 * - a local script against a real project: `gcloud auth
 *   application-default login` plus `GCLOUD_PROJECT=<project-id>`.
 */
const firebaseApp: App = getApps()[0] ?? createFirebaseApp();

/**
 * Firestore client for the default database. Consumed only through
 * utils/firestore-documents.ts, which owns all reads and writes.
 */
export const firestoreDb: Firestore = createFirestore(firebaseApp);

/**
 * Firebase Auth client, used to verify ID tokens in the request validator and
 * to manage admin custom claims in test/grant-admin-role.ts.
 */
export const firebaseAuth: Auth = getAuth(firebaseApp);

/**
 * Cloud Storage client. Consumed only through utils/storage-files.ts. The
 * bucket is resolved on each call from the app's `storageBucket` option
 * (set from FIREBASE_CONFIG when deployed or emulated), so a process without
 * a bucket configured still loads and only fails when it touches Storage.
 */
export const firebaseStorage: Storage = getStorage(firebaseApp);

/**
 * Initializes the Admin app with ADC and logs which project and emulators it
 * targets, so a credentials or wrong-project problem is visible from the logs.
 */
function createFirebaseApp(): App {
  const app = initializeApp();
  logInfo(createFirebaseApp.name, "initialized Firebase Admin app", {
    authEmulator: process.env.FIREBASE_AUTH_EMULATOR_HOST ?? "none",
    firestoreEmulator: process.env.FIRESTORE_EMULATOR_HOST ?? "none",
    projectId: app.options.projectId ?? process.env.GCLOUD_PROJECT ?? "unset",
    storageBucket: app.options.storageBucket ?? "unset",
    storageEmulator: process.env.FIREBASE_STORAGE_EMULATOR_HOST ?? "none",
  });
  return app;
}

/**
 * Creates the Firestore client with `ignoreUndefinedProperties` enabled, so
 * optional fields left undefined (for example `LocalizedText.en`) are
 * omitted instead of making the write throw.
 */
function createFirestore(app: App): Firestore {
  const db = getFirestore(app);
  db.settings({ ignoreUndefinedProperties: true });
  return db;
}
