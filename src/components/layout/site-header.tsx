import { BreadcrumbNav } from "@/components/layout/breadcrumb-nav";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b bg-background/95 px-4 py-3 backdrop-blur md:px-6">
      <BreadcrumbNav />
      <div className="flex items-center gap-2">
        <ThemeToggle />
      </div>
    </header>
  );
}
