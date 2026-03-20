"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { FilePenLine } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  bulkSubmitPayrollAction,
  fetchPayrollByIdAction,
  fetchPayrollHistoryAction,
  fetchPayrollRunDataAction,
  generatePayrollDraftsAction,
} from "@/features/payroll/actions/payroll-actions";
import { PayslipEditorDialog } from "@/features/payroll/components/payslip-editor-dialog";

type EmployeeOption = { id: string; full_name: string };
type DepartmentOption = { id: string; name: string };

type PayrollRunRow = {
  id: string;
  employee_id: string;
  employee_name: string;
  department_name: string;
  month: number;
  year: number;
  basic_salary: number;
  gross_salary: number;
  total_deductions: number;
  net_salary: number;
  status: string;
};

type PayrollHistoryRow = {
  id: string;
  employee_name: string;
  department_name: string;
  month: number;
  year: number;
  gross_salary: number;
  total_deductions: number;
  net_salary: number;
  status: string;
  payment_date: string | null;
};

type PayrollPageViewProps = {
  employees: EmployeeOption[];
  departments: DepartmentOption[];
};

function asObject<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
}

export function PayrollPageView({ employees, departments }: PayrollPageViewProps) {
  const now = new Date();
  const [tab, setTab] = useState("run");

  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [runRows, setRunRows] = useState<PayrollRunRow[]>([]);

  const [historyRows, setHistoryRows] = useState<PayrollHistoryRow[]>([]);
  const [historyMonth, setHistoryMonth] = useState<number | "">("");
  const [historyYear, setHistoryYear] = useState<number | "">("");
  const [historyEmployee, setHistoryEmployee] = useState("");
  const [historyDepartment, setHistoryDepartment] = useState("");
  const [historyStatus, setHistoryStatus] = useState("");

  const [isPending, startTransition] = useTransition();

  const [editorOpen, setEditorOpen] = useState(false);
  const [selectedPayslipId, setSelectedPayslipId] = useState("");
  const [selectedPayslipHeader, setSelectedPayslipHeader] = useState({ employeeName: "", departmentName: "", month: 0, year: 0 });
  const [editorValues, setEditorValues] = useState({
    basic_salary: 0,
    hra: 0,
    da: 0,
    other_allowances: 0,
    overtime_pay: 0,
    bonus: 0,
    pf_employee: 0,
    esi: 0,
    professional_tax: 0,
    income_tax: 0,
    other_deductions: 0,
    working_days: 26,
    paid_days: 26,
    absent_days: 0,
  });

  const loadRunData = useCallback(() => {
    void fetchPayrollRunDataAction(month, year).then((rows) => setRunRows(rows as PayrollRunRow[]));
  }, [month, year]);

  const loadHistory = useCallback(() => {
    void fetchPayrollHistoryAction({
      month: historyMonth === "" ? undefined : historyMonth,
      year: historyYear === "" ? undefined : historyYear,
      employeeId: historyEmployee || undefined,
      departmentId: historyDepartment || undefined,
      status: historyStatus || undefined,
    }).then((rows) => setHistoryRows(rows as PayrollHistoryRow[]));
  }, [historyMonth, historyYear, historyEmployee, historyDepartment, historyStatus]);

  useEffect(() => {
    loadRunData();
  }, [loadRunData]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const generatePayroll = () => {
    startTransition(() => {
      void generatePayrollDraftsAction(month, year).then((result) => {
        if (!result.success) {
          toast.error(result.message ?? "Failed to generate payroll");
          return;
        }
        toast.success(result.message ?? "Payroll generated");
        loadRunData();
        loadHistory();
      });
    });
  };

  const bulkSubmit = () => {
    startTransition(() => {
      void bulkSubmitPayrollAction(month, year).then((result) => {
        if (!result.success) {
          toast.error(result.message ?? "Failed to submit payroll");
          return;
        }
        toast.success(result.message ?? "Submitted drafts");
        loadRunData();
        loadHistory();
      });
    });
  };

  const openEditor = (row: PayrollRunRow) => {
    startTransition(() => {
      void fetchPayrollByIdAction(row.id).then((payslip) => {
        if (!payslip) {
          toast.error("Payslip not found");
          return;
        }

        const employeeObj = asObject(
          payslip.employees as {
            full_name?: string;
            departments?: { name?: string } | { name?: string }[] | null;
          } | {
            full_name?: string;
            departments?: { name?: string } | { name?: string }[] | null;
          }[] | null,
        );
        const departmentObj = asObject(employeeObj?.departments as { name?: string } | { name?: string }[] | null | undefined);

        setSelectedPayslipId(row.id);
        setSelectedPayslipHeader({
          employeeName: employeeObj?.full_name ?? row.employee_name,
          departmentName: departmentObj?.name ?? row.department_name,
          month: payslip.month,
          year: payslip.year,
        });

        setEditorValues({
          basic_salary: Number(payslip.basic_salary ?? 0),
          hra: Number(payslip.hra ?? 0),
          da: Number(payslip.da ?? 0),
          other_allowances: Number(payslip.other_allowances ?? 0),
          overtime_pay: Number(payslip.overtime_pay ?? 0),
          bonus: Number(payslip.bonus ?? 0),
          pf_employee: Number(payslip.pf_employee ?? 0),
          esi: Number(payslip.esi ?? 0),
          professional_tax: Number(payslip.professional_tax ?? 0),
          income_tax: Number(payslip.income_tax ?? 0),
          other_deductions: Number(payslip.other_deductions ?? 0),
          working_days: Number(payslip.working_days ?? 26),
          paid_days: Number(payslip.paid_days ?? 26),
          absent_days: Number(payslip.absent_days ?? 0),
        });

        setEditorOpen(true);
      });
    });
  };

  return (
    <div className="space-y-4">
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="run">Run Payroll</TabsTrigger>
          <TabsTrigger value="history">Payslip History</TabsTrigger>
        </TabsList>

        <TabsContent value="run" className="space-y-4">
          <Card>
            <CardContent className="pt-4">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <select value={month} onChange={(event) => setMonth(Number(event.target.value))} className="h-9 rounded-lg border bg-background px-3 text-sm">
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((monthOption) => (
                    <option key={monthOption} value={monthOption}>{monthOption}</option>
                  ))}
                </select>
                <select value={year} onChange={(event) => setYear(Number(event.target.value))} className="h-9 rounded-lg border bg-background px-3 text-sm">
                  {[year - 1, year, year + 1].map((yearOption) => (
                    <option key={yearOption} value={yearOption}>{yearOption}</option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <Button onClick={generatePayroll} disabled={isPending}>Generate Payroll</Button>
                  <Button variant="secondary" onClick={bulkSubmit} disabled={isPending}>Bulk Submit</Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Generated Payslips</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Basic</TableHead>
                    <TableHead>Gross</TableHead>
                    <TableHead>Deductions</TableHead>
                    <TableHead>Net</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Edit</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {runRows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>{row.employee_name}</TableCell>
                      <TableCell>{row.department_name}</TableCell>
                      <TableCell>{formatCurrency(row.basic_salary)}</TableCell>
                      <TableCell>{formatCurrency(row.gross_salary)}</TableCell>
                      <TableCell>{formatCurrency(row.total_deductions)}</TableCell>
                      <TableCell>{formatCurrency(row.net_salary)}</TableCell>
                      <TableCell><Badge variant="outline" className="capitalize">{row.status}</Badge></TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon-sm" onClick={() => openEditor(row)}>
                          <FilePenLine className="size-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardContent className="pt-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
                <select value={historyMonth} onChange={(event) => setHistoryMonth(event.target.value ? Number(event.target.value) : "")} className="h-9 rounded-lg border bg-background px-3 text-sm">
                  <option value="">All Months</option>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((monthOption) => (
                    <option key={monthOption} value={monthOption}>{monthOption}</option>
                  ))}
                </select>
                <select value={historyYear} onChange={(event) => setHistoryYear(event.target.value ? Number(event.target.value) : "")} className="h-9 rounded-lg border bg-background px-3 text-sm">
                  <option value="">All Years</option>
                  {[year - 1, year, year + 1].map((yearOption) => (
                    <option key={yearOption} value={yearOption}>{yearOption}</option>
                  ))}
                </select>
                <select value={historyEmployee} onChange={(event) => setHistoryEmployee(event.target.value)} className="h-9 rounded-lg border bg-background px-3 text-sm">
                  <option value="">All Employees</option>
                  {employees.map((employee) => (
                    <option key={employee.id} value={employee.id}>{employee.full_name}</option>
                  ))}
                </select>
                <select value={historyDepartment} onChange={(event) => setHistoryDepartment(event.target.value)} className="h-9 rounded-lg border bg-background px-3 text-sm">
                  <option value="">All Departments</option>
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>{department.name}</option>
                  ))}
                </select>
                <select value={historyStatus} onChange={(event) => setHistoryStatus(event.target.value)} className="h-9 rounded-lg border bg-background px-3 text-sm">
                  <option value="">All Statuses</option>
                  <option value="draft">Draft</option>
                  <option value="submitted">Submitted</option>
                  <option value="paid">Paid</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Payslip History</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Month</TableHead>
                    <TableHead>Gross</TableHead>
                    <TableHead>Deductions</TableHead>
                    <TableHead>Net</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>PDF</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {historyRows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>{row.employee_name}</TableCell>
                      <TableCell>{row.department_name}</TableCell>
                      <TableCell>{`${row.month}/${row.year}`}</TableCell>
                      <TableCell>{formatCurrency(row.gross_salary)}</TableCell>
                      <TableCell>{formatCurrency(row.total_deductions)}</TableCell>
                      <TableCell>{formatCurrency(row.net_salary)}</TableCell>
                      <TableCell><Badge variant="outline" className="capitalize">{row.status}</Badge></TableCell>
                      <TableCell>
                        <Link href={`/payroll/${row.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>Download PDF</Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <PayslipEditorDialog
        open={editorOpen}
        onOpenChange={setEditorOpen}
        payrollId={selectedPayslipId}
        employeeName={selectedPayslipHeader.employeeName}
        departmentName={selectedPayslipHeader.departmentName}
        month={selectedPayslipHeader.month}
        year={selectedPayslipHeader.year}
        initialValues={editorValues}
        onSaved={() => {
          loadRunData();
          loadHistory();
        }}
      />
    </div>
  );
}
