import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { JobOpeningForm } from "@/features/recruitment/components/job-opening-form";
import { fetchJobOpeningByIdAction, getRecruitmentFormOptionsAction } from "@/features/recruitment/actions/recruitment-actions";

const HR_ROLES = ["admin"];

type EditRecruitmentOpeningPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditRecruitmentOpeningPage({ params }: EditRecruitmentOpeningPageProps) {
  const { id } = await params;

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

  const [options, opening] = await Promise.all([
    getRecruitmentFormOptionsAction(),
    fetchJobOpeningByIdAction(id),
  ]);

  if (!opening) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Edit Job Opening" description="Update position details, criteria, and closing date." />
      <JobOpeningForm mode="edit" jobId={id} options={options} initialValues={opening} />
    </div>
  );
}
