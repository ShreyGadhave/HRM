import { redirect } from "next/navigation";
import { getCurrentProfileAction } from "@/features/settings/actions/settings-actions";

export default async function LeavesPage() {
  const profile = await getCurrentProfileAction();

  if (!profile) {
    redirect("/login");
  }

  redirect(profile.role === "admin" ? "/leaves/admin" : "/leaves/employee");
}
