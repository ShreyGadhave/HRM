import Link from "next/link";
import { Suspense } from "react";
import {
  Briefcase,
  CalendarCheck,
  Clock3,
  IndianRupee,
  Plus,
  Receipt,
  UserCheck,
  UserCircle2,
  Users,
} from "lucide-react";
import { format, startOfMonth, endOfMonth, subMonths, startOfWeek, endOfWeek, eachDayOfInterval, subDays } from "date-fns";
import { createClient } from "@/lib/supabase/server";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn, formatCurrency, formatDate, getInitials, getStatusColor } from "@/lib/utils";
import { AttendanceOverviewChart } from "@/components/shared/attendance-overview-chart";
import { DepartmentHeadcountChart } from "@/components/shared/department-headcount-chart";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { SelfAttendanceCard } from "@/features/attendance/components/self-attendance-card";

type DepartmentJoin = { name: string | null } | Array<{ name: string | null }> | null;
type DesignationJoin = { title: string | null } | Array<{ title: string | null }> | null;
type EmployeeJoin = { id: string; full_name: string | null; avatar_url: string | null } | Array<{ id: string; full_name: string | null; avatar_url: string | null }> | null;

type LeaveRow = {
  id: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  status: string;
  employees: EmployeeJoin;
};

type JoiningRow = {
  id: string;
  first_name: string;
  last_name: string;
  avatar_url: string | null;
  date_of_joining: string;
  departments: DepartmentJoin;
  designations: DesignationJoin;
};

type AttendancePoint = {
  day: string;
  present: number;
  absent: number;
  on_leave: number;
};

function asObject<T>(value: T | T[] | null | undefined): T | null {
  if (!value) {
    return null;
  }
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function calculateTrend(current: number, previous: number) {
  if (previous === 0) {
    return current === 0 ? 0 : 100;
  }
  return ((current - previous) / previous) * 100;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-IN").format(value);
}

async function StatsSection() {
  let cards = [
    { title: "Total Employees", value: "-", trend: { value: "0%", positive: false }, icon: Users },
    { title: "On Leave Today", value: "-", trend: { value: "0%", positive: false }, icon: CalendarCheck },
    { title: "Open Positions", value: "-", trend: { value: "0%", positive: false }, icon: Briefcase },
    { title: "This Month Payroll", value: "-", trend: { value: "0%", positive: false }, icon: IndianRupee },
  ];

  try {
    const supabase = await createClient();
    const today = new Date();
    const yesterday = subDays(today, 1);
    const currentMonthStart = startOfMonth(today);
    const currentMonthEnd = endOfMonth(today);
    const previousMonth = subMonths(today, 1);
    const previousMonthStart = startOfMonth(previousMonth);
    const previousMonthEnd = endOfMonth(previousMonth);
    const todayIso = format(today, "yyyy-MM-dd");
    const yesterdayIso = format(yesterday, "yyyy-MM-dd");

    const [
      totalEmployeesNow,
      hiresCurrentMonth,
      hiresPreviousMonth,
      leavesToday,
      leavesYesterday,
      openPositionsNow,
      openPositionsCurrentMonth,
      openPositionsPreviousMonth,
      thisMonthPayroll,
      previousMonthPayroll,
    ] = await Promise.all([
      supabase.from("employees").select("id", { count: "exact", head: true }).eq("status", "active"),
      supabase.from("employees").select("id", { count: "exact", head: true }).gte("date_of_joining", format(currentMonthStart, "yyyy-MM-dd")).lte("date_of_joining", format(currentMonthEnd, "yyyy-MM-dd")),
      supabase.from("employees").select("id", { count: "exact", head: true }).gte("date_of_joining", format(previousMonthStart, "yyyy-MM-dd")).lte("date_of_joining", format(previousMonthEnd, "yyyy-MM-dd")),
      supabase.from("leave_requests").select("id", { count: "exact", head: true }).eq("status", "approved").lte("start_date", todayIso).gte("end_date", todayIso),
      supabase.from("leave_requests").select("id", { count: "exact", head: true }).eq("status", "approved").lte("start_date", yesterdayIso).gte("end_date", yesterdayIso),
      supabase.from("job_openings").select("id", { count: "exact", head: true }).eq("status", "open"),
      supabase.from("job_openings").select("id", { count: "exact", head: true }).eq("status", "open").gte("created_at", currentMonthStart.toISOString()).lte("created_at", currentMonthEnd.toISOString()),
      supabase.from("job_openings").select("id", { count: "exact", head: true }).eq("status", "open").gte("created_at", previousMonthStart.toISOString()).lte("created_at", previousMonthEnd.toISOString()),
      supabase.from("payroll").select("net_salary").eq("month", today.getMonth() + 1).eq("year", today.getFullYear()).neq("status", "cancelled"),
      supabase.from("payroll").select("net_salary").eq("month", previousMonth.getMonth() + 1).eq("year", previousMonth.getFullYear()).neq("status", "cancelled"),
    ]);

    const thisMonthPayrollSum = (thisMonthPayroll.data ?? []).reduce((sum, row) => sum + Number(row.net_salary ?? 0), 0);
    const previousMonthPayrollSum = (previousMonthPayroll.data ?? []).reduce((sum, row) => sum + Number(row.net_salary ?? 0), 0);

    cards = [
      {
        title: "Total Employees",
        value: formatNumber(totalEmployeesNow.count ?? 0),
        trend: {
          value: `${calculateTrend(hiresCurrentMonth.count ?? 0, hiresPreviousMonth.count ?? 0).toFixed(1)}%`,
          positive: calculateTrend(hiresCurrentMonth.count ?? 0, hiresPreviousMonth.count ?? 0) >= 0,
        },
        icon: Users,
      },
      {
        title: "On Leave Today",
        value: formatNumber(leavesToday.count ?? 0),
        trend: {
          value: `${calculateTrend(leavesToday.count ?? 0, leavesYesterday.count ?? 0).toFixed(1)}%`,
          positive: calculateTrend(leavesToday.count ?? 0, leavesYesterday.count ?? 0) >= 0,
        },
        icon: CalendarCheck,
      },
      {
        title: "Open Positions",
        value: formatNumber(openPositionsNow.count ?? 0),
        trend: {
          value: `${calculateTrend(openPositionsCurrentMonth.count ?? 0, openPositionsPreviousMonth.count ?? 0).toFixed(1)}%`,
          positive: calculateTrend(openPositionsCurrentMonth.count ?? 0, openPositionsPreviousMonth.count ?? 0) >= 0,
        },
        icon: Briefcase,
      },
      {
        title: "This Month Payroll",
        value: formatCurrency(thisMonthPayrollSum),
        trend: {
          value: `${calculateTrend(thisMonthPayrollSum, previousMonthPayrollSum).toFixed(1)}%`,
          positive: calculateTrend(thisMonthPayrollSum, previousMonthPayrollSum) >= 0,
        },
        icon: IndianRupee,
      },
    ];
  } catch {
  }

  return (
    <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <StatCard key={card.title} {...card} />
      ))}
    </section>
  );
}

