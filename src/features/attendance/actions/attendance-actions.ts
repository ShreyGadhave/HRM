"use server";

import { revalidatePath } from "next/cache";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { createClient } from "@/lib/supabase/server";

type AttendanceStatus = "present" | "absent" | "late" | "half_day" | "on_leave" | "holiday" | "work_from_home";

type ActionResult = {
  success: boolean;
  message?: string;
};

function minutesDiff(from: Date, to: Date) {
  return (to.getTime() - from.getTime()) / (1000 * 60);
}

function workingHours(checkIn?: string | null, checkOut?: string | null) {
  if (!checkIn || !checkOut) return 0;
  const diff = minutesDiff(new Date(checkIn), new Date(checkOut));
  if (diff <= 0) return 0;
  return Number((diff / 60).toFixed(2));
}

async function getCurrentProfile() {
  const supabase = await createClient();
  const userResult = await supabase.auth.getUser();
  const userId = userResult.data.user?.id;
  if (!userId) return null;

  const profileResult = await supabase.from("profiles").select("id, role, employee_id").eq("id", userId).maybeSingle();
  return profileResult.data;
}

export async function fetchTodayAttendanceAction() {
  const profile = await getCurrentProfile();
  if (!profile) {
    return [];
  }

  const supabase = await createClient();
  const today = format(new Date(), "yyyy-MM-dd");

  let employeesQuery = supabase
    .from("employees")
    .select("id, full_name, avatar_url, department_id, departments(name)")
    .eq("status", "active")
    .order("full_name", { ascending: true });

  let attendanceQuery = supabase
    .from("attendance")
    .select("employee_id, date, check_in, check_out, working_hours, status")
    .eq("date", today);

  let leaveQuery = supabase
    .from("leave_requests")
    .select("employee_id")
    .eq("status", "approved")
    .lte("start_date", today)
    .gte("end_date", today);

  if (profile.role !== "admin") {
    if (!profile.employee_id) {
      return [];
    }
    employeesQuery = employeesQuery.eq("id", profile.employee_id);
    attendanceQuery = attendanceQuery.eq("employee_id", profile.employee_id);
    leaveQuery = leaveQuery.eq("employee_id", profile.employee_id);
  }

  const [employeesResult, attendanceResult, leaveResult] = await Promise.all([employeesQuery, attendanceQuery, leaveQuery]);

  const attendanceByEmployee = new Map((attendanceResult.data ?? []).map((row) => [row.employee_id, row]));
  const onLeaveEmployeeIds = new Set((leaveResult.data ?? []).map((row) => row.employee_id));

  const rows = (employeesResult.data ?? []).map((employee) => {
    const attendance = attendanceByEmployee.get(employee.id);
    const departmentJoin = Array.isArray(employee.departments) ? employee.departments[0] : employee.departments;

    let status: AttendanceStatus = "absent";
    if (attendance?.status) status = attendance.status as AttendanceStatus;
    else if (onLeaveEmployeeIds.has(employee.id)) status = "on_leave";

    return {
      employee_id: employee.id,
      employee_name: employee.full_name,
      avatar_url: employee.avatar_url,
      department_name: departmentJoin?.name ?? "Unassigned",
      check_in: attendance?.check_in ?? null,
      check_out: attendance?.check_out ?? null,
      working_hours: attendance?.working_hours ?? workingHours(attendance?.check_in, attendance?.check_out),
      status,
    };
  });

  return rows;
}

export async function fetchMonthlyReportAction(employeeId: string, month: number, year: number) {
  const profile = await getCurrentProfile();
  if (!profile) {
    return { rows: [], summary: { presentDays: 0, absentDays: 0, lateArrivals: 0, avgHours: 0 } };
  }

  const scopedEmployeeId = profile.role === "admin" ? employeeId : profile.employee_id;
  if (!scopedEmployeeId) {
    return { rows: [], summary: { presentDays: 0, absentDays: 0, lateArrivals: 0, avgHours: 0 } };
  }

  const supabase = await createClient();
  const start = startOfMonth(new Date(year, month - 1, 1));
  const end = endOfMonth(new Date(year, month - 1, 1));

  const rowsResult = await supabase
    .from("attendance")
    .select("date, check_in, check_out, working_hours, status, late_entry")
    .eq("employee_id", scopedEmployeeId)
    .gte("date", format(start, "yyyy-MM-dd"))
    .lte("date", format(end, "yyyy-MM-dd"));

  const rows = rowsResult.data ?? [];
  const presentDays = rows.filter((row) => row.status === "present").length;
  const absentDays = rows.filter((row) => row.status === "absent").length;
  const lateArrivals = rows.filter((row) => row.late_entry).length;
  const avgHours =
    rows.length > 0
      ? Number((rows.reduce((sum, row) => sum + Number(row.working_hours ?? workingHours(row.check_in, row.check_out)), 0) / rows.length).toFixed(2))
      : 0;

  return {
    rows,
    summary: {
      presentDays,
      absentDays,
      lateArrivals,
      avgHours,
    },
  };
}

