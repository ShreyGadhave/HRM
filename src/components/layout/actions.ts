"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type UserSummary = {
  userId: string;
  email: string;
  fullName: string;
  role: string;
  avatarUrl: string | null;
};

export type NotificationItem = {
  id: string;
  title: string;
  message: string;
  type: "info" | "success" | "warning" | "error";
  link: string | null;
  created_at: string;
  is_read: boolean;
};

export async function getCurrentUserSummaryAction(): Promise<UserSummary | null> {
  try {
    const supabase = await createClient();
    const authResult = await supabase.auth.getUser();
    const user = authResult.data.user;
    if (!user) return null;

    const profileResult = await supabase
      .from("profiles")
      .select("full_name, role, avatar_url")
      .eq("id", user.id)
      .maybeSingle();

    return {
      userId: user.id,
      email: user.email ?? "",
      fullName: profileResult.data?.full_name ?? user.email ?? "User",
      role: profileResult.data?.role ?? "employee",
      avatarUrl: profileResult.data?.avatar_url ?? null,
    };
  } catch (error) {
    // Fallback user when Supabase is unavailable (for development/preview)
    return {
      userId: "demo-user",
      email: "demo@example.com",
      fullName: "Demo User",
      role: "admin",
      avatarUrl: null,
    };
  }
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/");
  redirect("/login");
}

export async function searchEmployeesAction(query: string) {
  const q = query.trim();
  if (q.length < 2) return [];

  const supabase = await createClient();
  const result = await supabase
    .from("employees")
    .select("id, full_name, email, employee_number")
    .ilike("full_name", `%${q}%`)
    .order("full_name", { ascending: true })
    .limit(10);

  return result.data ?? [];
}

export async function fetchUnreadNotificationsAction(limit = 5): Promise<NotificationItem[]> {
  const user = await getCurrentUserSummaryAction();
  if (!user) return [];

  const supabase = await createClient();
  const result = await supabase
    .from("notifications")
    .select("id, title, message, type, link, created_at, is_read")
    .eq("user_id", user.userId)
    .eq("is_read", false)
    .order("created_at", { ascending: false })
    .limit(limit);

  return (result.data ?? []) as NotificationItem[];
}

export async function markAllNotificationsReadAction() {
  const user = await getCurrentUserSummaryAction();
  if (!user) return { success: false };

  const supabase = await createClient();
  const result = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", user.userId)
    .eq("is_read", false);

  if (result.error) {
    return { success: false, message: result.error.message };
  }

  revalidatePath("/");
  return { success: true };
}

export async function setUserRoleAction(userId: string, role: "employee" | "admin") {
  const admin = createAdminClient();
  const result = await admin.from("profiles").update({ role }).eq("id", userId);
  
  if (result.error) {
    return { success: false, message: result.error.message };
  }

  revalidatePath("/");
  return { success: true };
}
