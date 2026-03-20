import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { getEmployeeFormOptionsAction } from "@/features/employees/actions/employee-actions";
import { EmployeeForm } from "@/features/employees/components/employee-form";

type EmployeeEditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EmployeeEditPage({ params }: EmployeeEditPageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const [options, employeeResponse] = await Promise.all([
    getEmployeeFormOptionsAction(),
    supabase
      .from("employees")
      .select(
        "id, first_name, last_name, email, personal_email, phone, date_of_birth, gender, nationality, marital_status, avatar_url, department_id, designation_id, reports_to, employment_type, status, date_of_joining, date_of_leaving, branch, work_location, notice_period_days, base_salary, currency, bank_name, bank_account_number, bank_ifsc_code, pan_number, emergency_contact_name, emergency_contact_phone, emergency_contact_relation, resume_url, offer_letter_url",
      )
      .eq("id", id)
      .maybeSingle(),
  ]);

  if (!employeeResponse.data) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Edit Employee" description="Update employee details and employment information." />
      <EmployeeForm mode="edit" employeeId={id} options={options} initialValues={employeeResponse.data} />
    </div>
  );
}