export async function fetchAttendanceLogAction(filters: {
  employeeId?: string;
  from?: string;
  to?: string;
  status?: string;
}) {
  const profile = await getCurrentProfile();
  if (!profile) {
    return [];
  }

  const supabase = await createClient();
  let query = supabase
    .from("attendance")
    .select("id, employee_id, date, check_in, check_out, working_hours, status, employees(full_name, department_id, departments(name))")
    .order("date", { ascending: false })
    .limit(300);

  if (profile.role === "admin") {
    if (filters.employeeId) query = query.eq("employee_id", filters.employeeId);
  } else {
    if (!profile.employee_id) {
      return [];
    }
    query = query.eq("employee_id", profile.employee_id);
  }
  if (filters.from) query = query.gte("date", filters.from);
  if (filters.to) query = query.lte("date", filters.to);
  if (filters.status) query = query.eq("status", filters.status);

  const result = await query;

  return (result.data ?? []).map((row) => {
    const employeeJoin = Array.isArray(row.employees) ? row.employees[0] : row.employees;
    const departmentJoin = employeeJoin?.departments;
    const department = Array.isArray(departmentJoin) ? departmentJoin[0] : departmentJoin;

    return {
      id: row.id,
      employee_id: row.employee_id,
      employee_name: employeeJoin?.full_name ?? "Unknown",
      department_name: department?.name ?? "Unassigned",
      date: row.date,
      check_in: row.check_in,
      check_out: row.check_out,
      working_hours: row.working_hours ?? workingHours(row.check_in, row.check_out),
      status: row.status,
    };
  });
}

export async function exportAttendanceCsvAction(filters: {
  employeeId?: string;
  from?: string;
  to?: string;
  status?: string;
}) {
  const rows = await fetchAttendanceLogAction(filters);
  const header = ["Employee", "Department", "Date", "Check In", "Check Out", "Working Hours", "Status"];
  const lines = rows.map((row) => [
    row.employee_name,
    row.department_name,
    row.date,
    row.check_in ?? "",
    row.check_out ?? "",
    String(row.working_hours ?? ""),
    row.status,
  ]);

  return [header, ...lines]
    .map((line) => line.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
    .join("\n");
}

export async function markAttendanceOverrideAction(input: {
  employee_id: string;
  date: string;
  status: AttendanceStatus;
  check_in?: string;
  check_out?: string;
}): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  if (!profile?.role || !["admin"].includes(profile.role)) {
    return { success: false, message: "Not authorized" };
  }

  const supabase = await createClient();

  const checkInIso = input.check_in ? `${input.date}T${input.check_in}:00` : null;
  const checkOutIso = input.check_out ? `${input.date}T${input.check_out}:00` : null;
  const hours = workingHours(checkInIso, checkOutIso);

  const upsertResult = await supabase.from("attendance").upsert(
    {
      employee_id: input.employee_id,
      date: input.date,
      status: input.status,
      check_in: checkInIso,
      check_out: checkOutIso,
      working_hours: hours,
      late_entry: input.status === "late",
    },
    { onConflict: "employee_id,date" },
  );

  if (upsertResult.error) {
    return { success: false, message: upsertResult.error.message };
  }

  revalidatePath("/attendance");
  return { success: true, message: "Attendance updated" };
}

export async function fetchMyTodayAttendanceAction() {
  const profile = await getCurrentProfile();
  if (!profile?.employee_id) {
    return { status: "absent", check_in: null, check_out: null, working_hours: 0 };
  }

  const supabase = await createClient();
  const today = format(new Date(), "yyyy-MM-dd");
  const result = await supabase
    .from("attendance")
    .select("status, check_in, check_out, working_hours")
    .eq("employee_id", profile.employee_id)
    .eq("date", today)
    .maybeSingle();

  if (!result.data) {
    return { status: "absent", check_in: null, check_out: null, working_hours: 0 };
  }

  return {
    status: result.data.status,
    check_in: result.data.check_in,
    check_out: result.data.check_out,
    working_hours: result.data.working_hours ?? workingHours(result.data.check_in, result.data.check_out),
  };
}

export async function selfCheckInAction(): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  if (!profile?.employee_id) {
    return { success: false, message: "Employee profile not linked" };
  }

  const supabase = await createClient();
  const now = new Date();
  const today = format(now, "yyyy-MM-dd");
  const currentIso = now.toISOString();

  const existing = await supabase
    .from("attendance")
    .select("id, check_in")
    .eq("employee_id", profile.employee_id)
    .eq("date", today)
    .maybeSingle();

  if (existing.data?.check_in) {
    return { success: false, message: "Already checked in for today" };
  }

  const officeStart = new Date(now);
  officeStart.setHours(9, 30, 0, 0);
  const lateEntry = now > officeStart;

  const upsert = await supabase.from("attendance").upsert(
    {
      employee_id: profile.employee_id,
      date: today,
      check_in: currentIso,
      status: lateEntry ? "late" : "present",
      late_entry: lateEntry,
    },
    { onConflict: "employee_id,date" },
  );

  if (upsert.error) {
    return { success: false, message: upsert.error.message };
  }

  revalidatePath("/");
  revalidatePath("/attendance");
  return { success: true, message: "Checked in" };
}

export async function selfCheckOutAction(): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  if (!profile?.employee_id) {
    return { success: false, message: "Employee profile not linked" };
  }

  const supabase = await createClient();
  const now = new Date();
  const today = format(now, "yyyy-MM-dd");
  const currentIso = now.toISOString();

  const existing = await supabase
    .from("attendance")
    .select("id, check_in, check_out")
    .eq("employee_id", profile.employee_id)
    .eq("date", today)
    .maybeSingle();

  if (!existing.data?.check_in) {
    return { success: false, message: "Please check in first" };
  }
  if (existing.data.check_out) {
    return { success: false, message: "Already checked out for today" };
  }

  const hours = workingHours(existing.data.check_in, currentIso);

  const update = await supabase
    .from("attendance")
    .update({ check_out: currentIso, working_hours: hours })
    .eq("id", existing.data.id);

  if (update.error) {
    return { success: false, message: update.error.message };
  }

  revalidatePath("/");
  revalidatePath("/attendance");
  return { success: true, message: "Checked out" };
}
