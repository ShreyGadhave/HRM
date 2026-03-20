"use client";

import { useEffect, useState, useTransition } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fetchMyTodayAttendanceAction, selfCheckInAction, selfCheckOutAction } from "@/features/attendance/actions/attendance-actions";

type MyAttendanceState = {
  status: string;
  check_in: string | null;
  check_out: string | null;
  working_hours: number;
};

function statusLabel(status: string) {
  return status.replaceAll("_", " ");
}

export function SelfAttendanceCard() {
  const [state, setState] = useState<MyAttendanceState>({ status: "absent", check_in: null, check_out: null, working_hours: 0 });
  const [isPending, startTransition] = useTransition();

  const refresh = () => {
    void fetchMyTodayAttendanceAction().then((data) => {
      setState(data as MyAttendanceState);
    });
  };

  useEffect(() => {
    refresh();
  }, []);

  const runCheckIn = () => {
    startTransition(() => {
      void selfCheckInAction().then((result) => {
        if (!result.success) {
          toast.error(result.message ?? "Check in failed");
          return;
        }
        toast.success(result.message ?? "Checked in");
        refresh();
      });
    });
  };

  const runCheckOut = () => {
    startTransition(() => {
      void selfCheckOutAction().then((result) => {
        if (!result.success) {
          toast.error(result.message ?? "Check out failed");
          return;
        }
        toast.success(result.message ?? "Checked out");
        refresh();
      });
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Today&apos;s Status</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground capitalize">{statusLabel(state.status)}</p>
        <div className="text-xs text-muted-foreground space-y-1">
          <p>Check In: {state.check_in ? format(new Date(state.check_in), "hh:mm a") : "-"}</p>
          <p>Check Out: {state.check_out ? format(new Date(state.check_out), "hh:mm a") : "-"}</p>
          <p>Working Hours: {state.working_hours ?? 0}</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={runCheckIn} disabled={isPending || !!state.check_in}>Check In</Button>
          <Button variant="outline" onClick={runCheckOut} disabled={isPending || !state.check_in || !!state.check_out}>Check Out</Button>
        </div>
      </CardContent>
    </Card>
  );
}
