import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type LeaveBalanceCardProps = {
  leaveType: string;
  allocated: number;
  used: number;
  pending: number;
  balance: number;
};

export function LeaveBalanceCard({ leaveType, allocated, used, pending, balance }: LeaveBalanceCardProps) {
  const progress = allocated > 0 ? Math.min(100, (used / allocated) * 100) : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="capitalize">{leaveType.replaceAll("_", " ")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-3xl font-semibold">{balance}</p>
        <Progress value={progress} />
        <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground">
          <p>Allocated: {allocated}</p>
          <p>Used: {used}</p>
          <p>Pending: {pending}</p>
        </div>
      </CardContent>
    </Card>
  );
}
