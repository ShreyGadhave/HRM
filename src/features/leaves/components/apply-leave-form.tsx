"use client";

import { useMemo } from "react";
import { differenceInBusinessDays, format } from "date-fns";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { applyLeave } from "@/features/leaves/actions/leave.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const schema = z.object({
  leave_type: z.enum(["casual", "annual", "sick", "emergency", "maternity", "paternity", "unpaid"]),
  start_date: z.string().min(1),
  end_date: z.string().min(1),
  is_half_day: z.boolean(),
  half_day_period: z.enum(["first_half", "second_half"]).optional(),
  reason: z.string().min(10, "Reason must be at least 10 characters"),
});

type Values = z.infer<typeof schema>;

type ApplyLeaveFormProps = {
  availableBalance: number;
};

export function ApplyLeaveForm({ availableBalance }: ApplyLeaveFormProps) {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      leave_type: "casual",
      start_date: format(new Date(), "yyyy-MM-dd"),
      end_date: format(new Date(), "yyyy-MM-dd"),
      is_half_day: false,
      reason: "",
    },
  });

  const startDate = useWatch({ control: form.control, name: "start_date" });
  const endDate = useWatch({ control: form.control, name: "end_date" });
  const isHalfDay = useWatch({ control: form.control, name: "is_half_day" });

  const totalDays = useMemo(() => {
    if (!startDate || !endDate) return 0;
    if (isHalfDay) return 0.5;
    return differenceInBusinessDays(new Date(endDate), new Date(startDate)) + 1;
  }, [endDate, isHalfDay, startDate]);

  const onSubmit = form.handleSubmit(async (values) => {
    if (totalDays > availableBalance) {
      form.setError("end_date", { message: "Insufficient leave balance" });
      return;
    }

    const result = await applyLeave({
      leave_type: values.leave_type,
      start_date: values.start_date,
      end_date: values.end_date,
      is_half_day: values.is_half_day,
      half_day_session: values.half_day_period === "second_half" ? "afternoon" : "morning",
      reason: values.reason,
    });
    if (!result.success) {
      toast.error(result.message ?? "Could not apply leave");
      return;
    }

    toast.success("Leave applied successfully");
    form.reset();
  });

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} className="space-y-4">
        <FormField
          control={form.control}
          name="leave_type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Leave type</FormLabel>
              <FormControl>
                <select className="h-9 w-full rounded-lg border bg-background px-3 text-sm" {...field}>
                  <option value="casual">Casual</option>
                  <option value="sick">Sick</option>
                  <option value="annual">Annual</option>
                  <option value="emergency">Emergency</option>
                  <option value="maternity">Maternity</option>
                  <option value="paternity">Paternity</option>
                  <option value="unpaid">Unpaid</option>
                </select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <FormField
            control={form.control}
            name="start_date"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Start date</FormLabel>
                <FormControl>
                  <Input type="date" min={format(new Date(), "yyyy-MM-dd")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="end_date"
            render={({ field }) => (
              <FormItem>
                <FormLabel>End date</FormLabel>
                <FormControl>
                  <Input type="date" min={startDate || format(new Date(), "yyyy-MM-dd")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="is_half_day"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="flex items-center gap-2">
                <input type="checkbox" checked={field.value} onChange={(event) => field.onChange(event.target.checked)} />
                Half day
              </FormLabel>
            </FormItem>
          )}
        />

        {isHalfDay ? (
          <FormField
            control={form.control}
            name="half_day_period"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Half day period</FormLabel>
                <FormControl>
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="radio"
                        checked={field.value === "first_half"}
                        onChange={() => field.onChange("first_half")}
                      />
                      First half
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="radio"
                        checked={field.value === "second_half"}
                        onChange={() => field.onChange("second_half")}
                      />
                      Second half
                    </label>
                  </div>
                </FormControl>
              </FormItem>
            )}
          />
        ) : null}

        <FormField
          control={form.control}
          name="reason"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Reason</FormLabel>
              <FormControl>
                <Textarea rows={4} placeholder="Enter leave reason" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <p className="text-sm text-muted-foreground">Total days: {totalDays}</p>

        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? <Loader2 className="size-4 animate-spin" /> : null}
          {form.formState.isSubmitting ? "Applying..." : "Apply Leave"}
        </Button>
      </form>
    </Form>
  );
}
