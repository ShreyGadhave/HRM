import { PageHeader } from "@/components/shared/page-header";
import { fetchMyPayslipsAction } from "@/features/payroll/actions/payroll-actions";
import { MyPayslipsView } from "@/features/payroll/components/my-payslips-view";

export default async function MyPayrollPage() {
  const rows = await fetchMyPayslipsAction();

  return (
    <div className="space-y-6">
      <PageHeader title="My Payroll" description="View and download your monthly payslips." />
      <MyPayslipsView rows={rows} />
    </div>
  );
}
