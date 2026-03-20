import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

const DASHBOARD_ROUTES = [
  "/",
  "/dashboard",
  "/employees",
  "/departments",
  "/attendance",
  "/leaves",
  "/payroll",
  "/recruitment",
  "/performance",
  "/settings",
];

function isProtectedRoute(pathname: string) {
  return DASHBOARD_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

export async function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;

  const authCode = searchParams.get("code");
  if (authCode && pathname !== "/api/auth/callback") {
    const callbackUrl = new URL("/api/auth/callback", request.url);
    callbackUrl.searchParams.set("code", authCode);

    const redirectParams = new URLSearchParams(searchParams);
    redirectParams.delete("code");
    const redirectSearch = redirectParams.toString();
    const redirectTo = `${pathname}${redirectSearch ? `?${redirectSearch}` : ""}`;

    callbackUrl.searchParams.set("redirectTo", redirectTo || "/");
    return NextResponse.redirect(callbackUrl);
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isAuthPage = pathname === "/login" || pathname === "/register";

  if (!user && isProtectedRoute(pathname)) {
    const url = new URL("/login", request.url);
    const redirectTo = `${pathname}${search}`;
    if (redirectTo !== "/") {
      url.searchParams.set("redirectTo", redirectTo);
    }
    return NextResponse.redirect(url);
  }

  if (user && isAuthPage) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
