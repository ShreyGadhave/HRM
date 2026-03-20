import { PageHeader } from "@/components/shared/page-header";
import { getEmployeeFormOptionsAction } from "@/features/employees/actions/employee-actions";
import { EmployeeForm } from "@/features/employees/components/employee-form";
import type { EmployeeSchema } from "@/features/employees/schemas/employee-schema";
import { fetchApplicantEmployeePrefillAction } from "@/features/recruitment/actions/recruitment-actions";

type NewEmployeePageProps = {
  searchParams: Promise<{
    applicantId?: string;
  }>;
};

export default async function NewEmployeePage({ searchParams }: NewEmployeePageProps) {
  const { applicantId } = await searchParams;
  const options = await getEmployeeFormOptionsAction();
  const prefilledValues = applicantId
    ? ((await fetchApplicantEmployeePrefillAction(applicantId)) as Partial<EmployeeSchema> | null)
    : null;

  return (
    <div className="space-y-6">
      <PageHeader title="Add Employee" description="Create a new employee profile." />
      <EmployeeForm mode="create" options={options} initialValues={prefilledValues ?? undefined} />
    </div>
  );
}
