import { AppBreadcrumb } from "@/components/layout/breadcrumb";
import { GlobalSearch } from "@/components/layout/global-search";
import { NotificationsBell } from "@/components/layout/notifications-bell";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserNav } from "@/components/layout/user-nav";

type HeaderProps = {
  user: {
    userId: string;
    fullName: string;
    email: string;
    role: string;
    avatarUrl: string | null;
  };
};

export function Header({ user }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b bg-background/95 px-4 py-3 backdrop-blur md:px-6">
      <AppBreadcrumb />
      <div className="flex items-center gap-1 md:gap-2">
        <GlobalSearch />
        <NotificationsBell userId={user.userId} />
        <ThemeToggle />
        <UserNav user={user} />
      </div>
    </header>
  );
}
