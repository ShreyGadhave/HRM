import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { AttendancePageView } from "@/features/attendance/components/attendance-page-view";
import { getCurrentProfileAction } from "@/features/settings/actions/settings-actions";

export default async function AdminAttendancePage() {
  const profile = await getCurrentProfileAction();

  if (!profile) {
    redirect("/login");
  }

  if (profile.role !== "admin") {
    redirect("/attendance/employee");
  }

  const supabase = await createClient();
  const employeesResponse = await supabase
    .from("employees")
    .select("id, full_name")
    .eq("status", "active")
    .order("full_name", { ascending: true });

  return (
    <div className="space-y-6">
      <PageHeader title="Attendance" description="Track team attendance, monthly reports, and logs." />
      <AttendancePageView employees={employeesResponse.data ?? []} canManage />
    </div>
  );
}
