import { redirect } from "next/navigation";
import { Dashboard } from "@/components/admin/Dashboard";
import { PlatformActivityPanel } from "@/components/admin/PlatformActivityPanel";
import { PlatformUsersPanel } from "@/components/admin/PlatformUsersPanel";
import { isAuthenticated } from "@/lib/admin/session";
import { getStorageMode, getStore } from "@/lib/admin/store";
import type { Student } from "@/lib/admin/students";
import { getPlatformActivityOverview } from "@/lib/platform/activity";
import type { PlatformActivityOverview } from "@/lib/platform/activity-types";
import { isPlatformDbConfigured } from "@/lib/platform/db";
import { listActivationCodes } from "@/lib/platform/codes";
import type { ActivationCode, PlatformUser } from "@/lib/platform/types";
import { listPlatformUsers } from "@/lib/platform/users";

export default async function AdminPage() {
  if (!(await isAuthenticated())) redirect("/admin/login");

  const storageMode = getStorageMode();
  let students: Student[] = [];
  let loadError: string | null = null;

  if (storageMode !== "none") {
    try {
      students = await getStore().list();
    } catch (err) {
      console.error("[admin] failed to load students", err);
      loadError = "Couldn't load students from the database. Check the connection and refresh.";
    }
  }

  let platformUsers: PlatformUser[] = [];
  let platformCodes: ActivationCode[] = [];
  let activity: PlatformActivityOverview | null = null;
  let activityError: string | null = null;
  if (isPlatformDbConfigured()) {
    try {
      platformUsers = await listPlatformUsers();
      platformCodes = await listActivationCodes();
    } catch (err) {
      console.error("[admin] platform users", err);
    }
    try {
      activity = await getPlatformActivityOverview();
    } catch (err) {
      console.error("[admin] platform activity", err);
      activityError = "Couldn't load user activity from the database. Refresh and try again.";
    }
  }

  return (
    <>
      <Dashboard initialStudents={students} storageMode={storageMode} loadError={loadError} />
      {isPlatformDbConfigured() && (
        <div className="container-page pb-12">
          <PlatformActivityPanel overview={activity} loadError={activityError} />
          <PlatformUsersPanel initialUsers={platformUsers} initialCodes={platformCodes} />
        </div>
      )}
    </>
  );
}
