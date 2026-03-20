import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { HrLeavesView } from "@/features/leaves/components/hr-leaves-view";
import { getCurrentProfileAction } from "@/features/settings/actions/settings-actions";

export default async function AdminLeavesPage() {
  const profile = await getCurrentProfileAction();

  if (!profile) {
    redirect("/login");
  }

  if (profile.role !== "admin") {
    redirect("/leaves/employee");
  }

  const supabase = await createClient();
  const departmentsResponse = await supabase.from("departments").select("id, name").order("name", { ascending: true });

  return (
    <div className="space-y-6">
      <PageHeader title="Leave Management" description="Review, approve, and manage team leave requests." />
      <HrLeavesView departments={departmentsResponse.data ?? []} />
    </div>
  );
}
