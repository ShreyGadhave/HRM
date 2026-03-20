import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { AttendancePageView } from "@/features/attendance/components/attendance-page-view";
import { getCurrentProfileAction } from "@/features/settings/actions/settings-actions";

export default async function EmployeeAttendancePage() {
  const profile = await getCurrentProfileAction();

  if (!profile) {
    redirect("/login");
  }

  if (profile.role === "admin") {
    redirect("/attendance/admin");
  }

  const supabase = await createClient();
  const employees: Array<{ id: string; full_name: string }> = [];

  if (profile.employee_id) {
    const employeeResponse = await supabase
      .from("employees")
      .select("id, full_name")
      .eq("id", profile.employee_id)
      .maybeSingle();

    if (employeeResponse.data) {
      employees.push(employeeResponse.data);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Attendance" description="Track your attendance and view your logs." />
      <AttendancePageView employees={employees} canManage={false} />
    </div>
  );
}
