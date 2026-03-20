"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2, LogIn } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginValues = z.infer<typeof loginSchema>;

function getSafeRedirectPath(rawRedirectTo: string | null) {
  if (!rawRedirectTo) return "/dashboard";

  try {
    const parsed = new URL(rawRedirectTo, window.location.origin);
    if (parsed.origin !== window.location.origin) {
      return "/dashboard";
    }

    parsed.searchParams.delete("code");
    const nextPath = `${parsed.pathname}${parsed.search}${parsed.hash}` || "/dashboard";
    if (nextPath === "/" || nextPath.startsWith("/login") || nextPath.startsWith("/register")) {
      return "/dashboard";
    }
    return nextPath;
  } catch {
    return "/dashboard";
  }
}

export default function LoginPage() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setErrorMessage(null);
    const supabase = createClient();

    const { error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    const redirectToParam = new URLSearchParams(window.location.search).get("redirectTo");
    const redirectTo = getSafeRedirectPath(redirectToParam);
    router.push(redirectTo);
    router.refresh();
  });

  const handleGoogleAuth = async () => {
    setErrorMessage(null);
    const supabase = createClient();
    const origin = typeof window !== "undefined" ? window.location.origin : process.env.NEXT_PUBLIC_APP_URL;

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${origin}/api/auth/callback`,
      },
    });

    if (error) {
      setErrorMessage(error.message);
    }
  };

  const isSubmitting = form.formState.isSubmitting;

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Login</h1>
        <p className="text-sm text-muted-foreground">Sign in to continue to your dashboard.</p>
      </div>

      {errorMessage ? (
        <Alert variant="destructive">
          <AlertTitle>Unable to sign in</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      {/* Quick Test Accounts */}
      <div className="space-y-2">
        <p className="text-xs text-muted-foreground text-center">Demo Accounts (For Testing):</p>
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              form.setValue("email", "employee@example.com");
              form.setValue("password", "password123");
            }}
            className="text-xs"
          >
            👤 Employee
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              form.setValue("email", "admin@example.com");
              form.setValue("password", "password123");
            }}
            className="text-xs"
          >
            🔑 Admin
          </Button>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={onSubmit} className="space-y-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input type="email" placeholder="name@company.com" autoComplete="email" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Password</FormLabel>
                <FormControl>
                  <Input type="password" placeholder="••••••••" autoComplete="current-password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : <LogIn className="size-4" />}
            {isSubmitting ? "Signing in..." : "Sign in"}
          </Button>
        </form>
      </Form>

      <Button type="button" variant="outline" className="w-full" onClick={handleGoogleAuth} disabled={isSubmitting}>
        Continue with Google
      </Button>

      <div className="flex items-center justify-between text-sm">
        <Link href="/forgot-password" className="text-primary hover:underline">
          Forgot password?
        </Link>
        <span className="text-muted-foreground">
          New here?{" "}
          <Link href="/register" className="text-primary hover:underline">
            Create account
          </Link>
        </span>
      </div>
    </section>
  );
}
