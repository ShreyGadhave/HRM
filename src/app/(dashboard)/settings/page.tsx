import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fetchSettingsDataAction, getCurrentProfileAction } from "@/features/settings/actions/settings-actions";
import { SettingsPageView } from "@/features/settings/components/settings-page-view";

export default async function SettingsPage() {
  const profile = await getCurrentProfileAction();
  if (!profile) {
    redirect("/login");
  }

  if (profile.role !== "admin") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Access Denied</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">Only Admins can access settings.</CardContent>
      </Card>
    );
  }

  const result = await fetchSettingsDataAction();
  if (!result.success || !result.data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Could not load settings</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">{result.message ?? "Please try again."}</CardContent>
      </Card>
    );
  }

  return <SettingsPageView initialData={result.data} />;
}
