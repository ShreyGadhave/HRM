import { redirect } from "next/navigation";
import { getCurrentProfileAction } from "@/features/settings/actions/settings-actions";
import { AdminDashboardContent } from "@/features/dashboard/components/dashboard-role-pages";

export default async function AdminDashboardPage() {
  const profile = await getCurrentProfileAction();

  if (!profile) {
    redirect("/login");
  }

  if (profile.role !== "admin") {
    redirect("/dashboard/employee");
  }

  return <AdminDashboardContent />;
}
