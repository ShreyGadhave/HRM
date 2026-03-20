import { PageHeader } from "@/components/shared/page-header";
import { MyLeavesView } from "@/features/leaves/components/my-leaves-view";

export default function MyLeavesAliasPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="My Leaves" description="Apply for leave and track your leave balances and history." />
      <MyLeavesView />
    </div>
  );
}
