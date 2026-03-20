import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const redirectTo = requestUrl.searchParams.get("redirectTo") || "/dashboard";

  if (code) {
    const supabase = await createClient();
    await supabase.auth.exchangeCodeForSession(code);
  }

  const redirectUrl = new URL(redirectTo, requestUrl.origin);
  if (redirectUrl.origin !== requestUrl.origin) {
    return NextResponse.redirect(new URL("/dashboard", requestUrl.origin));
  }
  redirectUrl.searchParams.delete("code");

  return NextResponse.redirect(redirectUrl);
}
