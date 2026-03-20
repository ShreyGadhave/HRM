import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { DepartmentsList } from "@/features/departments/components/departments-list";
import { fetchDepartmentsWithHeadcountAction } from "@/features/departments/actions/departments-actions";
import { getCurrentUserProfileAction } from "@/features/employees/actions/profile-actions";
import { redirect } from "next/navigation";

async function DepartmentsContent() {
  const profile = await getCurrentUserProfileAction();

  if (!profile) {
    redirect("/login");
  }

  const result = await fetchDepartmentsWithHeadcountAction();

  if (!result.success) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-900">Failed to load departments: {result.message}</p>
      </div>
    );
  }

  return (
    <DepartmentsList 
      departments={result.data} 
      isAdmin={profile.role === "admin"}
    />
  );
}

export default function DepartmentsPage() {
  return (
    <>
      <PageHeader
        title="Departments"
        description="View and manage organizational departments and teams"
      />
      <Suspense fallback={<div className="text-center py-8">Loading departments...</div>}>
        <DepartmentsContent />
      </Suspense>
    </>
  );
}
