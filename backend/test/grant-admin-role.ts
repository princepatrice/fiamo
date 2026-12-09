import type { UserRecord } from "firebase-admin/auth";
import type { AdminUser } from "../../shared/shared-interfaces";
import { ADMIN_CLAIM, ADMIN_ROLE, COLLECTIONS } from "../src/constants";
import { firebaseAuth } from "../src/utils/firebase-app";
import { getDocument, setDocument } from "../src/utils/firestore-documents";
import { logError, logInfo } from "../src/utils/logger";

/**
 * Position of the email in `process.argv` (after `node` and the script path).
 */
const EMAIL_ARGUMENT_INDEX = 2;

/**
 * Manual-run script that makes an existing Firebase Auth user a Fiamo admin:
 * sets the `admin: true` custom claim and writes `adminUsers/{uid}`.
 *
 * Usage, from backend/: `npm run grant-admin -- someone@example.com`
 * - against the emulator: set FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 and
 *   FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 first;
 * - against a real project: `gcloud auth application-default login` and set
 *   GCLOUD_PROJECT=<project-id>. This WRITES to that project.
 *
 * The user must already exist in Firebase Auth, and must sign out and in
 * again (or force-refresh their ID token) before the claim takes effect.
 * Running it twice is safe: the claim is re-set and `createdAt` is kept.
 */
async function grantAdminRole(email: string): Promise<void> {
  logInfo(grantAdminRole.name, "granting admin role", { email });
  const user = await findUserByEmail(email);
  await setAdminClaim(user);
  await writeAdminUser(user.uid, email);
  logInfo(grantAdminRole.name, "admin role granted", { email, uid: user.uid });
}

/**
 * Looks up the Firebase Auth user for `email`.
 *
 * @throws Error naming the email when the user does not exist or the lookup
 *   fails.
 */
async function findUserByEmail(email: string): Promise<UserRecord> {
  try {
    const user = await firebaseAuth.getUserByEmail(email);
    logInfo(findUserByEmail.name, "user found", { email, uid: user.uid });
    return user;
  } catch (error) {
    logError(findUserByEmail.name, "user lookup failed", { email, error });
    throw new Error(`[findUserByEmail] no Auth user for ${email}`, {
      cause: error,
    });
  }
}

/**
 * Adds `admin: true` to the user's custom claims, keeping any other claims.
 *
 * @throws Error naming the UID when the claims cannot be written.
 */
async function setAdminClaim(user: UserRecord): Promise<void> {
  const claims = { ...user.customClaims, [ADMIN_CLAIM]: true };
  try {
    await firebaseAuth.setCustomUserClaims(user.uid, claims);
    logInfo(setAdminClaim.name, "custom claims set", { claims, uid: user.uid });
  } catch (error) {
    logError(setAdminClaim.name, "setting claims failed", {
      error,
      uid: user.uid,
    });
    throw new Error(`[setAdminClaim] failed for uid ${user.uid}`, {
      cause: error,
    });
  }
}

/**
 * Writes the AdminUser profile, keeping the original `createdAt` when the
 * profile already exists. Firestore errors propagate from the helpers.
 */
async function writeAdminUser(uid: string, email: string): Promise<void> {
  const existing = await getDocument<AdminUser>(COLLECTIONS.adminUsers, uid);
  const adminUser: AdminUser = {
    createdAt: existing?.createdAt ?? new Date().toISOString(),
    email,
    id: uid,
    role: ADMIN_ROLE,
  };
  logInfo(writeAdminUser.name, "writing admin profile", {
    adminUser,
    isNew: existing === null,
  });
  await setDocument(COLLECTIONS.adminUsers, adminUser);
}

/**
 * Reads the email argument and runs grantAdminRole, setting a non-zero exit
 * code on a missing argument or any failure so shells and CI see the error.
 */
function main(): void {
  const email = process.argv[EMAIL_ARGUMENT_INDEX];
  if (email === undefined || email.trim() === "") {
    logError(main.name, "missing email argument", { argv: process.argv });
    process.exitCode = 1;
    return;
  }
  grantAdminRole(email.trim()).catch((error: unknown) => {
    logError(main.name, "granting admin role failed", { email, error });
    process.exitCode = 1;
  });
}

main();
