import { redirect } from "next/navigation";
import { getCurrentProfileAction } from "@/features/settings/actions/settings-actions";

export default async function DashboardEntryPage() {
  const profile = await getCurrentProfileAction();

  if (!profile) {
    redirect("/login");
  }

  if (profile.role === "admin") {
    redirect("/dashboard/admin");
  }

  redirect("/dashboard/employee");
}
