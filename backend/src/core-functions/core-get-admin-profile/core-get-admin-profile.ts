import type {
  AdminUser,
  OperationResult,
} from "../../../../shared/shared-interfaces";
import { COLLECTIONS, HTTP_STATUS } from "../../constants";
import { getDocument } from "../../utils/firestore-documents";
import { logInfo, logWarn } from "../../utils/logger";

/**
 * Client-facing reason sent when a caller holds the admin claim but has no
 * `adminUsers` document.
 */
const PROFILE_NOT_FOUND_ERROR = "Admin profile not found";

/**
 * Loads the AdminUser profile of an already-authorized admin, so the admin
 * frontend can confirm a session and show who is signed in.
 *
 * Fails with 404 when the `admin` claim exists but `adminUsers/{uid}` does
 * not, which means the claim was set without test/grant-admin-role.ts.
 * Firestore failures propagate as thrown errors and become a 500.
 */
export async function coreGetAdminProfile(
  uid: string,
): Promise<OperationResult<AdminUser>> {
  logInfo(coreGetAdminProfile.name, "loading admin profile", { uid });
  const adminUser = await getDocument<AdminUser>(COLLECTIONS.adminUsers, uid);
  if (adminUser === null) {
    logWarn(coreGetAdminProfile.name, "admin claim without profile", { uid });
    return {
      error: PROFILE_NOT_FOUND_ERROR,
      ok: false,
      status: HTTP_STATUS.notFound,
    };
  }
  logInfo(coreGetAdminProfile.name, "admin profile loaded", { adminUser });
  return { data: adminUser, ok: true };
}
