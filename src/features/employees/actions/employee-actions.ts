"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { employeeListQuerySchema, employeeSchema, type EmployeeSchema } from "@/features/employees/schemas/employee-schema";
import type {
  EmployeeFormOptions,
  EmployeeListFilters,
  EmployeeListItem,
  EmployeeListResult,
  EmployeeMutationResult,
} from "@/features/employees/types/employee.types";

type DepartmentJoin = { name: string | null } | Array<{ name: string | null }> | null;
type DesignationJoin = { title: string | null } | Array<{ title: string | null }> | null;

function asObject<T>(value: T | T[] | null | undefined): T | null {
  if (!value) {
    return null;
  }
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function sanitizeOptional(value?: string) {
  if (!value) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length ? trimmed : null;
}

function buildEmployeePayload(values: EmployeeSchema) {
  return {
    first_name: values.first_name,
    last_name: values.last_name,
    email: values.email,
    personal_email: sanitizeOptional(values.personal_email),
    phone: values.phone,
    date_of_birth: sanitizeOptional(values.date_of_birth),
    gender: sanitizeOptional(values.gender),
    nationality: sanitizeOptional(values.nationality),
    marital_status: sanitizeOptional(values.marital_status),
    avatar_url: sanitizeOptional(values.avatar_url),
    department_id: values.department_id,
    designation_id: values.designation_id,
    reports_to: sanitizeOptional(values.reports_to),
    employment_type: values.employment_type,
    status: values.status,
    date_of_joining: values.date_of_joining,
    date_of_leaving: sanitizeOptional(values.date_of_leaving),
    branch: sanitizeOptional(values.branch),
    work_location: sanitizeOptional(values.work_location),
    notice_period_days: values.notice_period_days ?? 30,
    base_salary: values.base_salary ?? null,
    currency: values.currency,
    bank_name: sanitizeOptional(values.bank_name),
    bank_account_number: sanitizeOptional(values.bank_account_number),
    bank_ifsc_code: sanitizeOptional(values.bank_ifsc_code),
    pan_number: sanitizeOptional(values.pan_number),
    emergency_contact_name: sanitizeOptional(values.emergency_contact_name),
    emergency_contact_phone: sanitizeOptional(values.emergency_contact_phone),
    emergency_contact_relation: sanitizeOptional(values.emergency_contact_relation),
    resume_url: sanitizeOptional(values.resume_url),
    offer_letter_url: sanitizeOptional(values.offer_letter_url),
  };
}

export async function getEmployeeFormOptionsAction(): Promise<EmployeeFormOptions> {
  const supabase = await createClient();

  const [departments, designations, employees] = await Promise.all([
    supabase.from("departments").select("id, name").order("name", { ascending: true }),
    supabase.from("designations").select("id, title, department_id").order("title", { ascending: true }),
    supabase.from("employees").select("id, full_name").eq("status", "active").order("full_name", { ascending: true }),
  ]);

  return {
    departments: (departments.data ?? []).map((item) => ({ id: item.id, label: item.name })),
    designations: (designations.data ?? []).map((item) => ({ id: item.id, label: item.title, department_id: item.department_id })),
    reportsToEmployees: (employees.data ?? []).map((item) => ({ id: item.id, label: item.full_name ?? "Unknown" })),
  };
}

export async function fetchEmployeesAction(input: Partial<EmployeeListFilters>): Promise<EmployeeListResult> {
  const parsed = employeeListQuerySchema.safeParse(input);
  const query = parsed.success ? parsed.data : employeeListQuerySchema.parse({});
  const supabase = await createClient();

  let countQuery = supabase.from("employees").select("id", { count: "exact", head: true });
  let totalAllQuery = supabase.from("employees").select("id", { count: "exact", head: true });
  let dataQuery = supabase
    .from("employees")
    .select("id, employee_number, full_name, email, avatar_url, department_id, designation_id, employment_type, status, date_of_joining, departments(name), designations(title)")
    .order(query.sortBy, { ascending: query.sortDir === "asc" });

  if (query.q) {
    const searchFilter = `full_name.ilike.%${query.q}%,email.ilike.%${query.q}%,employee_number.ilike.%${query.q}%`;
    countQuery = countQuery.or(searchFilter);
    dataQuery = dataQuery.or(searchFilter);
  }
  if (query.department) {
    countQuery = countQuery.eq("department_id", query.department);
    dataQuery = dataQuery.eq("department_id", query.department);
  }
  if (query.designation) {
    countQuery = countQuery.eq("designation_id", query.designation);
    dataQuery = dataQuery.eq("designation_id", query.designation);
  }
  if (query.status) {
    countQuery = countQuery.eq("status", query.status);
    dataQuery = dataQuery.eq("status", query.status);
  }
  if (query.employmentType) {
    countQuery = countQuery.eq("employment_type", query.employmentType);
    dataQuery = dataQuery.eq("employment_type", query.employmentType);
  }
  if (query.from) {
    countQuery = countQuery.gte("date_of_joining", query.from);
    dataQuery = dataQuery.gte("date_of_joining", query.from);
  }
  if (query.to) {
    countQuery = countQuery.lte("date_of_joining", query.to);
    dataQuery = dataQuery.lte("date_of_joining", query.to);
  }

  const from = (query.page - 1) * query.pageSize;
  const to = from + query.pageSize - 1;

  const [countResult, totalAllResult, rowsResult] = await Promise.all([countQuery, totalAllQuery, dataQuery.range(from, to)]);

  const rows: EmployeeListItem[] = (rowsResult.data ?? []).map((row) => {
    const department = asObject<{ name: string | null }>(row.departments as DepartmentJoin);
    const designation = asObject<{ title: string | null }>(row.designations as DesignationJoin);

    return {
      id: row.id,
      employee_number: row.employee_number,
      full_name: row.full_name ?? "Unknown",
      email: row.email,
      avatar_url: row.avatar_url,
      department_id: row.department_id,
      designation_id: row.designation_id,
      department_name: department?.name ?? "Unassigned",
      designation_title: designation?.title ?? "Unassigned",
      employment_type: row.employment_type,
      status: row.status,
      date_of_joining: row.date_of_joining,
    };
  });

  return {
    rows,
    total: countResult.count ?? 0,
    totalAll: totalAllResult.count ?? 0,
    page: query.page,
    pageSize: query.pageSize,
  };
}

export async function exportEmployeesCsvAction(input: Partial<EmployeeListFilters>): Promise<string> {
  const parsed = employeeListQuerySchema.safeParse({ ...input, page: 1, pageSize: 10000 });
  const query = parsed.success ? parsed.data : employeeListQuerySchema.parse({ page: 1, pageSize: 10000 });
  const result = await fetchEmployeesAction(query);

  const header = ["Employee Number", "Name", "Email", "Department", "Designation", "Employment Type", "Status", "Date of Joining"];
  const rows = result.rows.map((row) => [
    row.employee_number,
    row.full_name,
    row.email,
    row.department_name,
    row.designation_title,
    row.employment_type,
    row.status,
    row.date_of_joining,
  ]);

  return [header, ...rows]
    .map((line) => line.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(","))
    .join("\n");
}

export async function createEmployeeAction(values: EmployeeSchema): Promise<EmployeeMutationResult> {
  const parsed = employeeSchema.safeParse(values);
  if (!parsed.success) {
    return {
      success: false,
      message: "Validation failed",
      fieldErrors: Object.fromEntries(
        Object.entries(parsed.error.flatten().fieldErrors)
          .filter(([, messages]) => messages?.length)
          .map(([key, messages]) => [key, messages?.[0] ?? "Invalid value"]),
      ),
    };
  }

  const supabase = await createClient();
  const payload = buildEmployeePayload(parsed.data);
  const { data, error } = await supabase.from("employees").insert(payload).select("id").single();

  if (error) {
    return { success: false, message: error.message };
  }

  revalidatePath("/employees");
  if (data?.id) {
    revalidatePath(`/employees/${data.id}`);
  }

  return { success: true, id: data?.id };
}

export async function updateEmployeeAction(id: string, values: EmployeeSchema): Promise<EmployeeMutationResult> {
  const parsed = employeeSchema.safeParse(values);
  if (!parsed.success) {
    return {
      success: false,
      message: "Validation failed",
      fieldErrors: Object.fromEntries(
        Object.entries(parsed.error.flatten().fieldErrors)
          .filter(([, messages]) => messages?.length)
          .map(([key, messages]) => [key, messages?.[0] ?? "Invalid value"]),
      ),
    };
  }

  const supabase = await createClient();
  const payload = buildEmployeePayload(parsed.data);
  const { error } = await supabase.from("employees").update(payload).eq("id", id);

  if (error) {
    return { success: false, message: error.message };
  }

  revalidatePath("/employees");
  revalidatePath(`/employees/${id}`);
  return { success: true, id };
}

export async function changeEmployeeStatusAction(id: string, status: string): Promise<EmployeeMutationResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("employees").update({ status }).eq("id", id);

  if (error) {
    return { success: false, message: error.message };
  }

  revalidatePath("/employees");
  revalidatePath(`/employees/${id}`);
  return { success: true, id };
}

export async function deleteEmployeeAction(id: string): Promise<EmployeeMutationResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("employees").delete().eq("id", id);

  if (error) {
    return { success: false, message: error.message };
  }

  revalidatePath("/employees");
  return { success: true, id };
}
