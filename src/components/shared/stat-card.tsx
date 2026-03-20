import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type StatCardProps = {
  title: string;
  value: string | number;
  icon: LucideIcon;
  description?: string;
  trend?: { value: string; positive: boolean };
  href?: string;
  color?: string;
};

export function StatCard({ title, value, icon: Icon, description, trend, href, color }: StatCardProps) {
  const isPositive = trend?.positive ?? true;
  const TrendIcon = isPositive ? ArrowUpRight : ArrowDownRight;
  const content = (
    <>
      <CardHeader className="flex flex-row items-start justify-between space-y-0">
        <CardTitle className="text-sm text-muted-foreground">{title}</CardTitle>
        <span className={cn("inline-flex size-8 items-center justify-center rounded-lg bg-background/70 ring-1 ring-border", color)}>
          <Icon className="size-4 text-foreground" />
        </span>
      </CardHeader>
      <CardContent className="space-y-2">
        <p className="text-2xl font-semibold tracking-tight">{value}</p>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
        {trend ? (
          <Badge variant={isPositive ? "secondary" : "outline"} className="gap-1">
            <TrendIcon className="size-3" />
            {trend.value}
          </Badge>
        ) : null}
      </CardContent>
    </>
  );

  return (
    <Card className="bg-card">
      {href ? <Link href={href}>{content}</Link> : content}
    </Card>
  );
}
