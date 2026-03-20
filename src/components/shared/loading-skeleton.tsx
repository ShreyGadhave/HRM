import { cn } from "@/lib/utils";

type LoadingSkeletonProps = {
  className?: string;
};

export function LoadingSkeleton({ className }: LoadingSkeletonProps) {
  return <div className={cn("rounded-xl border animate-pulse bg-muted/50", className)} aria-label="Loading" />;
}
