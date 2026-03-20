import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const departmentSchema = z.object({
  name: z.string().min(1),
  code: z.string().min(1).optional(),
  description: z.string().optional(),
  head_id: z.string().uuid().optional(),
});

export async function GET() {
  const supabase = await createClient();
  const auth = await supabase.auth.getUser();
  if (!auth.data.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const response = await supabase
    .from("departments")
    .select("id, name, code, description, head_id, sort_order, created_at")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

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
  const parsed = departmentSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid payload" }, { status: 400 });
  }

  const response = await supabase
    .from("departments")
    .insert(parsed.data)
    .select("id, name, code, description, head_id")
    .single();

  if (response.error) {
    return NextResponse.json({ error: response.error.message }, { status: 500 });
  }

  return NextResponse.json({ data: response.data }, { status: 201 });
}