async function ChartsSection() {
  const emptyData: AttendancePoint[] = ["Mon", "Tue", "Wed", "Thu", "Fri"].map((day) => ({
    day,
    present: 0,
    absent: 0,
    on_leave: 0,
  }));

  let departmentHeadcount: Array<{ department: string; count: number }> = [];
  let attendanceData: AttendancePoint[] = emptyData;

  try {
    const supabase = await createClient();
    const today = new Date();
    const weekStart = startOfWeek(today, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(today, { weekStartsOn: 1 });

    const [departmentRows, attendanceRows] = await Promise.all([
      supabase.from("employees").select("department_id, departments(name)").eq("status", "active"),
      supabase
        .from("attendance")
        .select("date, status")
        .gte("date", format(weekStart, "yyyy-MM-dd"))
        .lte("date", format(weekEnd, "yyyy-MM-dd")),
    ]);

    const departmentCounts = new Map<string, number>();
    (departmentRows.data ?? []).forEach((row) => {
      const department = asObject<{ name: string | null }>(row.departments);
      const departmentName = department?.name ?? "Unassigned";
      departmentCounts.set(departmentName, (departmentCounts.get(departmentName) ?? 0) + 1);
    });

    departmentHeadcount = Array.from(departmentCounts.entries())
      .map(([department, count]) => ({ department, count }))
      .sort((a, b) => b.count - a.count);

    const baseWeekData: AttendancePoint[] = eachDayOfInterval({ start: weekStart, end: weekEnd }).map((day) => ({
      day: format(day, "EEE"),
      present: 0,
      absent: 0,
      on_leave: 0,
    }));

    (attendanceRows.data ?? []).forEach((row) => {
      const index = baseWeekData.findIndex((item) => item.day === format(new Date(row.date), "EEE"));
      if (index === -1) {
        return;
      }
      if (row.status === "present") {
        baseWeekData[index].present += 1;
      } else if (row.status === "absent") {
        baseWeekData[index].absent += 1;
      } else if (row.status === "on_leave") {
        baseWeekData[index].on_leave += 1;
      }
    });
    attendanceData = baseWeekData;
  } catch {
  }

  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Department Headcount</CardTitle>
        </CardHeader>
        <CardContent>
          {departmentHeadcount.length > 0 ? (
            <DepartmentHeadcountChart data={departmentHeadcount} />
          ) : (
            <p className="text-center text-sm text-muted-foreground">No data available. Set up Supabase to see department information.</p>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Attendance Overview This Week</CardTitle>
        </CardHeader>
        <CardContent>
          <AttendanceOverviewChart data={attendanceData} />
        </CardContent>
      </Card>
    </section>
  );
}

async function TablesSection() {
  let leaveRows: LeaveRow[] = [];
  let joiningRows: JoiningRow[] = [];

  try {
    const supabase = await createClient();

    const [leaveRowsResponse, joiningRowsResponse] = await Promise.all([
      supabase
        .from("leave_requests")
        .select("id, leave_type, start_date, end_date, status, employees(id, full_name, avatar_url)")
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(5),
      supabase
        .from("employees")
        .select("id, first_name, last_name, avatar_url, date_of_joining, departments(name), designations(title)")
        .order("date_of_joining", { ascending: false })
        .limit(5),
    ]);

    leaveRows = (leaveRowsResponse.data ?? []) as LeaveRow[];
    joiningRows = (joiningRowsResponse.data ?? []) as JoiningRow[];
  } catch {
  }

  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Recent Leave Requests</CardTitle>
        </CardHeader>
        <CardContent>
          {leaveRows.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground">No data available. Set up Supabase to see leave requests.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leaveRows.map((row) => {
                  const employee = asObject<{ id: string; full_name: string | null; avatar_url: string | null }>(row.employees);
                  const name = employee?.full_name ?? "Unknown";
                  return (
                    <TableRow key={row.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar size="sm">
                            <AvatarImage src={employee?.avatar_url ?? undefined} alt={name} />
                            <AvatarFallback>{getInitials(name)}</AvatarFallback>
                          </Avatar>
                          <span>{name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="capitalize">{row.leave_type.replaceAll("_", " ")}</TableCell>
                      <TableCell>{`${formatDate(row.start_date)} - ${formatDate(row.end_date)}`}</TableCell>
                      <TableCell>
                        <Badge className={cn("capitalize", getStatusColor(row.status))}>
                          {row.status.replaceAll("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm">Approve</Button>
                          <Button variant="destructive" size="sm">Reject</Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Joinings</CardTitle>
        </CardHeader>
        <CardContent>
          {joiningRows.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground">No data available. Set up Supabase to see recent joinings.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Avatar</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Designation</TableHead>
                  <TableHead>Joined Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {joiningRows.map((row) => {
                  const department = asObject<{ name: string | null }>(row.departments);
                  const designation = asObject<{ title: string | null }>(row.designations);
                  const fullName = `${row.first_name} ${row.last_name}`.trim();

                  return (
                    <TableRow key={row.id}>
                      <TableCell>
                        <Avatar size="sm">
                          <AvatarImage src={row.avatar_url ?? undefined} alt={fullName} />
                          <AvatarFallback>{getInitials(fullName)}</AvatarFallback>
                        </Avatar>
                      </TableCell>
                      <TableCell>{fullName}</TableCell>
                      <TableCell>{department?.name ?? "-"}</TableCell>
                      <TableCell>{designation?.title ?? "-"}</TableCell>
                      <TableCell>{formatDate(row.date_of_joining)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </section>
  );
}

function QuickActionsSection() {
  const actions = [
    { label: "Add New Employee", href: "/employees/new", icon: Plus },
    { label: "Approve Leaves", href: "/leaves?status=pending", icon: UserCheck },
    { label: "Run Payroll", href: "/payroll", icon: Receipt },
    { label: "Post Job Opening", href: "/recruitment/new", icon: Briefcase },
  ];

  return (
    <section>
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {actions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.label}
                  href={action.href}
                  className="inline-flex h-9 items-center justify-start gap-2 rounded-lg border border-input bg-transparent px-4 py-2 text-sm font-medium shadow-xs transition-colors hover:bg-accent hover:text-accent-foreground"
                >
                  <Icon className="size-4" />
                  {action.label}
                </Link>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

async function EmployeeStatsSection({ employeeId }: { employeeId?: string }) {
  const stats = {
    todayStatus: "not marked",
    pendingLeaves: 0,
    monthlyNetSalary: 0,
  };

  try {
    if (!employeeId) {
      return (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <StatCard title="Today Status" value={stats.todayStatus} trend={{ value: "0%", positive: false }} icon={Clock3} />
          <StatCard title="Pending Leaves" value={formatNumber(stats.pendingLeaves)} trend={{ value: "0%", positive: false }} icon={CalendarCheck} />
          <StatCard title="This Month Salary" value={formatCurrency(stats.monthlyNetSalary)} trend={{ value: "0%", positive: false }} icon={IndianRupee} />
        </section>
      );
    }

    const supabase = await createClient();
    const today = new Date();
    const todayIso = format(today, "yyyy-MM-dd");

    const [todayAttendance, pendingLeaves, payrollRows] = await Promise.all([
      supabase
        .from("attendance")
        .select("status")
        .eq("employee_id", employeeId)
        .eq("date", todayIso)
        .maybeSingle(),
      supabase
        .from("leave_requests")
        .select("id", { count: "exact", head: true })
        .eq("employee_id", employeeId)
        .eq("status", "pending"),
      supabase
        .from("payroll")
        .select("net_salary")
        .eq("employee_id", employeeId)
        .eq("month", today.getMonth() + 1)
        .eq("year", today.getFullYear())
        .neq("status", "cancelled"),
    ]);

    stats.todayStatus = (todayAttendance.data?.status ?? "not marked").replaceAll("_", " ");
    stats.pendingLeaves = pendingLeaves.count ?? 0;
    stats.monthlyNetSalary = (payrollRows.data ?? []).reduce((sum, row) => sum + Number(row.net_salary ?? 0), 0);
  } catch {
  }

  return (
    <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
      <StatCard title="Today Status" value={stats.todayStatus} trend={{ value: "0%", positive: stats.todayStatus === "present" }} icon={Clock3} />
      <StatCard title="Pending Leaves" value={formatNumber(stats.pendingLeaves)} trend={{ value: "0%", positive: false }} icon={CalendarCheck} />
      <StatCard title="This Month Salary" value={formatCurrency(stats.monthlyNetSalary)} trend={{ value: "0%", positive: true }} icon={IndianRupee} />
    </section>
  );
}

function EmployeeQuickActionsSection() {
  const actions = [
    { label: "My Profile", href: "/profile", icon: UserCircle2 },
    { label: "My Attendance", href: "/attendance", icon: Clock3 },
    { label: "My Leaves", href: "/leaves/my", icon: CalendarCheck },
    { label: "My Payroll", href: "/payroll/my", icon: Receipt },
  ];

  return (
    <section>
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {actions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.label}
                  href={action.href}
                  className="inline-flex h-9 items-center justify-start gap-2 rounded-lg border border-input bg-transparent px-4 py-2 text-sm font-medium shadow-xs transition-colors hover:bg-accent hover:text-accent-foreground"
                >
                  <Icon className="size-4" />
                  {action.label}
                </Link>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

export async function AdminDashboardContent() {
  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" description="Organization overview and quick operations." />

      <SelfAttendanceCard />

      <Suspense fallback={<LoadingSkeleton className="h-48" />}>
        <StatsSection />
      </Suspense>

      <Suspense fallback={<LoadingSkeleton className="h-96" />}>
        <ChartsSection />
      </Suspense>

      <Suspense fallback={<LoadingSkeleton className="h-96" />}>
        <TablesSection />
      </Suspense>

      <Suspense fallback={<LoadingSkeleton className="h-36" />}>
        <QuickActionsSection />
      </Suspense>
    </div>
  );
}

export async function EmployeeDashboardContent({ employeeId }: { employeeId?: string }) {
  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" description="Your attendance, leaves, and payroll overview." />

      <SelfAttendanceCard />

      <Suspense fallback={<LoadingSkeleton className="h-48" />}>
        <EmployeeStatsSection employeeId={employeeId} />
      </Suspense>

      <Suspense fallback={<LoadingSkeleton className="h-36" />}>
        <EmployeeQuickActionsSection />
      </Suspense>
    </div>
  );
}
