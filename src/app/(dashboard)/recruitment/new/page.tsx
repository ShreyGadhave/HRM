import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { JobOpeningForm } from "@/features/recruitment/components/job-opening-form";
import { getRecruitmentFormOptionsAction } from "@/features/recruitment/actions/recruitment-actions";

const HR_ROLES = ["admin"];

export default async function NewRecruitmentOpeningPage() {
  const supabase = await createClient();
  const userResponse = await supabase.auth.getUser();
  const userId = userResponse.data.user?.id;

  if (!userId) {
    redirect("/login");
  }

  const profileResponse = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
  const role = profileResponse.data?.role;
  if (!role || !HR_ROLES.includes(role)) {
    redirect("/recruitment");
  }

  const options = await getRecruitmentFormOptionsAction();

  return (
    <div className="space-y-6">
      <PageHeader title="Add Job Opening" description="Create a new hiring position with department and hiring criteria." />
      <JobOpeningForm mode="create" options={options} />
    </div>
  );
}
