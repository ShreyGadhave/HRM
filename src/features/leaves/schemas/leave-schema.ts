import { z } from "zod";

export const leaveApplySchema = z
  .object({
    leave_type: z.enum(["annual", "sick", "casual", "emergency", "maternity", "paternity", "unpaid"]),
    start_date: z.string().min(1, "From date is required"),
    end_date: z.string().min(1, "To date is required"),
    is_half_day: z.boolean().default(false),
    half_day_session: z.enum(["morning", "afternoon"]).optional(),
    reason: z.string().trim().min(10, "Reason must be at least 10 characters"),
    attachment_url: z.string().optional(),
  })
  .superRefine((value, ctx) => {
    const from = new Date(value.start_date);
    const to = new Date(value.end_date);

    if (to < from) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["end_date"],
        message: "To date must be after From date",
      });
    }

    if (value.is_half_day && !value.half_day_session) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["half_day_session"],
        message: "Select morning or afternoon",
      });
    }
  });

export const leaveDecisionSchema = z.object({
  ids: z.array(z.string().uuid()).min(1, "Select at least one request"),
  decision: z.enum(["approved", "rejected"]),
  rejection_reason: z.string().optional(),
});

export const leaveHrQuerySchema = z.object({
  tab: z.enum(["pending", "approved", "rejected", "all"]).default("pending"),
  department: z.string().optional(),
  leave_type: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
});

export type LeaveApplyInput = z.infer<typeof leaveApplySchema>;
export type LeaveDecisionInput = z.infer<typeof leaveDecisionSchema>;
export type LeaveHrQueryInput = z.infer<typeof leaveHrQuerySchema>;
