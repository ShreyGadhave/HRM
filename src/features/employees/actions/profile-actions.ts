"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type ActionResult = { success: boolean; message?: string };

export async function getCurrentUserProfileAction() {
  const supabase = await createClient();
  const auth = await supabase.auth.getUser();
  const userId = auth.data.user?.id;
  
  if (!userId) return null;
  
  const profile = await supabase
    .from("profiles")
    .select("id, email, full_name, avatar_url, role")
    .eq("id", userId)
    .maybeSingle();
  
  return profile.data;
}

export async function updateUserProfileAction(
  data: {
    full_name?: string;
    avatar_url?: string;
  }
): Promise<ActionResult> {
  const supabase = await createClient();
  const auth = await supabase.auth.getUser();
  const userId = auth.data.user?.id;

  if (!userId) {
    return { success: false, message: "Not authenticated" };
  }

  const updates: Record<string, any> = {};
  if (data.full_name) updates.full_name = data.full_name;
  if (data.avatar_url) updates.avatar_url = data.avatar_url;

  if (Object.keys(updates).length === 0) {
    return { success: true, message: "No changes" };
  }

  const result = await supabase
    .from("profiles")
    .update(updates)
    .eq("id", userId);

  if (result.error) {
    return { success: false, message: result.error.message };
  }

  revalidatePath("/profile");
  return { success: true, message: "Profile updated successfully" };
}
