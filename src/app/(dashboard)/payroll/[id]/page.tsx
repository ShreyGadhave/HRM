import { notFound } from "next/navigation";
import { format } from "date-fns";
import { Building2, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fetchPayrollByIdAction } from "@/features/payroll/actions/payroll-actions";

type PayrollDetailsPageProps = { params: Promise<{ id: string }> };

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
}

function asObject<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export default async function PayrollDetailsPage({ params }: PayrollDetailsPageProps) {
  const { id } = await params;
  const payslip = await fetchPayrollByIdAction(id);
  if (!payslip) {
    notFound();
  }

  const employee = asObject(payslip.employees as unknown as Record<string, unknown> | Record<string, unknown>[]);
  const department = asObject(employee?.departments as { name?: string } | { name?: string }[] | null | undefined);
  const designation = asObject(employee?.designations as { title?: string } | { title?: string }[] | null | undefined);

  return (
    <div className="space-y-4">
      <div className="print:hidden flex justify-end">
        <Button type="button" variant="outline" onClick={() => window.print()}>
          <Download className="size-4" />
          Download PDF
        </Button>
      </div>

      <Card className="max-w-4xl mx-auto print:shadow-none print:ring-0">
        <CardHeader className="border-b pb-4">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-lg font-semibold">
                <Building2 className="size-5" />
                {process.env.NEXT_PUBLIC_COMPANY_NAME ?? "Your Company"}
              </div>
              <CardTitle>{`Salary Slip - ${String(payslip.month).padStart(2, "0")}/${payslip.year}`}</CardTitle>
            </div>
            <p className="text-xs text-muted-foreground">Generated on {format(new Date(), "dd MMM yyyy")}</p>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-6">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-sm">
            <p><span className="text-muted-foreground">Name:</span> {String(employee?.full_name ?? "-")}</p>
            <p><span className="text-muted-foreground">Employee ID:</span> {String(employee?.employee_number ?? "-")}</p>
            <p><span className="text-muted-foreground">Department:</span> {String(department?.name ?? "-")}</p>
            <p><span className="text-muted-foreground">Designation:</span> {String(designation?.title ?? "-")}</p>
            <p><span className="text-muted-foreground">Bank:</span> {String(employee?.bank_name ?? "-")}</p>
            <p><span className="text-muted-foreground">PAN:</span> {String(employee?.pan_number ?? "-")}</p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card size="sm">
              <CardHeader>
                <CardTitle>Earnings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p className="flex justify-between"><span>Basic</span><span>{formatCurrency(Number(payslip.basic_salary ?? 0))}</span></p>
                <p className="flex justify-between"><span>HRA</span><span>{formatCurrency(Number(payslip.hra ?? 0))}</span></p>
                <p className="flex justify-between"><span>DA</span><span>{formatCurrency(Number(payslip.da ?? 0))}</span></p>
                <p className="flex justify-between"><span>Allowances</span><span>{formatCurrency(Number(payslip.other_allowances ?? 0))}</span></p>
                <p className="flex justify-between"><span>Overtime</span><span>{formatCurrency(Number(payslip.overtime_pay ?? 0))}</span></p>
                <p className="flex justify-between"><span>Bonus</span><span>{formatCurrency(Number(payslip.bonus ?? 0))}</span></p>
              </CardContent>
            </Card>

            <Card size="sm">
              <CardHeader>
                <CardTitle>Deductions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p className="flex justify-between"><span>PF</span><span>{formatCurrency(Number(payslip.pf_employee ?? 0))}</span></p>
                <p className="flex justify-between"><span>ESI</span><span>{formatCurrency(Number(payslip.esi ?? 0))}</span></p>
                <p className="flex justify-between"><span>Professional Tax</span><span>{formatCurrency(Number(payslip.professional_tax ?? 0))}</span></p>
                <p className="flex justify-between"><span>Income Tax</span><span>{formatCurrency(Number(payslip.income_tax ?? 0))}</span></p>
                <p className="flex justify-between"><span>Other</span><span>{formatCurrency(Number(payslip.other_deductions ?? 0))}</span></p>
              </CardContent>
            </Card>
          </div>

          <div className="rounded-lg border p-4 text-center">
            <p className="text-sm text-muted-foreground">Net Salary</p>
            <p className="text-3xl font-bold tracking-tight">{formatCurrency(Number(payslip.net_salary ?? 0))}</p>
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground pt-4 border-t">
            <span>{`Payment mode: ${payslip.payment_mode ?? "bank_transfer"}`}</span>
            <span>Authorized Signature: ___________________</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
