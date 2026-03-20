import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { AttendancePageView } from "@/features/attendance/components/attendance-page-view";
import { getCurrentProfileAction } from "@/features/settings/actions/settings-actions";

export default async function AttendancePage() {
  const supabase = await createClient();
  const profile = await getCurrentProfileAction();

  let employees: Array<{ id: string; full_name: string }> = [];

  if (profile?.role === "admin") {
    // Admins see all employees
    const employeesResponse = await supabase
      .from("employees")
      .select("id, full_name")
      .eq("status", "active")
      .order("full_name", { ascending: true });
    employees = employeesResponse.data ?? [];
  } else if (profile?.employee_id) {
    // Employees see only their own attendance
    const employeeResponse = await supabase
      .from("employees")
      .select("id, full_name")
      .eq("id", profile.employee_id)
      .maybeSingle();
    if (employeeResponse.data) {
      employees = [employeeResponse.data];
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Attendance" 
        description={profile?.role === "admin" ? "Track team attendance, monthly reports, and logs." : "Track your attendance and view your logs."} 
      />
      <AttendancePageView employees={employees} />
    </div>
  );
}
