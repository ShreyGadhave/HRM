"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { format } from "date-fns";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { decideLeaveRequestsAction, fetchHrLeavesAction } from "@/features/leaves/actions/leave-actions";

type DepartmentOption = {
  id: string;
  name: string;
};

type LeaveRow = {
  id: string;
  employee_id: string;
  employee_name: string;
  employee_avatar_url: string | null;
  department_name: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  total_days: number;
  reason: string;
  status: string;
};

type HrLeavesViewProps = {
  departments: DepartmentOption[];
};

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function statusVariant(status: string): "default" | "secondary" | "outline" | "destructive" {
  if (status === "approved") return "secondary";
  if (status === "rejected") return "destructive";
  if (status === "pending") return "outline";
  return "default";
}

export function HrLeavesView({ departments }: HrLeavesViewProps) {
  const [tab, setTab] = useState<"pending" | "approved" | "rejected" | "all">("pending");
  const [department, setDepartment] = useState("");
  const [leaveType, setLeaveType] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [rows, setRows] = useState<LeaveRow[]>([]);
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0, all: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectIds, setRejectIds] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();

  const onTabChange = (value: "pending" | "approved" | "rejected" | "all") => {
    setIsLoading(true);
    setTab(value);
  };

  const onDepartmentChange = (value: string) => {
    setIsLoading(true);
    setDepartment(value);
  };

  const onLeaveTypeChange = (value: string) => {
    setIsLoading(true);
    setLeaveType(value);
  };

  const onFromChange = (value: string) => {
    setIsLoading(true);
    setFrom(value);
  };

  const onToChange = (value: string) => {
    setIsLoading(true);
    setTo(value);
  };

  const refresh = useCallback(() => {
    void fetchHrLeavesAction({ tab, department, leave_type: leaveType, from, to })
      .then((result) => {
        setRows(result.rows as LeaveRow[]);
        setCounts(result.counts);
      })
      .catch((error: unknown) => {
        toast.error(error instanceof Error ? error.message : "Failed to load leave requests");
      })
      .finally(() => setIsLoading(false));
  }, [tab, department, leaveType, from, to]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const allCurrentSelected = useMemo(() => rows.length > 0 && rows.every((row) => selectedIds.includes(row.id)), [rows, selectedIds]);

  const runDecision = (ids: string[], decision: "approved" | "rejected", reason?: string) => {
    startTransition(() => {
      void decideLeaveRequestsAction({ ids, decision, rejection_reason: reason }).then((result) => {
        if (!result.success) {
          toast.error(result.message ?? "Action failed");
          return;
        }
        toast.success(result.message ?? "Updated");
        setSelectedIds([]);
        setRejectOpen(false);
        setRejectReason("");
        refresh();
      });
    });
  };

  return (
    <div className="space-y-4">
      <Tabs value={tab} onValueChange={(value) => onTabChange(value as typeof tab)}>
        <TabsList>
          <TabsTrigger value="pending">Pending ({counts.pending})</TabsTrigger>
          <TabsTrigger value="approved">Approved ({counts.approved})</TabsTrigger>
          <TabsTrigger value="rejected">Rejected ({counts.rejected})</TabsTrigger>
          <TabsTrigger value="all">All ({counts.all})</TabsTrigger>
        </TabsList>
      </Tabs>

      <Card>
        <CardContent className="pt-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
            <select value={department} onChange={(event) => onDepartmentChange(event.target.value)} className="h-9 rounded-lg border bg-background px-3 text-sm">
              <option value="">All Departments</option>
              {departments.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>

            <select value={leaveType} onChange={(event) => onLeaveTypeChange(event.target.value)} className="h-9 rounded-lg border bg-background px-3 text-sm">
              <option value="">All Leave Types</option>
              <option value="annual">Annual</option>
              <option value="sick">Sick</option>
              <option value="casual">Casual</option>
              <option value="emergency">Emergency</option>
              <option value="maternity">Maternity</option>
              <option value="paternity">Paternity</option>
              <option value="unpaid">Unpaid</option>
            </select>

            <Input type="date" value={from} onChange={(event) => onFromChange(event.target.value)} aria-label="From date" />
            <Input type="date" value={to} onChange={(event) => onToChange(event.target.value)} aria-label="To date" />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={() => runDecision(selectedIds, "approved")} disabled={selectedIds.length === 0 || isPending}>
              <Check className="size-4" />
              Bulk Approve
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setRejectIds(selectedIds);
                setRejectOpen(true);
              }}
              disabled={selectedIds.length === 0 || isPending}
            >
              <X className="size-4" />
              Bulk Reject
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Leave Requests</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <input
                    type="checkbox"
                    checked={allCurrentSelected}
                    onChange={(event) => setSelectedIds(event.target.checked ? rows.map((row) => row.id) : [])}
                    aria-label="Select all"
                  />
                </TableHead>
                <TableHead>Employee</TableHead>
                <TableHead>Leave Type</TableHead>
                <TableHead>From</TableHead>
                <TableHead>To</TableHead>
                <TableHead>Days</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={9} className="h-24 text-center text-muted-foreground">Loading leave requests...</TableCell>
                </TableRow>
              ) : null}

              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(row.id)}
                      onChange={(event) => {
                        setSelectedIds((prev) => (event.target.checked ? [...prev, row.id] : prev.filter((id) => id !== row.id)));
                      }}
                      aria-label={`Select leave request ${row.id}`}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Avatar size="sm">
                        <AvatarImage src={row.employee_avatar_url ?? undefined} alt={row.employee_name} />
                        <AvatarFallback>{initials(row.employee_name)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p>{row.employee_name}</p>
                        <p className="text-xs text-muted-foreground">{row.department_name}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="capitalize">{row.leave_type.replaceAll("_", " ")}</TableCell>
                  <TableCell>{format(new Date(row.start_date), "dd MMM yyyy")}</TableCell>
                  <TableCell>{format(new Date(row.end_date), "dd MMM yyyy")}</TableCell>
                  <TableCell>{row.total_days}</TableCell>
                  <TableCell className="max-w-[260px] truncate" title={row.reason}>{row.reason}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(row.status)} className="capitalize">{row.status.replaceAll("_", " ")}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button size="sm" variant="secondary" onClick={() => runDecision([row.id], "approved")} disabled={isPending || row.status !== "pending"}>Approve</Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => {
                          setRejectIds([row.id]);
                          setRejectOpen(true);
                        }}
                        disabled={isPending || row.status !== "pending"}
                      >
                        Reject
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}

              {!isLoading && rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="h-24 text-center text-muted-foreground">No leave requests found.</TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Leave Request</DialogTitle>
            <DialogDescription>Please provide a reason for rejection.</DialogDescription>
          </DialogHeader>
          <textarea
            value={rejectReason}
            onChange={(event) => setRejectReason(event.target.value)}
            className="min-h-24 rounded-lg border bg-background px-3 py-2"
            placeholder="Enter rejection reason"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => runDecision(rejectIds, "rejected", rejectReason)} disabled={!rejectReason.trim() || isPending}>Reject</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
