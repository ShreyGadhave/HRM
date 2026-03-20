"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { format } from "date-fns";
import { Download, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  exportAttendanceCsvAction,
  fetchAttendanceLogAction,
  fetchMonthlyReportAction,
  fetchTodayAttendanceAction,
  markAttendanceOverrideAction,
} from "@/features/attendance/actions/attendance-actions";

type EmployeeOption = {
  id: string;
  full_name: string;
};

type AttendancePageViewProps = {
  employees: EmployeeOption[];
  canManage?: boolean;
};

type TodayRow = {
  employee_id: string;
  employee_name: string;
  avatar_url: string | null;
  department_name: string;
  check_in: string | null;
  check_out: string | null;
  working_hours: number;
  status: string;
};

type LogRow = {
  id: string;
  employee_id: string;
  employee_name: string;
  department_name: string;
  date: string;
  check_in: string | null;
  check_out: string | null;
  working_hours: number;
  status: string;
};

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function statusBadgeClass(status: string) {
  if (status === "present") return "bg-emerald-500/10 text-emerald-700";
  if (status === "absent") return "bg-red-500/10 text-red-700";
  if (status === "late") return "bg-orange-500/10 text-orange-700";
  if (status === "on_leave") return "bg-blue-500/10 text-blue-700";
  return "";
}

