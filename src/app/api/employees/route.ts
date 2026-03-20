import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const employeeCreateSchema = z.object({
  first_name: z.string().min(1),
  last_name: z.string().min(1),
  email: z.string().email(),
  department_id: z.string().uuid(),
  designation_id: z.string().uuid(),
  employment_type: z.string().min(1),
  status: z.string().default("active"),
  date_of_joining: z.string().min(1),
});

export async function GET() {
  const supabase = await createClient();
  const auth = await supabase.auth.getUser();
  if (!auth.data.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const response = await supabase
    .from("employees")
    .select("id, employee_number, first_name, last_name, full_name, email, avatar_url, department_id, designation_id, employment_type, status, date_of_joining, created_at")
    .order("created_at", { ascending: false });

  if (response.error) {
    return NextResponse.json({ error: response.error.message }, { status: 500 });
  }

  return NextResponse.json({ data: response.data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const auth = await supabase.auth.getUser();
  if (!auth.data.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const json = await request.json().catch(() => null);
  const parsed = employeeCreateSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid payload" }, { status: 400 });
  }

  const insertResponse = await supabase
    .from("employees")
    .insert(parsed.data)
    .select("id, employee_number, first_name, last_name, full_name, email, status")
    .single();

  if (insertResponse.error) {
    return NextResponse.json({ error: insertResponse.error.message }, { status: 500 });
  }

  return NextResponse.json({ data: insertResponse.data }, { status: 201 });
}
