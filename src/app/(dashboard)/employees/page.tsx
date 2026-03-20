import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { getEmployeeFormOptionsAction } from "@/features/employees/actions/employee-actions";
import { EmployeeTable } from "@/features/employees/components/employee-table";
import { getCurrentProfileAction } from "@/features/settings/actions/settings-actions";

export default async function EmployeesPage() {
  const profile = await getCurrentProfileAction();
  if (!profile || profile.role !== "admin") {
    redirect("/dashboard");
  }

  const options = await getEmployeeFormOptionsAction();

  return (
    <div className="space-y-6">
      <PageHeader title="Employees" description="Manage employee records, filters, and lifecycle actions." />
      <EmployeeTable departments={options.departments} designations={options.designations} />
    </div>
  );
}
