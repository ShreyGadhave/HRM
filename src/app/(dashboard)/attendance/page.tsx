import { redirect } from "next/navigation";
import { getCurrentProfileAction } from "@/features/settings/actions/settings-actions";

export default async function AttendancePage() {
  const profile = await getCurrentProfileAction();

  if (!profile) {
    redirect("/login");
  }

  redirect(profile.role === "admin" ? "/attendance/admin" : "/attendance/employee");
}
