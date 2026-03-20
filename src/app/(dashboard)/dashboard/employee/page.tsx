import { redirect } from "next/navigation";
import { getCurrentProfileAction } from "@/features/settings/actions/settings-actions";
import { EmployeeDashboardContent } from "@/features/dashboard/components/dashboard-role-pages";

export default async function EmployeeDashboardPage() {
  const profile = await getCurrentProfileAction();

  if (!profile) {
    redirect("/login");
  }

  if (profile.role === "admin") {
    redirect("/dashboard/admin");
  }

  return <EmployeeDashboardContent employeeId={profile.employee_id ?? undefined} />;
}
