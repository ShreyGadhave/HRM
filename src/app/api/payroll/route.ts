import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const payrollCreateSchema = z.object({
  employee_id: z.string().uuid(),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2000),
  gross_salary: z.number().nonnegative(),
  total_deductions: z.number().nonnegative(),
  net_salary: z.number().nonnegative(),
  status: z.string().default("draft"),
});

export async function GET() {
  const supabase = await createClient();
  const auth = await supabase.auth.getUser();
  if (!auth.data.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const response = await supabase
    .from("payroll")
    .select("id, employee_id, month, year, gross_salary, total_deductions, net_salary, status, created_at")
    .order("year", { ascending: false })
    .order("month", { ascending: false });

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
  const parsed = payrollCreateSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid payload" }, { status: 400 });
  }

  const response = await supabase
    .from("payroll")
    .upsert(parsed.data, { onConflict: "employee_id,month,year" })
    .select("id, employee_id, month, year, gross_salary, total_deductions, net_salary, status")
    .single();

  if (response.error) {
    return NextResponse.json({ error: response.error.message }, { status: 500 });
  }

  return NextResponse.json({ data: response.data });
}
