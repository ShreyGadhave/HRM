import { redirect } from "next/navigation";
import { getCurrentProfileAction } from "@/features/settings/actions/settings-actions";

export default async function PerformancePage() {
  const profile = await getCurrentProfileAction();
  if (!profile || profile.role !== "admin") {
    redirect("/dashboard");
  }

  return <div>Performance page placeholder</div>;
}
