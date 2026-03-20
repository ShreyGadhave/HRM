import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { MyLeavesView } from "@/features/leaves/components/my-leaves-view";
import { getCurrentProfileAction } from "@/features/settings/actions/settings-actions";

export default async function EmployeeLeavesPage() {
  const profile = await getCurrentProfileAction();

  if (!profile) {
    redirect("/login");
  }

  if (profile.role === "admin") {
    redirect("/leaves/admin");
  }

  return (
    <div className="space-y-6">
      <PageHeader title="My Leaves" description="Apply for leave and track your leave balances and history." />
      <MyLeavesView />
    </div>
  );
}
