import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const attendanceSchema = z.object({
  employee_id: z.string().uuid(),
  date: z.string().min(1),
  status: z.enum(["present", "absent", "leave", "wfh", "late"]),
  check_in: z.string().optional(),
  check_out: z.string().optional(),
});

export async function GET() {
  const supabase = await createClient();
  const auth = await supabase.auth.getUser();
  if (!auth.data.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const response = await supabase
    .from("attendance")
    .select("id, employee_id, date, status, check_in, check_out, created_at")
    .order("date", { ascending: false });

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
  const parsed = attendanceSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid payload" }, { status: 400 });
  }

  const response = await supabase
    .from("attendance")
    .upsert(parsed.data, { onConflict: "employee_id,date" })
    .select("id, employee_id, date, status, check_in, check_out")
    .single();

  if (response.error) {
    return NextResponse.json({ error: response.error.message }, { status: 500 });
  }

  return NextResponse.json({ data: response.data });
}
