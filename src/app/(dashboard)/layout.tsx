import { redirect } from "next/navigation";
import { Toaster } from "sonner";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { SiteHeader } from "@/components/layout/site-header";
import { getCurrentUserSummaryAction } from "@/components/layout/actions";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUserSummaryAction();
  if (!user) {
    redirect("/login");
  }

  return (
    <SidebarProvider>
      <AppSidebar role={user.role} user={user} />
      <SidebarInset>
        <SiteHeader />
        <main className="flex-1 overflow-auto p-6">{children}</main>
        <Toaster richColors position="top-right" />
      </SidebarInset>
    </SidebarProvider>
  );
}
