"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  leaveApplySchema,
  leaveDecisionSchema,
  leaveHrQuerySchema,
  type LeaveApplyInput,
  type LeaveDecisionInput,
  type LeaveHrQueryInput,
} from "@/features/leaves/schemas/leave-schema";

type ActionResult = {
  success: boolean;
  message?: string;
};

type HrLeaveRow = {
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

type HrLeaveResult = {
  rows: HrLeaveRow[];
  counts: Record<"pending" | "approved" | "rejected" | "all", number>;
};

function calculateBusinessDays(startDate: string, endDate: string, halfDay: boolean) {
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

async function getCurrentProfile() {
  const supabase = await createClient();
  const userResponse = await supabase.auth.getUser();
  const userId = userResponse.data.user?.id;

  if (!userId) {
    return null;
  }

  const profileResponse = await supabase
    .from("profiles")
    .select("id, role, employee_id")
    .eq("id", userId)
    .maybeSingle();

  return profileResponse.data;
}

export async function fetchHrLeavesAction(input: Partial<LeaveHrQueryInput>): Promise<HrLeaveResult> {
  const query = leaveHrQuerySchema.parse(input);
  const supabase = await createClient();

  let rowsQuery = supabase
    .from("leave_requests")
    .select(
      "id, employee_id, leave_type, start_date, end_date, total_days, reason, status, employees!inner(full_name, avatar_url, department_id, departments(name))",
    )
    .order("created_at", { ascending: false });

  if (query.tab !== "all") {
    rowsQuery = rowsQuery.eq("status", query.tab);
  }
  if (query.leave_type) {
    rowsQuery = rowsQuery.eq("leave_type", query.leave_type);
  }
  if (query.department) {
    rowsQuery = rowsQuery.eq("employees.department_id", query.department);
  }
  if (query.from) {
    rowsQuery = rowsQuery.gte("start_date", query.from);
  }
  if (query.to) {
    rowsQuery = rowsQuery.lte("end_date", query.to);
  }

  const [rowsResponse, pendingCount, approvedCount, rejectedCount, allCount] = await Promise.all([
    rowsQuery,
    supabase.from("leave_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("leave_requests").select("id", { count: "exact", head: true }).eq("status", "approved"),
    supabase.from("leave_requests").select("id", { count: "exact", head: true }).eq("status", "rejected"),
    supabase.from("leave_requests").select("id", { count: "exact", head: true }),
  ]);

  const rows: HrLeaveRow[] = (rowsResponse.data ?? []).map((item) => {
    const employeeJoin = Array.isArray(item.employees) ? item.employees[0] : item.employees;
    const departmentJoin = employeeJoin?.departments;
    const department = Array.isArray(departmentJoin) ? departmentJoin[0] : departmentJoin;

    return {
      id: item.id,
      employee_id: item.employee_id,
      employee_name: employeeJoin?.full_name ?? "Unknown",
      employee_avatar_url: employeeJoin?.avatar_url ?? null,
      department_name: department?.name ?? "Unassigned",
      leave_type: item.leave_type,
      start_date: item.start_date,
      end_date: item.end_date,
      total_days: Number(item.total_days ?? 0),
      reason: item.reason,
      status: item.status,
    };
  });

  return {
    rows,
    counts: {
      pending: pendingCount.count ?? 0,
      approved: approvedCount.count ?? 0,
      rejected: rejectedCount.count ?? 0,
      all: allCount.count ?? 0,
    },
  };
}

export async function fetchMyLeavesAction() {
  const profile = await getCurrentProfile();
  if (!profile?.employee_id) {
    return {
      balances: [],
      history: [],
      upcoming: [],
    };
  }

  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);
  const year = new Date().getFullYear();

  const [balancesResponse, historyResponse, upcomingResponse] = await Promise.all([
    supabase.from("leave_balances").select("id, leave_type, allocated, used, pending, balance").eq("employee_id", profile.employee_id).eq("year", year),
    supabase
      .from("leave_requests")
      .select("id, leave_type, start_date, end_date, total_days, reason, status, created_at")
      .eq("employee_id", profile.employee_id)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("leave_requests")
      .select("id, leave_type, start_date, end_date, total_days, status")
      .eq("employee_id", profile.employee_id)
      .eq("status", "approved")
      .gte("start_date", today)
      .order("start_date", { ascending: true })
      .limit(5),
  ]);

  return {
    balances: balancesResponse.data ?? [],
    history: historyResponse.data ?? [],
    upcoming: upcomingResponse.data ?? [],
  };
}

export async function applyLeaveAction(input: LeaveApplyInput): Promise<ActionResult> {
  const parsed = leaveApplySchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0]?.message ?? "Invalid leave request" };
  }

  const profile = await getCurrentProfile();
  if (!profile?.employee_id) {
    return { success: false, message: "Employee profile not linked" };
  }

  const today = new Date();
  const start = new Date(parsed.data.start_date);
  const end = new Date(parsed.data.end_date);
  if (start < new Date(today.toDateString())) {
    return { success: false, message: "From date cannot be in the past" };
  }

  const totalDays = calculateBusinessDays(parsed.data.start_date, parsed.data.end_date, parsed.data.is_half_day);
  if (totalDays <= 0) {
    return { success: false, message: "Leave duration must be at least half day" };
  }

  const supabase = await createClient();

  const overlap = await supabase
    .from("leave_requests")
    .select("id")
    .eq("employee_id", profile.employee_id)
    .in("status", ["pending", "approved"])
    .lte("start_date", parsed.data.end_date)
    .gte("end_date", parsed.data.start_date)
    .limit(1);

  if ((overlap.data ?? []).length > 0) {
    return { success: false, message: "Leave dates overlap with an existing approved/pending request" };
  }

  const balance = await supabase
    .from("leave_balances")
    .select("id, allocated, used, pending")
    .eq("employee_id", profile.employee_id)
    .eq("leave_type", parsed.data.leave_type)
    .eq("year", new Date(parsed.data.start_date).getFullYear())
    .maybeSingle();

  if (!balance.data) {
    return { success: false, message: "Leave balance not configured for this leave type/year" };
  }

  const allocated = Number(balance.data.allocated ?? 0);
  const used = Number(balance.data.used ?? 0);
  const pending = Number(balance.data.pending ?? 0);

  if (used + pending + totalDays > allocated) {
    return { success: false, message: "Insufficient leave balance" };
  }

  const insertResponse = await supabase.from("leave_requests").insert({
    employee_id: profile.employee_id,
    leave_type: parsed.data.leave_type,
    start_date: parsed.data.start_date,
    end_date: parsed.data.end_date,
    total_days: totalDays,
    is_half_day: parsed.data.is_half_day,
    reason: parsed.data.reason,
    attachment_url: parsed.data.attachment_url ?? null,
    status: "pending",
  });

  if (insertResponse.error) {
    return { success: false, message: insertResponse.error.message };
  }

  const updateBalance = await supabase
    .from("leave_balances")
    .update({ pending: pending + totalDays })
    .eq("id", balance.data.id);

  if (updateBalance.error) {
    return { success: false, message: updateBalance.error.message };
  }

  const employee = await supabase.from("employees").select("reports_to, full_name").eq("id", profile.employee_id).maybeSingle();
  if (employee.data?.reports_to) {
    const managerProfile = await supabase
      .from("profiles")
      .select("id")
      .eq("employee_id", employee.data.reports_to)
      .maybeSingle();

    if (managerProfile.data?.id) {
      await supabase.from("notifications").insert({
        user_id: managerProfile.data.id,
        title: "New leave request",
        message: `${employee.data.full_name ?? "Employee"} applied for leave`,
        type: "info",
        link: "/leaves?tab=pending",
      });
    }
  }

  revalidatePath("/leaves");
  revalidatePath("/leaves/my");
  return { success: true, message: "Leave request submitted" };
}

