import { Skeleton } from "@/components/ui/skeleton";

export default function LeavesLoading() {
  return (
    <div className="space-y-6 p-6">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-10 w-80" />
      <Skeleton className="h-[420px] w-full" />
    </div>
  );
}
