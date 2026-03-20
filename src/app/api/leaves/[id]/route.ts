import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

type RouteContext = { params: Promise<{ id: string }> };

const decisionSchema = z.object({
  action: z.enum(["approve", "reject", "cancel"]),
  reason: z.string().optional(),
});

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const supabase = await createClient();
  const auth = await supabase.auth.getUser();

  if (!auth.data.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const json = await request.json().catch(() => null);
  const parsed = decisionSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid payload" }, { status: 400 });
  }

  if (parsed.data.action === "approve") {
    const response = await supabase
      .from("leave_requests")
      .update({ status: "approved", approved_by: auth.data.user.id, approved_at: new Date().toISOString(), rejection_reason: null })
      .eq("id", id)
      .select("id, status")
      .single();

    if (response.error) {
      return NextResponse.json({ error: response.error.message }, { status: 500 });
    }

    return NextResponse.json({ data: response.data });
  }

  if (parsed.data.action === "reject") {
    const response = await supabase
      .from("leave_requests")
      .update({ status: "rejected", approved_by: auth.data.user.id, approved_at: new Date().toISOString(), rejection_reason: parsed.data.reason ?? null })
      .eq("id", id)
      .select("id, status, rejection_reason")
      .single();

    if (response.error) {
      return NextResponse.json({ error: response.error.message }, { status: 500 });
    }

    return NextResponse.json({ data: response.data });
  }

  const response = await supabase
    .from("leave_requests")
    .update({ status: "cancelled", rejection_reason: parsed.data.reason ?? null })
    .eq("id", id)
    .select("id, status")
    .single();

  if (response.error) {
    return NextResponse.json({ error: response.error.message }, { status: 500 });
  }

  return NextResponse.json({ data: response.data });
}
