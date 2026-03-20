"use server";

import {
  applyLeaveAction,
  decideLeaveRequestsAction,
  fetchHrLeavesAction,
  fetchMyLeavesAction,
} from "@/features/leaves/actions/leave-actions";

type ActionResult = { success: boolean; message?: string };

export { fetchHrLeavesAction, fetchMyLeavesAction };

export async function applyLeave(formData: Parameters<typeof applyLeaveAction>[0]): Promise<ActionResult> {
  return applyLeaveAction(formData);
}

export async function approveLeave(leaveId: string, approverId: string): Promise<ActionResult> {
  void approverId;
  return decideLeaveRequestsAction({ ids: [leaveId], decision: "approved" });
}

export async function rejectLeave(leaveId: string, reason: string): Promise<ActionResult> {
  return decideLeaveRequestsAction({ ids: [leaveId], decision: "rejected", rejection_reason: reason });
}

export async function cancelLeave(leaveId: string): Promise<ActionResult> {
  return decideLeaveRequestsAction({ ids: [leaveId], decision: "rejected", rejection_reason: "Cancelled by requester" });
}
