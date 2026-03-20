import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { UserProfileCard } from "@/features/employees/components/user-profile-card";
import { getCurrentUserProfileAction } from "@/features/employees/actions/profile-actions";

export default async function ProfilePage() {
  const user = await getCurrentUserProfileAction();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        description="View and manage your personal information"
      />
      <div className="grid gap-6 md:max-w-2xl">
        <UserProfileCard
          user={{
            id: user.id,
            email: user.email,
            full_name: user.full_name || "User",
            avatar_url: user.avatar_url,
            role: user.role || "employee",
          }}
        />
      </div>
    </div>
  );
}