export function AttendancePageView({ employees, canManage = false }: AttendancePageViewProps) {
  const [tab, setTab] = useState("today");
  const [todayRows, setTodayRows] = useState<TodayRow[]>([]);
  const [logRows, setLogRows] = useState<LogRow[]>([]);
  const [isLoadingToday, setIsLoadingToday] = useState(true);
  const [isLoadingLog, setIsLoadingLog] = useState(true);
  const [isPending, startTransition] = useTransition();

  const [selectedEmployee, setSelectedEmployee] = useState(employees[0]?.id ?? "");
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [monthlyRows, setMonthlyRows] = useState<{ date: string; status: string; late_entry?: boolean; working_hours?: number }[]>([]);
  const [summary, setSummary] = useState({ presentDays: 0, absentDays: 0, lateArrivals: 0, avgHours: 0 });

  const [logEmployee, setLogEmployee] = useState("");
  const [logFrom, setLogFrom] = useState("");
  const [logTo, setLogTo] = useState("");
  const [logStatus, setLogStatus] = useState("");

  const [overrideOpen, setOverrideOpen] = useState(false);
  const [overrideEmployeeId, setOverrideEmployeeId] = useState("");
  const [overrideDate, setOverrideDate] = useState(new Date().toISOString().slice(0, 10));
  const [overrideStatus, setOverrideStatus] = useState("present");
  const [overrideCheckIn, setOverrideCheckIn] = useState("");
  const [overrideCheckOut, setOverrideCheckOut] = useState("");

  const onLogEmployeeChange = (value: string) => {
    setIsLoadingLog(true);
    setLogEmployee(value);
  };

  const onLogFromChange = (value: string) => {
    setIsLoadingLog(true);
    setLogFrom(value);
  };

  const onLogToChange = (value: string) => {
    setIsLoadingLog(true);
    setLogTo(value);
  };

  const onLogStatusChange = (value: string) => {
    setIsLoadingLog(true);
    setLogStatus(value);
  };

  useEffect(() => {
    void fetchTodayAttendanceAction()
      .then((rows) => setTodayRows(rows as TodayRow[]))
      .finally(() => setIsLoadingToday(false));
  }, []);

  useEffect(() => {
    if (!selectedEmployee) {
      return;
    }
    void fetchMonthlyReportAction(selectedEmployee, month, year).then((result) => {
      setMonthlyRows(result.rows as { date: string; status: string; late_entry?: boolean; working_hours?: number }[]);
      setSummary(result.summary);
    });
  }, [selectedEmployee, month, year]);

  useEffect(() => {
    void fetchAttendanceLogAction({ employeeId: logEmployee || undefined, from: logFrom || undefined, to: logTo || undefined, status: logStatus || undefined })
      .then((rows) => setLogRows(rows as LogRow[]))
      .finally(() => setIsLoadingLog(false));
  }, [logEmployee, logFrom, logTo, logStatus]);

  const dayStatusMap = useMemo(() => {
    const map = new Map<string, string>();
    monthlyRows.forEach((row) => map.set(row.date, row.status));
    return map;
  }, [monthlyRows]);

  const runOverride = () => {
    startTransition(() => {
      void markAttendanceOverrideAction({
        employee_id: overrideEmployeeId,
        date: overrideDate,
        status: overrideStatus as "present" | "absent" | "late" | "half_day" | "on_leave" | "holiday" | "work_from_home",
        check_in: overrideCheckIn || undefined,
        check_out: overrideCheckOut || undefined,
      }).then((result) => {
        if (!result.success) {
          toast.error(result.message ?? "Could not update attendance");
          return;
        }
        toast.success(result.message ?? "Attendance updated");
        setOverrideOpen(false);
        void fetchTodayAttendanceAction().then((rows) => setTodayRows(rows as TodayRow[]));
        void fetchAttendanceLogAction({ employeeId: logEmployee || undefined, from: logFrom || undefined, to: logTo || undefined, status: logStatus || undefined }).then((rows) => setLogRows(rows as LogRow[]));
      });
    });
  };

  const exportLogCsv = () => {
    startTransition(() => {
      void exportAttendanceCsvAction({ employeeId: logEmployee || undefined, from: logFrom || undefined, to: logTo || undefined, status: logStatus || undefined }).then((csv) => {
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "attendance-log.csv";
        a.click();
        URL.revokeObjectURL(url);
      });
    });
  };

  const monthDays = useMemo(() => {
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0);
    const days: string[] = [];
    for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      days.push(format(d, "yyyy-MM-dd"));
    }
    return days;
  }, [month, year]);

  return (
    <div className="space-y-4">
      {canManage ? (
        <div className="flex justify-end">
          <Button variant="outline" onClick={() => setOverrideOpen(true)}>
            <Pencil className="size-4" />
            Mark Attendance (HR)
          </Button>
        </div>
      ) : null}

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="today">Today&apos;s Attendance</TabsTrigger>
          <TabsTrigger value="monthly">Monthly Report</TabsTrigger>
          <TabsTrigger value="log">Attendance Log</TabsTrigger>
        </TabsList>

        <TabsContent value="today" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Today&apos;s Attendance</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Check In</TableHead>
                    <TableHead>Check Out</TableHead>
                    <TableHead>Working Hours</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoadingToday ? (
                    <TableRow><TableCell colSpan={6} className="h-24 text-center text-muted-foreground">Loading attendance...</TableCell></TableRow>
                  ) : null}
                  {todayRows.map((row) => (
                    <TableRow key={row.employee_id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar size="sm">
                            <AvatarImage src={row.avatar_url ?? undefined} alt={row.employee_name} />
                            <AvatarFallback>{initials(row.employee_name)}</AvatarFallback>
                          </Avatar>
                          {row.employee_name}
                        </div>
                      </TableCell>
                      <TableCell>{row.department_name}</TableCell>
                      <TableCell>{row.check_in ? format(new Date(row.check_in), "hh:mm a") : "-"}</TableCell>
                      <TableCell>{row.check_out ? format(new Date(row.check_out), "hh:mm a") : "-"}</TableCell>
                      <TableCell>{row.working_hours ?? 0}</TableCell>
                      <TableCell>
                        <Badge className={`capitalize ${statusBadgeClass(row.status)}`}>{row.status.replaceAll("_", " ")}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="monthly" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Monthly Report</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <select value={selectedEmployee} onChange={(event) => setSelectedEmployee(event.target.value)} className="h-9 rounded-lg border bg-background px-3 text-sm">
                  {employees.map((employee) => (
                    <option key={employee.id} value={employee.id}>{employee.full_name}</option>
                  ))}
                </select>
                <select value={month} onChange={(event) => setMonth(Number(event.target.value))} className="h-9 rounded-lg border bg-background px-3 text-sm">
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((monthValue) => (
                    <option key={monthValue} value={monthValue}>{monthValue}</option>
                  ))}
                </select>
                <select value={year} onChange={(event) => setYear(Number(event.target.value))} className="h-9 rounded-lg border bg-background px-3 text-sm">
                  {[year - 1, year, year + 1].map((yearValue) => (
                    <option key={yearValue} value={yearValue}>{yearValue}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-7 gap-1">
                {monthDays.map((date) => {
                  const status = dayStatusMap.get(date);
                  const cls = status === "present"
                    ? "bg-emerald-500/20"
                    : status === "absent"
                    ? "bg-red-500/20"
                    : status === "on_leave"
                    ? "bg-blue-500/20"
                    : status === "holiday"
                    ? "bg-violet-500/20"
                    : status === "half_day"
                    ? "bg-yellow-500/20"
                    : "bg-muted/40";
                  return (
                    <div key={date} className={`rounded-md border p-2 text-center text-xs ${cls}`} title={`${date} ${status ?? "no data"}`}>
                      {Number(date.slice(-2))}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-emerald-500" />Present</span>
                <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-red-500" />Absent</span>
                <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-blue-500" />Leave</span>
                <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-violet-500" />Holiday</span>
                <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-yellow-500" />Half-day</span>
              </div>

              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <Card size="sm"><CardContent className="pt-3"><p className="text-xs text-muted-foreground">Present Days</p><p className="text-xl font-semibold">{summary.presentDays}</p></CardContent></Card>
                <Card size="sm"><CardContent className="pt-3"><p className="text-xs text-muted-foreground">Absent</p><p className="text-xl font-semibold">{summary.absentDays}</p></CardContent></Card>
                <Card size="sm"><CardContent className="pt-3"><p className="text-xs text-muted-foreground">Late Arrivals</p><p className="text-xl font-semibold">{summary.lateArrivals}</p></CardContent></Card>
                <Card size="sm"><CardContent className="pt-3"><p className="text-xs text-muted-foreground">Average Hours</p><p className="text-xl font-semibold">{summary.avgHours}</p></CardContent></Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="log" className="space-y-4">
          <Card>
            <CardContent className="pt-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                <select value={logEmployee} onChange={(event) => onLogEmployeeChange(event.target.value)} className="h-9 rounded-lg border bg-background px-3 text-sm">
                  <option value="">All Employees</option>
                  {employees.map((employee) => (
                    <option key={employee.id} value={employee.id}>{employee.full_name}</option>
                  ))}
                </select>
                <Input type="date" value={logFrom} onChange={(event) => onLogFromChange(event.target.value)} />
                <Input type="date" value={logTo} onChange={(event) => onLogToChange(event.target.value)} />
                <select value={logStatus} onChange={(event) => onLogStatusChange(event.target.value)} className="h-9 rounded-lg border bg-background px-3 text-sm">
                  <option value="">All Statuses</option>
                  <option value="present">Present</option>
                  <option value="absent">Absent</option>
                  <option value="late">Late</option>
                  <option value="on_leave">On Leave</option>
                  <option value="half_day">Half-day</option>
                  <option value="holiday">Holiday</option>
                  <option value="work_from_home">Work From Home</option>
                </select>
              </div>

              <div className="flex justify-end">
                <Button variant="outline" onClick={exportLogCsv} disabled={isPending}>
                  <Download className="size-4" />
                  Export CSV
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Attendance Log</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Check In</TableHead>
                    <TableHead>Check Out</TableHead>
                    <TableHead>Working Hours</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoadingLog ? <TableRow><TableCell colSpan={7} className="h-24 text-center text-muted-foreground">Loading logs...</TableCell></TableRow> : null}
                  {logRows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>{row.employee_name}</TableCell>
                      <TableCell>{row.department_name}</TableCell>
                      <TableCell>{format(new Date(row.date), "dd MMM yyyy")}</TableCell>
                      <TableCell>{row.check_in ? format(new Date(row.check_in), "hh:mm a") : "-"}</TableCell>
                      <TableCell>{row.check_out ? format(new Date(row.check_out), "hh:mm a") : "-"}</TableCell>
                      <TableCell>{row.working_hours}</TableCell>
                      <TableCell><Badge className={`capitalize ${statusBadgeClass(row.status)}`}>{row.status.replaceAll("_", " ")}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={canManage ? overrideOpen : false} onOpenChange={setOverrideOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark Attendance</DialogTitle>
            <DialogDescription>Manual override for attendance correction.</DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <select value={overrideEmployeeId} onChange={(event) => setOverrideEmployeeId(event.target.value)} className="h-9 w-full rounded-lg border bg-background px-3 text-sm">
              <option value="">Select Employee</option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>{employee.full_name}</option>
              ))}
            </select>
            <Input type="date" value={overrideDate} onChange={(event) => setOverrideDate(event.target.value)} />
            <select value={overrideStatus} onChange={(event) => setOverrideStatus(event.target.value)} className="h-9 w-full rounded-lg border bg-background px-3 text-sm">
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="late">Late</option>
              <option value="half_day">Half-day</option>
              <option value="on_leave">On Leave</option>
              <option value="holiday">Holiday</option>
              <option value="work_from_home">Work From Home</option>
            </select>
            <div className="grid grid-cols-2 gap-2">
              <Input type="time" value={overrideCheckIn} onChange={(event) => setOverrideCheckIn(event.target.value)} />
              <Input type="time" value={overrideCheckOut} onChange={(event) => setOverrideCheckOut(event.target.value)} />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOverrideOpen(false)}>Cancel</Button>
            <Button onClick={runOverride} disabled={isPending || !overrideEmployeeId}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
