import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { PayrollPageView } from "@/features/payroll/components/payroll-page-view";
import { getCurrentProfileAction } from "@/features/settings/actions/settings-actions";

export default async function PayrollPage() {
  const profile = await getCurrentProfileAction();
  if (!profile || profile.role !== "admin") {
    redirect("/dashboard");
  }
  const supabase = await createClient();
  const [employeesResult, departmentsResult] = await Promise.all([
    supabase.from("employees").select("id, full_name").eq("status", "active").order("full_name", { ascending: true }),
    supabase.from("departments").select("id, name").order("name", { ascending: true }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="Payroll" description="Generate payroll, review payslips, and manage history." />
      <PayrollPageView
        employees={employeesResult.data ?? []}
        departments={departmentsResult.data ?? []}
      />
    </div>
  );
}
