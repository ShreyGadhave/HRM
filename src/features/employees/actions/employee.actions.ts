"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { employeeSchema, type EmployeeSchemaValues } from "@/features/employees/schemas/employee.schema";

type ActionResult = { success: boolean; message?: string };

function sanitize(value?: string) {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

function mapPayload(values: EmployeeSchemaValues) {
  return {
    first_name: values.first_name,
    last_name: values.last_name,
    email: values.email,
    personal_email: sanitize(values.personal_email),
    phone: sanitize(values.phone),
    date_of_birth: sanitize(values.date_of_birth),
    gender: sanitize(values.gender),
    nationality: sanitize(values.nationality),
    marital_status: sanitize(values.marital_status),
    department_id: values.department_id,
    designation_id: values.designation_id,
    reports_to: sanitize(values.reports_to),
    employment_type: values.employment_type,
    status: values.status,
    date_of_joining: values.date_of_joining,
    date_of_leaving: sanitize(values.date_of_leaving),
    branch: sanitize(values.branch),
    work_location: sanitize(values.work_location),
    notice_period_days: values.notice_period,
    base_salary: values.base_salary,
    currency: values.currency,
    bank_name: sanitize(values.bank_name),
    bank_account_number: sanitize(values.bank_account),
    bank_ifsc_code: sanitize(values.bank_ifsc),
    pan_number: sanitize(values.pan_number),
    emergency_contact_name: sanitize(values.emergency_name),
    emergency_contact_phone: sanitize(values.emergency_phone),
    emergency_contact_relation: sanitize(values.emergency_rel),
  };
}

export async function createEmployee(formData: EmployeeSchemaValues): Promise<ActionResult> {
  const parsed = employeeSchema.safeParse(formData);
  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const adminClient = createAdminClient();
  const payload = mapPayload(parsed.data);
  const { error } = await adminClient.from("employees").insert(payload);

  if (error) {
    return { success: false, message: error.message };
  }

  revalidatePath("/employees");
  redirect("/employees");
}

export async function updateEmployee(id: string, formData: EmployeeSchemaValues): Promise<ActionResult> {
  const parsed = employeeSchema.safeParse(formData);
  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const adminClient = createAdminClient();
  const payload = mapPayload(parsed.data);
  const { error } = await adminClient.from("employees").update(payload).eq("id", id);

  if (error) {
    return { success: false, message: error.message };
  }

  revalidatePath("/employees");
  revalidatePath(`/employees/${id}`);
  redirect(`/employees/${id}`);
}

export async function deleteEmployee(id: string): Promise<ActionResult> {
  const adminClient = createAdminClient();

  const { error } = await adminClient
    .from("employees")
    .update({ status: "terminated", date_of_leaving: new Date().toISOString().slice(0, 10) })
    .eq("id", id);

  if (error) {
    return { success: false, message: error.message };
  }

  revalidatePath("/employees");
  revalidatePath(`/employees/${id}`);
  return { success: true };
}

export async function updateEmployeeAvatar(id: string, url: string): Promise<ActionResult> {
  const adminClient = createAdminClient();
  const { error } = await adminClient.from("employees").update({ avatar_url: url }).eq("id", id);

  if (error) {
    return { success: false, message: error.message };
  }

  revalidatePath("/employees");
  revalidatePath(`/employees/${id}`);
  return { success: true };
}
