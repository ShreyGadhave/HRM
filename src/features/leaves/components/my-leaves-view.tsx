"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { format } from "date-fns";
import { UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { applyLeaveAction, fetchMyLeavesAction } from "@/features/leaves/actions/leave-actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

type LeaveBalance = {
  id: string;
  leave_type: string;
  allocated: number;
  used: number;
  pending: number;
  balance: number;
};

type LeaveHistory = {
  id: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  total_days: number;
  reason: string;
  status: string;
};

function calculateBusinessDays(startDate: string, endDate: string, halfDay: boolean) {
  if (!startDate || !endDate) {
    return 0;
  }
  if (halfDay) {
    return 0.5;
  }

  const start = new Date(startDate);
  const end = new Date(endDate);
  let days = 0;

  for (const current = new Date(start); current <= end; current.setDate(current.getDate() + 1)) {
    const day = current.getDay();
    if (day !== 0 && day !== 6) {
      days += 1;
    }
  }

  return days;
}

function statusVariant(status: string): "default" | "secondary" | "outline" | "destructive" {
  if (status === "approved") {
    return "secondary";
  }
  if (status === "rejected") {
    return "destructive";
  }
  return "outline";
}

export function MyLeavesView() {
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [history, setHistory] = useState<LeaveHistory[]>([]);
  const [upcoming, setUpcoming] = useState<LeaveHistory[]>([]);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [leaveType, setLeaveType] = useState("annual");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [isHalfDay, setIsHalfDay] = useState(false);
  const [halfDaySession, setHalfDaySession] = useState("morning");
  const [reason, setReason] = useState("");
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const totalDays = useMemo(() => calculateBusinessDays(fromDate, toDate, isHalfDay), [fromDate, toDate, isHalfDay]);

  const refresh = () => {
    void fetchMyLeavesAction().then((result) => {
      setBalances(result.balances as LeaveBalance[]);
      setHistory(result.history as LeaveHistory[]);
      setUpcoming(result.upcoming as LeaveHistory[]);
    });
  };

  useEffect(() => {
    refresh();
  }, []);

  const uploadAttachment = async (file?: File) => {
    if (!file) {
      return;
    }

    setIsUploading(true);
    const supabase = createClient();
    const extension = file.name.split(".").pop() ?? "pdf";
    const path = `leave-attachments/${crypto.randomUUID()}.${extension}`;

    const uploadResult = await supabase.storage.from("leave-attachments").upload(path, file, {
      cacheControl: "3600",
      upsert: true,
    });

    if (uploadResult.error) {
      toast.error(uploadResult.error.message);
      setIsUploading(false);
      return;
    }

    const urlResult = supabase.storage.from("leave-attachments").getPublicUrl(path);
    setAttachmentUrl(urlResult.data.publicUrl);
    setIsUploading(false);
    toast.success("Attachment uploaded");
  };

  const handleApply = () => {
    startTransition(() => {
      void applyLeaveAction({
        leave_type: leaveType as "annual" | "sick" | "casual" | "emergency" | "maternity" | "paternity" | "unpaid",
        start_date: fromDate,
        end_date: toDate,
        is_half_day: isHalfDay,
        half_day_session: isHalfDay ? (halfDaySession as "morning" | "afternoon") : undefined,
        reason,
        attachment_url: attachmentUrl || undefined,
      }).then((result) => {
        if (!result.success) {
          toast.error(result.message ?? "Could not apply leave");
          return;
        }
        toast.success(result.message ?? "Leave request submitted");
        setSheetOpen(false);
        setReason("");
        setFromDate("");
        setToDate("");
        setAttachmentUrl("");
        setIsHalfDay(false);
        refresh();
      });
    });
  };

  const minDate = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetTrigger render={<Button />}>Apply Leave</SheetTrigger>
          <SheetContent side="right" className="sm:max-w-xl">
            <SheetHeader>
              <SheetTitle>Apply Leave</SheetTitle>
              <SheetDescription>Submit a leave request for manager/HR approval.</SheetDescription>
            </SheetHeader>

            <div className="p-4 space-y-3 overflow-y-auto">
              <div>
                <label className="text-sm">Leave Type *</label>
                <select value={leaveType} onChange={(event) => setLeaveType(event.target.value)} className="h-9 w-full rounded-lg border bg-background px-3 text-sm">
                  <option value="annual">Annual</option>
                  <option value="sick">Sick</option>
                  <option value="casual">Casual</option>
                  <option value="emergency">Emergency</option>
                  <option value="maternity">Maternity</option>
                  <option value="paternity">Paternity</option>
                  <option value="unpaid">Unpaid</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-sm">From Date *</label>
                  <input type="date" value={fromDate} min={minDate} onChange={(event) => setFromDate(event.target.value)} className="h-9 w-full rounded-lg border bg-background px-3 text-sm" />
                </div>
                <div>
                  <label className="text-sm">To Date *</label>
                  <input type="date" value={toDate} min={fromDate || minDate} onChange={(event) => setToDate(event.target.value)} className="h-9 w-full rounded-lg border bg-background px-3 text-sm" />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input id="half-day" type="checkbox" checked={isHalfDay} onChange={(event) => setIsHalfDay(event.target.checked)} />
                <label htmlFor="half-day" className="text-sm">Half Day</label>
              </div>

              {isHalfDay ? (
                <div className="flex items-center gap-4 text-sm">
                  <label className="flex items-center gap-2">
                    <input type="radio" name="session" value="morning" checked={halfDaySession === "morning"} onChange={(event) => setHalfDaySession(event.target.value)} />
                    Morning
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="radio" name="session" value="afternoon" checked={halfDaySession === "afternoon"} onChange={(event) => setHalfDaySession(event.target.value)} />
                    Afternoon
                  </label>
                </div>
              ) : null}

              <div>
                <label className="text-sm">Total Days</label>
                <div className="h-9 rounded-lg border bg-muted/40 px-3 flex items-center text-sm">{totalDays}</div>
              </div>

              <div>
                <label className="text-sm">Reason *</label>
                <textarea
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  minLength={10}
                  className="min-h-24 w-full rounded-lg border bg-background px-3 py-2 text-sm"
                  placeholder="Explain reason for leave"
                />
              </div>

              <div>
                <label className="text-sm">Attachment (optional)</label>
                <div className="flex items-center gap-2">
                  <label>
                    <input type="file" className="hidden" onChange={(event) => void uploadAttachment(event.target.files?.[0])} />
                    <Button type="button" variant="outline" disabled={isUploading}>
                      <UploadCloud className="size-4" />
                      {isUploading ? "Uploading..." : "Upload"}
                    </Button>
                  </label>
                  {attachmentUrl ? <span className="text-xs text-muted-foreground">Attached</span> : null}
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  type="button"
                  onClick={handleApply}
                  disabled={isPending || !leaveType || !fromDate || !toDate || reason.trim().length < 10}
                >
                  Submit Request
                </Button>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {["annual", "sick", "casual"].map((type) => {
          const row = balances.find((item) => item.leave_type === type);
          const remaining = Number(row?.balance ?? 0);
          return (
            <Card key={type}>
              <CardHeader>
                <CardTitle className="capitalize">{type} Leave</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold">{remaining}</p>
                <p className="text-xs text-muted-foreground">remaining days</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Upcoming Approved Leaves</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {upcoming.length === 0 ? <p className="text-sm text-muted-foreground">No upcoming approved leaves.</p> : null}
          {upcoming.map((item) => (
            <div key={item.id} className="rounded-lg border p-3">
              <p className="font-medium capitalize">{item.leave_type.replaceAll("_", " ")}</p>
              <p className="text-sm text-muted-foreground">
                {format(new Date(item.start_date), "dd MMM yyyy")} - {format(new Date(item.end_date), "dd MMM yyyy")}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>My Leave History</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>From</TableHead>
                <TableHead>To</TableHead>
                <TableHead>Days</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {history.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="capitalize">{item.leave_type.replaceAll("_", " ")}</TableCell>
                  <TableCell>{format(new Date(item.start_date), "dd MMM yyyy")}</TableCell>
                  <TableCell>{format(new Date(item.end_date), "dd MMM yyyy")}</TableCell>
                  <TableCell>{item.total_days}</TableCell>
                  <TableCell className="max-w-[280px] truncate">{item.reason}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(item.status)} className="capitalize">{item.status.replaceAll("_", " ")}</Badge>
                  </TableCell>
                </TableRow>
              ))}
              {history.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">No leave history found.</TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
