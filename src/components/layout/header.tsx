import { AppBreadcrumb } from "@/components/layout/breadcrumb";
import { UserNav } from "@/components/layout/user-nav";

export function Header() {
  return (
    <header className="border-b px-4 py-3 md:px-6 flex items-center justify-between gap-4">
      <AppBreadcrumb />
      <UserNav />
    </header>
  );
}