export async function decideLeaveRequestsAction(input: LeaveDecisionInput): Promise<ActionResult> {
  const parsed = leaveDecisionSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0]?.message ?? "Invalid decision payload" };
  }

  if (parsed.data.decision === "rejected" && !parsed.data.rejection_reason?.trim()) {
    return { success: false, message: "Rejection reason is required" };
  }

  const profile = await getCurrentProfile();
  if (!profile?.employee_id || !profile.role) {
    return { success: false, message: "User context unavailable" };
  }

  const supabase = await createClient();
  const requests = await supabase
    .from("leave_requests")
    .select("id, employee_id, leave_type, total_days, status")
    .in("id", parsed.data.ids);

  if ((requests.data ?? []).length === 0) {
    return { success: false, message: "No leave requests found" };
  }

  const targetEmployeeIds = Array.from(new Set((requests.data ?? []).map((item) => item.employee_id)));
  const targetEmployees = await supabase
    .from("employees")
    .select("id, reports_to")
    .in("id", targetEmployeeIds);

  const managerByEmployeeId = new Map<string, string | null>(
    (targetEmployees.data ?? []).map((item) => [item.id, item.reports_to ?? null]),
  );

  const isHr = profile.role === "admin";

  for (const request of requests.data ?? []) {
    const directManagerId = managerByEmployeeId.get(request.employee_id);
    const isDirectManager = directManagerId === profile.employee_id;

    if (!isHr && !isDirectManager) {
      return { success: false, message: "You are not allowed to approve/reject one or more selected requests" };
    }

    if (request.status !== "pending") {
      continue;
    }

    if (parsed.data.decision === "approved") {
      const updateRequest = await supabase
        .from("leave_requests")
        .update({
          status: "approved",
          approved_by: profile.employee_id,
          approved_at: new Date().toISOString(),
          rejection_reason: null,
        })
        .eq("id", request.id);

      if (updateRequest.error) {
        return { success: false, message: updateRequest.error.message };
      }

      const balance = await supabase
        .from("leave_balances")
        .select("id, pending, used")
        .eq("employee_id", request.employee_id)
        .eq("leave_type", request.leave_type)
        .eq("year", new Date().getFullYear())
        .maybeSingle();

      if (balance.data) {
        const pending = Number(balance.data.pending ?? 0);
        const used = Number(balance.data.used ?? 0);
        await supabase
          .from("leave_balances")
          .update({
            pending: Math.max(0, pending - Number(request.total_days ?? 0)),
            used: used + Number(request.total_days ?? 0),
          })
          .eq("id", balance.data.id);
      }
    }

    if (parsed.data.decision === "rejected") {
      const updateRequest = await supabase
        .from("leave_requests")
        .update({
          status: "rejected",
          approved_by: profile.employee_id,
          approved_at: new Date().toISOString(),
          rejection_reason: parsed.data.rejection_reason,
        })
        .eq("id", request.id);

      if (updateRequest.error) {
        return { success: false, message: updateRequest.error.message };
      }

      const balance = await supabase
        .from("leave_balances")
        .select("id, pending")
        .eq("employee_id", request.employee_id)
        .eq("leave_type", request.leave_type)
        .eq("year", new Date().getFullYear())
        .maybeSingle();

      if (balance.data) {
        const pending = Number(balance.data.pending ?? 0);
        await supabase
          .from("leave_balances")
          .update({
            pending: Math.max(0, pending - Number(request.total_days ?? 0)),
          })
          .eq("id", balance.data.id);
      }
    }
  }

  revalidatePath("/leaves");
  revalidatePath("/leaves/my");
  return { success: true, message: `Leave request${parsed.data.ids.length > 1 ? "s" : ""} ${parsed.data.decision}` };
}
