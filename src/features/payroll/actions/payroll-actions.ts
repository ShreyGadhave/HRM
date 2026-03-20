"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type ActionResult = {
  success: boolean;
  message?: string;
};

type UpdatePayslipInput = {
  basic_salary: number;
  hra: number;
  da: number;
  other_allowances: number;
  overtime_pay: number;
  bonus: number;
  pf_employee: number;
  esi: number;
  professional_tax: number;
  income_tax: number;
  other_deductions: number;
  working_days: number;
  paid_days: number;
  absent_days: number;
};

function normalizeNumber(value: number) {
  if (!Number.isFinite(value)) return 0;
  return Number(value.toFixed(2));
}

function computePayrollTotals(input: UpdatePayslipInput) {
  const gross_salary =
    normalizeNumber(input.basic_salary) +
    normalizeNumber(input.hra) +
    normalizeNumber(input.da) +
    normalizeNumber(input.other_allowances) +
    normalizeNumber(input.overtime_pay) +
    normalizeNumber(input.bonus);

  const total_deductions =
    normalizeNumber(input.pf_employee) +
    normalizeNumber(input.esi) +
    normalizeNumber(input.professional_tax) +
    normalizeNumber(input.income_tax) +
    normalizeNumber(input.other_deductions);

  const net_salary = normalizeNumber(gross_salary - total_deductions);

  return { gross_salary, total_deductions, net_salary };
}

async function getCurrentAuthUser() {
  const supabase = await createClient();
  const userResult = await supabase.auth.getUser();
  return userResult.data.user ?? null;
}

async function getCurrentProfile() {
  const supabase = await createClient();
  const user = await getCurrentAuthUser();
  if (!user) return null;
  const profileResult = await supabase.from("profiles").select("id, role, employee_id").eq("id", user.id).maybeSingle();
  return profileResult.data;
}

export async function fetchPayrollRunDataAction(month: number, year: number) {
  const supabase = await createClient();

  const rowsResult = await supabase
    .from("payroll")
    .select("id, employee_id, month, year, basic_salary, gross_salary, total_deductions, net_salary, status, employees(full_name, department_id, departments(name))")
    .eq("month", month)
    .eq("year", year)
    .order("created_at", { ascending: false });

  return (rowsResult.data ?? []).map((row) => {
    const employeeJoin = Array.isArray(row.employees) ? row.employees[0] : row.employees;
    const departmentJoin = employeeJoin?.departments;
    const department = Array.isArray(departmentJoin) ? departmentJoin[0] : departmentJoin;

    return {
      id: row.id,
      employee_id: row.employee_id,
      employee_name: employeeJoin?.full_name ?? "Unknown",
      department_name: department?.name ?? "Unassigned",
      month: row.month,
      year: row.year,
      basic_salary: Number(row.basic_salary ?? 0),
      gross_salary: Number(row.gross_salary ?? 0),
      total_deductions: Number(row.total_deductions ?? 0),
      net_salary: Number(row.net_salary ?? 0),
      status: row.status,
    };
  });
}

export async function generatePayrollDraftsAction(month: number, year: number): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  if (!profile?.role || !["admin"].includes(profile.role)) {
    return { success: false, message: "Not authorized to generate payroll" };
  }

  const user = await getCurrentAuthUser();
  const supabase = await createClient();

  const employeesResult = await supabase
    .from("employees")
    .select("id, base_salary")
    .eq("status", "active");

  const records = (employeesResult.data ?? []).map((employee) => {
    const basic = Number(employee.base_salary ?? 0);
    return {
      employee_id: employee.id,
      month,
      year,
      basic_salary: basic,
      gross_salary: basic,
      total_deductions: 0,
      net_salary: basic,
      working_days: 26,
      paid_days: 26,
      absent_days: 0,
      status: "draft",
      generated_by: user?.id ?? null,
    };
  });

  if (records.length === 0) {
    return { success: false, message: "No active employees found" };
  }

  const upsert = await supabase.from("payroll").upsert(records, { onConflict: "employee_id,month,year" });
  if (upsert.error) {
    return { success: false, message: upsert.error.message };
  }

  revalidatePath("/payroll");
  return { success: true, message: "Payroll drafts generated" };
}

export async function bulkSubmitPayrollAction(month: number, year: number): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  if (!profile?.role || !["admin"].includes(profile.role)) {
    return { success: false, message: "Not authorized" };
  }

  const supabase = await createClient();
  const update = await supabase
    .from("payroll")
    .update({ status: "submitted" })
    .eq("month", month)
    .eq("year", year)
    .eq("status", "draft");

  if (update.error) {
    return { success: false, message: update.error.message };
  }

  revalidatePath("/payroll");
  return { success: true, message: "Draft payslips submitted" };
}

