import { notFound } from "next/navigation";
import { format } from "date-fns";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type LeaveDetailsPageProps = { params: Promise<{ id: string }> };

export default async function LeaveDetailsPage({ params }: LeaveDetailsPageProps) {
  const { id } = await params;
  const supabase = await createClient();
  const leaveResponse = await supabase
    .from("leave_requests")
    .select("id, leave_type, start_date, end_date, total_days, reason, status, rejection_reason")
    .eq("id", id)
    .maybeSingle();

  if (!leaveResponse.data) {
    notFound();
  }

  const leave = leaveResponse.data;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Leave Request Details</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <p><span className="text-muted-foreground">Type:</span> {leave.leave_type.replaceAll("_", " ")}</p>
        <p><span className="text-muted-foreground">From:</span> {format(new Date(leave.start_date), "dd MMM yyyy")}</p>
        <p><span className="text-muted-foreground">To:</span> {format(new Date(leave.end_date), "dd MMM yyyy")}</p>
        <p><span className="text-muted-foreground">Days:</span> {leave.total_days}</p>
        <p><span className="text-muted-foreground">Reason:</span> {leave.reason}</p>
        <p>
          <span className="text-muted-foreground">Status:</span>{" "}
          <Badge variant="outline" className="capitalize">{leave.status}</Badge>
        </p>
        {leave.rejection_reason ? <p><span className="text-muted-foreground">Rejection Reason:</span> {leave.rejection_reason}</p> : null}
      </CardContent>
    </Card>
  );
}
