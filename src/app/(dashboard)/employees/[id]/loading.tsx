import { Skeleton } from "@/components/ui/skeleton";

export default function EmployeeDetailsLoading() {
  return (
    <div className="grid grid-cols-1 gap-4 p-6 xl:grid-cols-3">
      <Skeleton className="h-[520px] w-full xl:col-span-1" />
      <Skeleton className="h-[520px] w-full xl:col-span-2" />
    </div>
  );
}