export async function fetchPayrollByIdAction(id: string) {
  const supabase = await createClient();
  const result = await supabase
    .from("payroll")
    .select(
      "id, employee_id, month, year, basic_salary, hra, da, other_allowances, overtime_pay, bonus, gross_salary, pf_employee, pf_employer, esi, professional_tax, income_tax, other_deductions, total_deductions, net_salary, working_days, paid_days, absent_days, status, payment_date, payment_mode, created_at, employees(employee_number, full_name, bank_name, bank_account_number, pan_number, department_id, designation_id, departments(name), designations(title))",
    )
    .eq("id", id)
    .maybeSingle();

  return result.data;
}

export async function updatePayslipAction(id: string, input: UpdatePayslipInput, submit: boolean): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  if (!profile?.role || !["admin"].includes(profile.role)) {
    return { success: false, message: "Not authorized" };
  }

  const supabase = await createClient();
  const totals = computePayrollTotals(input);

  const update = await supabase
    .from("payroll")
    .update({
      basic_salary: normalizeNumber(input.basic_salary),
      hra: normalizeNumber(input.hra),
      da: normalizeNumber(input.da),
      other_allowances: normalizeNumber(input.other_allowances),
      overtime_pay: normalizeNumber(input.overtime_pay),
      bonus: normalizeNumber(input.bonus),
      gross_salary: totals.gross_salary,
      pf_employee: normalizeNumber(input.pf_employee),
      esi: normalizeNumber(input.esi),
      professional_tax: normalizeNumber(input.professional_tax),
      income_tax: normalizeNumber(input.income_tax),
      other_deductions: normalizeNumber(input.other_deductions),
      total_deductions: totals.total_deductions,
      net_salary: totals.net_salary,
      working_days: input.working_days,
      paid_days: input.paid_days,
      absent_days: input.absent_days,
      status: submit ? "submitted" : "draft",
    })
    .eq("id", id);

  if (update.error) {
    return { success: false, message: update.error.message };
  }

  revalidatePath("/payroll");
  revalidatePath(`/payroll/${id}`);
  return { success: true, message: submit ? "Payslip submitted" : "Payslip saved as draft" };
}

export async function fetchPayrollHistoryAction(filters: {
  month?: number;
  year?: number;
  employeeId?: string;
  departmentId?: string;
  status?: string;
}) {
  const supabase = await createClient();

  let query = supabase
    .from("payroll")
    .select("id, employee_id, month, year, gross_salary, total_deductions, net_salary, status, payment_date, employees(full_name, department_id, departments(name))")
    .order("year", { ascending: false })
    .order("month", { ascending: false })
    .limit(300);

  if (filters.month) query = query.eq("month", filters.month);
  if (filters.year) query = query.eq("year", filters.year);
  if (filters.employeeId) query = query.eq("employee_id", filters.employeeId);
  if (filters.departmentId) query = query.eq("employees.department_id", filters.departmentId);
  if (filters.status) query = query.eq("status", filters.status);

  const result = await query;

  return (result.data ?? []).map((row) => {
    const employeeJoin = Array.isArray(row.employees) ? row.employees[0] : row.employees;
    const departmentJoin = employeeJoin?.departments;
    const department = Array.isArray(departmentJoin) ? departmentJoin[0] : departmentJoin;

    return {
      id: row.id,
      employee_name: employeeJoin?.full_name ?? "Unknown",
      department_name: department?.name ?? "Unassigned",
      month: row.month,
      year: row.year,
      gross_salary: Number(row.gross_salary ?? 0),
      total_deductions: Number(row.total_deductions ?? 0),
      net_salary: Number(row.net_salary ?? 0),
      status: row.status,
      payment_date: row.payment_date,
    };
  });
}

export async function fetchMyPayslipsAction() {
  const profile = await getCurrentProfile();
  if (!profile?.employee_id) {
    return [];
  }

  const supabase = await createClient();
  const result = await supabase
    .from("payroll")
    .select("id, month, year, gross_salary, total_deductions, net_salary, status, payment_date")
    .eq("employee_id", profile.employee_id)
    .order("year", { ascending: false })
    .order("month", { ascending: false });

  return (result.data ?? []).map((row) => ({
    id: row.id,
    month: row.month,
    year: row.year,
    gross_salary: Number(row.gross_salary ?? 0),
    total_deductions: Number(row.total_deductions ?? 0),
    net_salary: Number(row.net_salary ?? 0),
    status: row.status,
    payment_date: row.payment_date,
  }));
}
