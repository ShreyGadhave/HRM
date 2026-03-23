import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { CalendarClock, Download, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { EmployeeAttendanceCalendar } from "@/features/employees/components/employee-attendance-calendar";
import { EmployeePayrollTrend } from "@/features/employees/components/employee-payroll-trend";
import { EmployeeProfileCard } from "@/features/employees/components/employee-profile-card";

type EmployeeProfilePageProps = { params: Promise<{ id: string }> };

type DepartmentJoin = { name: string | null } | Array<{ name: string | null }> | null;
type DesignationJoin = { title: string | null } | Array<{ title: string | null }> | null;

function asObject<T>(value: T | T[] | null | undefined): T | null {
  if (!value) {
    return null;
  }
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function formatCurrencyINR(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
}

export default async function EmployeeProfilePage({ params }: EmployeeProfilePageProps) {
  const { id } = await params;
  const supabase = await createClient();
  const now = new Date();
  const auth = await supabase.auth.getUser();
  const currentUserId = auth.data.user?.id ?? null;

  if (!currentUserId) {
    notFound();
  }

  const profileResponse = await supabase.from("profiles").select("role").eq("id", currentUserId).maybeSingle();
  const isAdmin = profileResponse.data?.role === "admin";

  if (!isAdmin) {
    notFound();
  }

  const adminClient = createAdminClient();

  const [
    employeeResponse,
    leaveBalancesResponse,
    leaveHistoryResponse,
    attendanceResponse,
    payrollResponse,
    appraisalsResponse,
  ] = await Promise.all([
    adminClient
      .from("employees")
      .select(
        "id, employee_number, first_name, last_name, full_name, email, phone, avatar_url, status, employment_type, date_of_joining, date_of_birth, gender, nationality, marital_status, branch, work_location, notice_period_days, emergency_contact_name, emergency_contact_phone, emergency_contact_relation, reports_to, resume_url, offer_letter_url, departments(name), designations(title)",
      )
      .eq("id", id)
      .maybeSingle(),
    adminClient.from("leave_balances").select("id, leave_type, allocated, used, pending, balance").eq("employee_id", id).eq("year", now.getFullYear()),
    adminClient
      .from("leave_requests")
      .select("id, leave_type, start_date, end_date, status")
      .eq("employee_id", id)
      .order("created_at", { ascending: false })
      .limit(5),
    adminClient
      .from("attendance")
      .select("date, status")
      .eq("employee_id", id)
      .gte("date", format(new Date(now.getFullYear(), now.getMonth(), 1), "yyyy-MM-dd"))
      .lte("date", format(new Date(now.getFullYear(), now.getMonth() + 1, 0), "yyyy-MM-dd")),
    adminClient
      .from("payroll")
      .select("id, month, year, gross_salary, total_deductions, net_salary, status")
      .eq("employee_id", id)
      .order("year", { ascending: false })
      .order("month", { ascending: false })
      .limit(6),
    adminClient
      .from("appraisals")
      .select("id, self_rating, reviewer_rating, final_rating, status, submitted_at, reviewer_id, cycle_id")
      .eq("employee_id", id)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const employee = employeeResponse.data;
  if (!employee) {
    notFound();
  }

  const managerName = employee.reports_to
    ? (
        await adminClient
          .from("employees")
          .select("full_name")
          .eq("id", employee.reports_to)
          .maybeSingle()
      ).data?.full_name
    : null;

  const department = asObject<{ name: string | null }>(employee.departments as DepartmentJoin);
  const designation = asObject<{ title: string | null }>(employee.designations as DesignationJoin);
  const canTerminate = true;

  const payrollTrendData = (payrollResponse.data ?? [])
    .slice()
    .reverse()
    .map((item) => ({
      month: `${String(item.month).padStart(2, "0")}/${String(item.year).slice(-2)}`,
      net: Number(item.net_salary ?? 0),
    }));

  return (
    <div className="space-y-4">
      <div className="text-sm text-muted-foreground">
        <Link href="/" className="hover:underline">Dashboard</Link> / <Link href="/employees" className="hover:underline">Employees</Link> / {employee.full_name}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-1">
          <EmployeeProfileCard
            id={employee.id}
            fullName={employee.full_name}
            avatarUrl={employee.avatar_url}
            employeeNumber={employee.employee_number}
            designation={designation?.title ?? "Unassigned"}
            department={department?.name ?? "Unassigned"}
            status={employee.status}
            email={employee.email}
            phone={employee.phone}
            canTerminate={canTerminate}
          />
        </div>

        <div className="xl:col-span-2">
          <Tabs defaultValue="overview" className="w-full">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="leave-attendance">Leave & Attendance</TabsTrigger>
              <TabsTrigger value="payroll">Payroll</TabsTrigger>
              <TabsTrigger value="performance">Performance</TabsTrigger>
              <TabsTrigger value="documents">Documents</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="mt-4 space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Employment</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <p><span className="text-muted-foreground">Date of Joining:</span> {format(new Date(employee.date_of_joining), "dd MMM yyyy")}</p>
                  <p><span className="text-muted-foreground">Employment Type:</span> {employee.employment_type.replaceAll("_", " ")}</p>
                  <p><span className="text-muted-foreground">Branch:</span> {employee.branch ?? "-"}</p>
                  <p><span className="text-muted-foreground">Reports To:</span> {managerName ?? "-"}</p>
                  <p><span className="text-muted-foreground">Notice Period:</span> {employee.notice_period_days ?? 0} days</p>
                  <p><span className="text-muted-foreground">Work Location:</span> {employee.work_location ?? "-"}</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Personal & Emergency Contact</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <p><span className="text-muted-foreground">DOB:</span> {employee.date_of_birth ? format(new Date(employee.date_of_birth), "dd MMM yyyy") : "-"}</p>
                  <p><span className="text-muted-foreground">Gender:</span> {employee.gender ?? "-"}</p>
                  <p><span className="text-muted-foreground">Nationality:</span> {employee.nationality ?? "-"}</p>
                  <p><span className="text-muted-foreground">Marital Status:</span> {employee.marital_status ?? "-"}</p>
                  <p><span className="text-muted-foreground">Emergency Contact:</span> {employee.emergency_contact_name ?? "-"}</p>
                  <p><span className="text-muted-foreground">Emergency Phone:</span> {employee.emergency_contact_phone ?? "-"}</p>
                  <p><span className="text-muted-foreground">Relation:</span> {employee.emergency_contact_relation ?? "-"}</p>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="leave-attendance" className="mt-4 space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Leave Balance</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {(leaveBalancesResponse.data ?? [])
                    .filter((item) => ["annual", "sick", "casual"].includes(item.leave_type))
                    .map((item) => {
                      const allocated = Number(item.allocated ?? 0);
                      const used = Number(item.used ?? 0);
                      const progress = allocated > 0 ? Math.min(100, (used / allocated) * 100) : 0;
                      return (
                        <Card key={item.id} size="sm">
                          <CardContent className="pt-3 space-y-2">
                            <p className="font-medium capitalize">{item.leave_type}</p>
                            <Progress value={progress} />
                            <p className="text-xs text-muted-foreground">{used} / {allocated} days</p>
                          </CardContent>
                        </Card>
                      );
                    })}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Leave History</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Type</TableHead>
                        <TableHead>From</TableHead>
                        <TableHead>To</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(leaveHistoryResponse.data ?? []).map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="capitalize">{item.leave_type.replaceAll("_", " ")}</TableCell>
                          <TableCell>{format(new Date(item.start_date), "dd MMM yyyy")}</TableCell>
                          <TableCell>{format(new Date(item.end_date), "dd MMM yyyy")}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="capitalize">{item.status.replaceAll("_", " ")}</Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Attendance This Month</CardTitle>
                </CardHeader>
                <CardContent>
                  <EmployeeAttendanceCalendar entries={attendanceResponse.data ?? []} />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="payroll" className="mt-4 space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Last 6 Months Payslips</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Month</TableHead>
                        <TableHead>Gross</TableHead>
                        <TableHead>Deductions</TableHead>
                        <TableHead>Net</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Download</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(payrollResponse.data ?? []).map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>{`${String(item.month).padStart(2, "0")}/${item.year}`}</TableCell>
                          <TableCell>{formatCurrencyINR(Number(item.gross_salary ?? 0))}</TableCell>
                          <TableCell>{formatCurrencyINR(Number(item.total_deductions ?? 0))}</TableCell>
                          <TableCell>{formatCurrencyINR(Number(item.net_salary ?? 0))}</TableCell>
                          <TableCell><Badge variant="outline" className="capitalize">{item.status}</Badge></TableCell>
                          <TableCell>
                            <Button variant="outline" size="sm">
                              <Download className="size-4" />
                              PDF
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Net Salary Trend</CardTitle>
                </CardHeader>
                <CardContent>
                  <EmployeePayrollTrend data={payrollTrendData} />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="performance" className="mt-4 space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Latest Appraisal Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  {appraisalsResponse.data?.[0] ? (
                    <div className="space-y-2">
                      <p className="flex items-center gap-2">
                        <Star className="size-4" /> Final Rating: {appraisalsResponse.data[0].final_rating ?? "-"}
                      </p>
                      <p className="text-sm text-muted-foreground">Reviewer: {appraisalsResponse.data[0].reviewer_id ?? "-"}</p>
                      <p className="text-sm text-muted-foreground">Cycle: {appraisalsResponse.data[0].cycle_id ?? "-"}</p>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No appraisal submitted yet.</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Appraisal History</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {(appraisalsResponse.data ?? []).map((item) => (
                    <div key={item.id} className="rounded-lg border p-3 text-sm">
                      <div className="flex items-center justify-between">
                        <p className="font-medium">Status: {item.status}</p>
                        <Badge variant="outline">Final: {item.final_rating ?? "-"}</Badge>
                      </div>
                      <p className="text-muted-foreground">Submitted: {item.submitted_at ? format(new Date(item.submitted_at), "dd MMM yyyy") : "-"}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="documents" className="mt-4 space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Documents</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="rounded-lg border p-3 flex items-center justify-between">
                    <p>Resume</p>
                    {employee.resume_url ? <a href={employee.resume_url} target="_blank" className="underline" rel="noreferrer">Open</a> : <span className="text-muted-foreground">Not uploaded</span>}
                  </div>
                  <div className="rounded-lg border p-3 flex items-center justify-between">
                    <p>Offer Letter</p>
                    {employee.offer_letter_url ? <a href={employee.offer_letter_url} target="_blank" className="underline" rel="noreferrer">Open</a> : <span className="text-muted-foreground">Not uploaded</span>}
                  </div>
                  <div className="rounded-lg border p-3 flex items-center justify-between">
                    <p>ID Proof</p>
                    <span className="text-muted-foreground">Not uploaded</span>
                  </div>
                  <Button variant="outline">
                    <CalendarClock className="size-4" />
                    Upload New Document
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
