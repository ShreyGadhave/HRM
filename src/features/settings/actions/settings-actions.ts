"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type ActionResult = { success: boolean; message?: string };

const HR_ROLES = ["admin"];

async function getCurrentProfile() {
  const supabase = await createClient();
  const auth = await supabase.auth.getUser();
  const userId = auth.data.user?.id;
  if (!userId) return null;
  const profile = await supabase.from("profiles").select("id, role, employee_id").eq("id", userId).maybeSingle();
  return profile.data;
}

async function ensureHrAccess() {
  const profile = await getCurrentProfile();
  if (!profile?.role || !HR_ROLES.includes(profile.role)) return null;
  return profile;
}

export async function getCurrentProfileAction() {
  return getCurrentProfile();
}

export async function fetchSettingsDataAction() {
  const access = await ensureHrAccess();
  if (!access) {
    return { success: false, message: "Not authorized" };
  }

  const supabase = await createClient();
  const [
    company,
    departments,
    designations,
    employees,
    leavePolicy,
    salaryComponents,
    profiles,
  ] = await Promise.all([
    supabase.from("company_settings").select("id, company_name, logo_url, address, industry, timezone, currency").limit(1).maybeSingle(),
    supabase
      .from("departments")
      .select("id, name, description, head_id, sort_order")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("designations")
      .select("id, title, department_id, description, is_active")
      .order("title", { ascending: true }),
    supabase.from("employees").select("id, full_name, department_id").order("full_name", { ascending: true }),
    supabase.from("leave_policies").select("id, name, annual_leaves, sick_leaves, casual_leaves, maternity_leaves, paternity_leaves, is_active").order("created_at", { ascending: true }).limit(1).maybeSingle(),
    supabase.from("salary_components").select("id, name, type, is_tax_applicable, is_active, description").order("name", { ascending: true }),
    supabase.from("profiles").select("id, email, full_name, role").order("created_at", { ascending: true }),
  ]);

  return {
    success: true,
    data: {
      company: company.data,
      departments: departments.data ?? [],
      designations: designations.data ?? [],
      employees: employees.data ?? [],
      leavePolicy: leavePolicy.data,
      salaryComponents: salaryComponents.data ?? [],
      profiles: profiles.data ?? [],
    },
  };
}

export async function updateCompanyInfoAction(input: {
  company_name: string;
  logo_url?: string;
  address?: string;
  industry?: string;
  timezone?: string;
  currency?: string;
}): Promise<ActionResult> {
  const access = await ensureHrAccess();
  if (!access) return { success: false, message: "Not authorized" };

  const supabase = await createClient();
  const existing = await supabase.from("company_settings").select("id").limit(1).maybeSingle();

  const payload = {
    company_name: input.company_name,
    logo_url: input.logo_url?.trim() || null,
    address: input.address?.trim() || null,
    industry: input.industry?.trim() || null,
    timezone: input.timezone?.trim() || "Asia/Kolkata",
    currency: input.currency?.trim() || "INR",
  };

  const result = existing.data?.id
    ? await supabase.from("company_settings").update(payload).eq("id", existing.data.id)
    : await supabase.from("company_settings").insert(payload);

  if (result.error) return { success: false, message: result.error.message };
  revalidatePath("/settings");
  return { success: true };
}

export async function upsertDepartmentAction(input: {
  id?: string;
  name: string;
  description?: string;
  head_id?: string;
}): Promise<ActionResult> {
  const access = await ensureHrAccess();
  if (!access) return { success: false, message: "Not authorized" };

  const supabase = await createClient();
  const payload = {
    name: input.name.trim(),
    description: input.description?.trim() || null,
    head_id: input.head_id || null,
  };

  const result = input.id
    ? await supabase.from("departments").update(payload).eq("id", input.id)
    : await supabase.from("departments").insert(payload);

  if (result.error) return { success: false, message: result.error.message };
  revalidatePath("/settings");
  revalidatePath("/departments");
  return { success: true };
}

export async function deleteDepartmentAction(id: string): Promise<ActionResult> {
  const access = await ensureHrAccess();
  if (!access) return { success: false, message: "Not authorized" };
  const supabase = await createClient();
  const result = await supabase.from("departments").delete().eq("id", id);
  if (result.error) return { success: false, message: result.error.message };
  revalidatePath("/settings");
  revalidatePath("/departments");
  return { success: true };
}

export async function reorderDepartmentsAction(ids: string[]): Promise<ActionResult> {
  const access = await ensureHrAccess();
  if (!access) return { success: false, message: "Not authorized" };
  const supabase = await createClient();

  for (let index = 0; index < ids.length; index += 1) {
    const id = ids[index];
    const update = await supabase.from("departments").update({ sort_order: index + 1 }).eq("id", id);
    if (update.error) return { success: false, message: update.error.message };
  }

  revalidatePath("/settings");
  return { success: true };
}

export async function upsertDesignationAction(input: {
  id?: string;
  title: string;
  department_id?: string;
  description?: string;
  is_active?: boolean;
}): Promise<ActionResult> {
  const access = await ensureHrAccess();
  if (!access) return { success: false, message: "Not authorized" };
  const supabase = await createClient();

  const payload = {
    title: input.title.trim(),
    department_id: input.department_id || null,
    description: input.description?.trim() || null,
    is_active: input.is_active ?? true,
  };

  const result = input.id
    ? await supabase.from("designations").update(payload).eq("id", input.id)
    : await supabase.from("designations").insert(payload);

  if (result.error) return { success: false, message: result.error.message };
  revalidatePath("/settings");
  return { success: true };
}

