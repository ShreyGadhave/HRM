import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const leaveCreateSchema = z.object({
  employee_id: z.string().uuid(),
  leave_type: z.string().min(1),
  start_date: z.string().min(1),
  end_date: z.string().min(1),
  total_days: z.number().positive(),
  reason: z.string().min(1),
});

export async function GET() {
  const supabase = await createClient();
  const auth = await supabase.auth.getUser();
  if (!auth.data.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const response = await supabase
    .from("leave_requests")
    .select("id, employee_id, leave_type, start_date, end_date, total_days, reason, status, approved_by, approved_at, rejection_reason, created_at")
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
  const parsed = leaveCreateSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid payload" }, { status: 400 });
  }

  const response = await supabase
    .from("leave_requests")
    .insert({ ...parsed.data, status: "pending" })
    .select("id, employee_id, leave_type, start_date, end_date, total_days, status")
    .single();

  if (response.error) {
    return NextResponse.json({ error: response.error.message }, { status: 500 });
  }

  return NextResponse.json({ data: response.data }, { status: 201 });
}
