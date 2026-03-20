import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { RecruitmentPageView } from "@/features/recruitment/components/recruitment-page-view";
import { fetchApplicantPipelineAction, fetchJobOpeningsAction } from "@/features/recruitment/actions/recruitment-actions";
import { getCurrentProfileAction } from "@/features/settings/actions/settings-actions";

export default async function RecruitmentPage() {
  const profile = await getCurrentProfileAction();
  if (!profile || profile.role !== "admin") {
    redirect("/dashboard");
  }

  const [openings, applicants] = await Promise.all([
    fetchJobOpeningsAction(),
    fetchApplicantPipelineAction(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="Recruitment" description="Manage openings and move applicants across the hiring pipeline." />
      <RecruitmentPageView initialOpenings={openings} initialApplicants={applicants} canManage={true} />
    </div>
  );
}