export async function deleteDesignationAction(id: string): Promise<ActionResult> {
  const access = await ensureHrAccess();
  if (!access) return { success: false, message: "Not authorized" };
  const supabase = await createClient();
  const result = await supabase.from("designations").delete().eq("id", id);
  if (result.error) return { success: false, message: result.error.message };
  revalidatePath("/settings");
  return { success: true };
}

export async function updateLeavePolicyAction(input: {
  annual_leaves: number;
  sick_leaves: number;
  casual_leaves: number;
  maternity_leaves: number;
  paternity_leaves: number;
}): Promise<ActionResult> {
  const access = await ensureHrAccess();
  if (!access) return { success: false, message: "Not authorized" };

  const supabase = await createClient();
  const existing = await supabase.from("leave_policies").select("id").order("created_at", { ascending: true }).limit(1).maybeSingle();

  const payload = {
    name: "Default Policy",
    annual_leaves: Math.max(0, Math.trunc(input.annual_leaves)),
    sick_leaves: Math.max(0, Math.trunc(input.sick_leaves)),
    casual_leaves: Math.max(0, Math.trunc(input.casual_leaves)),
    maternity_leaves: Math.max(0, Math.trunc(input.maternity_leaves)),
    paternity_leaves: Math.max(0, Math.trunc(input.paternity_leaves)),
    is_active: true,
  };

  const result = existing.data?.id
    ? await supabase.from("leave_policies").update(payload).eq("id", existing.data.id)
    : await supabase.from("leave_policies").insert(payload);

  if (result.error) return { success: false, message: result.error.message };
  revalidatePath("/settings");
  return { success: true };
}

export async function applyLeavePolicyToAllAction(): Promise<ActionResult> {
  const access = await ensureHrAccess();
  if (!access) return { success: false, message: "Not authorized" };

  const supabase = await createClient();
  const [policyResult, employeesResult] = await Promise.all([
    supabase.from("leave_policies").select("annual_leaves, sick_leaves, casual_leaves, maternity_leaves, paternity_leaves").order("created_at", { ascending: true }).limit(1).maybeSingle(),
    supabase.from("employees").select("id").eq("status", "active"),
  ]);

  if (!policyResult.data) {
    return { success: false, message: "Leave policy not found" };
  }

  const year = new Date().getFullYear();
  const records: Array<{ employee_id: string; leave_type: string; year: number; allocated: number; used: number; pending: number }> = [];

  for (const employee of employeesResult.data ?? []) {
    records.push(
      { employee_id: employee.id, leave_type: "annual", year, allocated: policyResult.data.annual_leaves, used: 0, pending: 0 },
      { employee_id: employee.id, leave_type: "sick", year, allocated: policyResult.data.sick_leaves, used: 0, pending: 0 },
      { employee_id: employee.id, leave_type: "casual", year, allocated: policyResult.data.casual_leaves, used: 0, pending: 0 },
      { employee_id: employee.id, leave_type: "maternity", year, allocated: policyResult.data.maternity_leaves, used: 0, pending: 0 },
      { employee_id: employee.id, leave_type: "paternity", year, allocated: policyResult.data.paternity_leaves, used: 0, pending: 0 },
    );
  }

  const result = await supabase.from("leave_balances").upsert(records, { onConflict: "employee_id,leave_type,year" });
  if (result.error) return { success: false, message: result.error.message };
  revalidatePath("/settings");
  return { success: true };
}

export async function upsertSalaryComponentAction(input: {
  id?: string;
  name: string;
  type: "earning" | "deduction";
  is_tax_applicable: boolean;
  is_active: boolean;
  description?: string;
}): Promise<ActionResult> {
  const access = await ensureHrAccess();
  if (!access) return { success: false, message: "Not authorized" };
  const supabase = await createClient();

  const payload = {
    name: input.name.trim(),
    type: input.type,
    is_tax_applicable: input.is_tax_applicable,
    is_active: input.is_active,
    description: input.description?.trim() || null,
  };

  const result = input.id
    ? await supabase.from("salary_components").update(payload).eq("id", input.id)
    : await supabase.from("salary_components").insert(payload);

  if (result.error) return { success: false, message: result.error.message };
  revalidatePath("/settings");
  return { success: true };
}

export async function deleteSalaryComponentAction(id: string): Promise<ActionResult> {
  const access = await ensureHrAccess();
  if (!access) return { success: false, message: "Not authorized" };
  const supabase = await createClient();
  const result = await supabase.from("salary_components").delete().eq("id", id);
  if (result.error) return { success: false, message: result.error.message };
  revalidatePath("/settings");
  return { success: true };
}

export async function updateUserRoleAction(userId: string, role: "employee" | "admin"): Promise<ActionResult> {
  const access = await ensureHrAccess();
  if (!access || access.role !== "admin") return { success: false, message: "Not authorized" };

  const admin = createAdminClient();
  const result = await admin.from("profiles").update({ role }).eq("id", userId);
  if (result.error) return { success: false, message: result.error.message };

  revalidatePath("/settings");
  return { success: true };
}
