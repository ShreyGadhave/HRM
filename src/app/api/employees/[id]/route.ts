import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

type RouteContext = { params: Promise<{ id: string }> };

const employeePatchSchema = z.object({
  first_name: z.string().min(1).optional(),
  last_name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  department_id: z.string().uuid().optional(),
  designation_id: z.string().uuid().optional(),
  employment_type: z.string().optional(),
  status: z.string().optional(),
  date_of_joining: z.string().optional(),
  avatar_url: z.string().url().optional().or(z.literal("")),
});

export async function GET(_: Request, context: RouteContext) {
  const { id } = await context.params;
  const supabase = await createClient();
  const auth = await supabase.auth.getUser();
  if (!auth.data.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const response = await supabase
    .from("employees")
    .select("id, employee_number, first_name, last_name, full_name, email, avatar_url, department_id, designation_id, employment_type, status, date_of_joining, created_at")
    .eq("id", id)
    .maybeSingle();

  if (response.error) {
    return NextResponse.json({ error: response.error.message }, { status: 500 });
  }
  if (!response.data) {
    return NextResponse.json({ error: "Employee not found" }, { status: 404 });
  }

  return NextResponse.json({ data: response.data });
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const supabase = await createClient();
  const auth = await supabase.auth.getUser();
  if (!auth.data.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const json = await request.json().catch(() => null);
  const parsed = employeePatchSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid payload" }, { status: 400 });
  }

  const payload = {
    ...parsed.data,
    avatar_url: parsed.data.avatar_url === "" ? null : parsed.data.avatar_url,
  };

  const response = await supabase
    .from("employees")
    .update(payload)
    .eq("id", id)
    .select("id, employee_number, first_name, last_name, full_name, email, status")
    .maybeSingle();

  if (response.error) {
    return NextResponse.json({ error: response.error.message }, { status: 500 });
  }

  return NextResponse.json({ data: response.data });
}

export async function DELETE(_: Request, context: RouteContext) {
  const { id } = await context.params;
  const supabase = await createClient();
  const auth = await supabase.auth.getUser();
  if (!auth.data.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const response = await supabase
    .from("employees")
    .update({ status: "terminated", date_of_leaving: new Date().toISOString().slice(0, 10) })
    .eq("id", id);

  if (response.error) {
    return NextResponse.json({ error: response.error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
