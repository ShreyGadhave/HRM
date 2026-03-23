"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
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

async function resolveDepartmentAndDesignationMaps(
  supabase: ReturnType<typeof createAdminClient>,
  rows: Array<{ department_id: string | null; designation_id: string | null }>,
) {
  const departmentIds = Array.from(new Set(rows.map((row) => row.department_id).filter((value): value is string => Boolean(value))));
  const designationIds = Array.from(new Set(rows.map((row) => row.designation_id).filter((value): value is string => Boolean(value))));

  const [departmentsResult, designationsResult] = await Promise.all([
    departmentIds.length
      ? supabase.from("departments").select("id, name").in("id", departmentIds)
      : Promise.resolve({ data: [] as Array<{ id: string; name: string | null }>, error: null }),
    designationIds.length
      ? supabase.from("designations").select("id, title").in("id", designationIds)
      : Promise.resolve({ data: [] as Array<{ id: string; title: string | null }>, error: null }),
  ]);

  if (departmentsResult.error) {
    throw new Error(departmentsResult.error.message);
  }
  if (designationsResult.error) {
    throw new Error(designationsResult.error.message);
  }

  const departmentMap = new Map((departmentsResult.data ?? []).map((item) => [item.id, item.name ?? "Unassigned"]));
  const designationMap = new Map((designationsResult.data ?? []).map((item) => [item.id, item.title ?? "Unassigned"]));

  return { departmentMap, designationMap };
}

async function ensureAdminAccess() {
  const supabase = await createClient();
  const auth = await supabase.auth.getUser();
  const userId = auth.data.user?.id;

  if (!userId) {
    return false;
  }

  const profile = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
  return profile.data?.role === "admin";
}

export async function getEmployeeFormOptionsAction(): Promise<EmployeeFormOptions> {
  const hasAccess = await ensureAdminAccess();
  if (!hasAccess) {
    throw new Error("Not authorized");
  }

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
  const hasAccess = await ensureAdminAccess();
  if (!hasAccess) {
    throw new Error("Not authorized");
  }

  const parsed = employeeListQuerySchema.safeParse(input);
  const query = parsed.success ? parsed.data : employeeListQuerySchema.parse({});
  const supabase = createAdminClient();

  let countQuery = supabase.from("employees").select("id", { count: "exact", head: true });
  let totalAllQuery = supabase.from("employees").select("id", { count: "exact", head: true });
  let dataQuery = supabase
    .from("employees")
    .select("id, employee_number, full_name, email, avatar_url, department_id, designation_id, employment_type, status, date_of_joining")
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

  if (countResult.error) {
    throw new Error(countResult.error.message);
  }
  if (totalAllResult.error) {
    throw new Error(totalAllResult.error.message);
  }
  if (rowsResult.error) {
    throw new Error(rowsResult.error.message);
  }

  const { departmentMap, designationMap } = await resolveDepartmentAndDesignationMaps(supabase, rowsResult.data ?? []);

  const rows: EmployeeListItem[] = (rowsResult.data ?? []).map((row) => {
    return {
      id: row.id,
      employee_number: row.employee_number,
      full_name: row.full_name ?? "Unknown",
      email: row.email,
      avatar_url: row.avatar_url,
      department_id: row.department_id,
      designation_id: row.designation_id,
      department_name: row.department_id ? (departmentMap.get(row.department_id) ?? "Unassigned") : "Unassigned",
      designation_title: row.designation_id ? (designationMap.get(row.designation_id) ?? "Unassigned") : "Unassigned",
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
  const hasAccess = await ensureAdminAccess();
  if (!hasAccess) {
    throw new Error("Not authorized");
  }

  const parsed = employeeListQuerySchema.omit({ page: true, pageSize: true }).safeParse(input);
  const query = parsed.success
    ? parsed.data
    : employeeListQuerySchema.omit({ page: true, pageSize: true }).parse({});

  const supabase = createAdminClient();
  let dataQuery = supabase
    .from("employees")
    .select("id, employee_number, full_name, email, avatar_url, department_id, designation_id, employment_type, status, date_of_joining")
    .order(query.sortBy, { ascending: query.sortDir === "asc" });

  if (query.q) {
    const searchFilter = `full_name.ilike.%${query.q}%,email.ilike.%${query.q}%,employee_number.ilike.%${query.q}%`;
    dataQuery = dataQuery.or(searchFilter);
  }
  if (query.department) {
    dataQuery = dataQuery.eq("department_id", query.department);
  }
  if (query.designation) {
    dataQuery = dataQuery.eq("designation_id", query.designation);
  }
  if (query.status) {
    dataQuery = dataQuery.eq("status", query.status);
  }
  if (query.employmentType) {
    dataQuery = dataQuery.eq("employment_type", query.employmentType);
  }
  if (query.from) {
    dataQuery = dataQuery.gte("date_of_joining", query.from);
  }
  if (query.to) {
    dataQuery = dataQuery.lte("date_of_joining", query.to);
  }

  const rowsResult = await dataQuery;
  if (rowsResult.error) {
    throw new Error(rowsResult.error.message);
  }

  const { departmentMap, designationMap } = await resolveDepartmentAndDesignationMaps(supabase, rowsResult.data ?? []);

  const rows: EmployeeListItem[] = (rowsResult.data ?? []).map((row) => {
    return {
      id: row.id,
      employee_number: row.employee_number,
      full_name: row.full_name ?? "Unknown",
      email: row.email,
      avatar_url: row.avatar_url,
      department_id: row.department_id,
      designation_id: row.designation_id,
      department_name: row.department_id ? (departmentMap.get(row.department_id) ?? "Unassigned") : "Unassigned",
      designation_title: row.designation_id ? (designationMap.get(row.designation_id) ?? "Unassigned") : "Unassigned",
      employment_type: row.employment_type,
      status: row.status,
      date_of_joining: row.date_of_joining,
    };
  });

  const header = ["Employee Number", "Name", "Email", "Department", "Designation", "Employment Type", "Status", "Date of Joining"];
  const csvRows = rows.map((row) => [
    row.employee_number,
    row.full_name,
    row.email,
    row.department_name,
    row.designation_title,
    row.employment_type,
    row.status,
    row.date_of_joining,
  ]);

  return [header, ...csvRows]
    .map((line) => line.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(","))
    .join("\n");
}

export async function createEmployeeAction(values: EmployeeSchema): Promise<EmployeeMutationResult> {
  const hasAccess = await ensureAdminAccess();
  if (!hasAccess) {
    return { success: false, message: "Not authorized" };
  }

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
  const hasAccess = await ensureAdminAccess();
  if (!hasAccess) {
    return { success: false, message: "Not authorized" };
  }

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
  const hasAccess = await ensureAdminAccess();
  if (!hasAccess) {
    return { success: false, message: "Not authorized" };
  }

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
  const hasAccess = await ensureAdminAccess();
  if (!hasAccess) {
    return { success: false, message: "Not authorized" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("employees").delete().eq("id", id);

  if (error) {
    return { success: false, message: error.message };
  }

  revalidatePath("/employees");
  return { success: true, id };
}
