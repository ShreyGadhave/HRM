import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-3xl font-semibold">404</h1>
      <p className="text-muted-foreground">The page you are looking for does not exist.</p>
      <Button nativeButton={false} render={<Link href="/login" />}>Go to Sign in</Button>
    </main>
  );
}
