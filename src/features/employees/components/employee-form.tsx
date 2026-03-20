"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { AvatarUpload } from "@/components/shared/avatar-upload";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { employeeSchema, type EmployeeSchema } from "@/features/employees/schemas/employee-schema";
import type { EmployeeFormOptions } from "@/features/employees/types/employee.types";
import { createEmployeeAction, updateEmployeeAction } from "@/features/employees/actions/employee-actions";

type EmployeeFormProps = {
  mode: "create" | "edit";
  employeeId?: string;
  options: EmployeeFormOptions;
  initialValues?: Partial<EmployeeSchema>;
};

const defaultValues: EmployeeSchema = {
  first_name: "",
  last_name: "",
  email: "",
  personal_email: "",
  phone: "",
  date_of_birth: "",
  gender: "",
  nationality: "",
  marital_status: "",
  avatar_url: "",
  department_id: "",
  designation_id: "",
  reports_to: "",
  employment_type: "full_time",
  status: "active",
  date_of_joining: "",
  date_of_leaving: "",
  branch: "",
  work_location: "",
  notice_period_days: 30,
  base_salary: 0,
  currency: "INR",
  bank_name: "",
  bank_account_number: "",
  bank_ifsc_code: "",
  pan_number: "",
  emergency_contact_name: "",
  emergency_contact_phone: "",
  emergency_contact_relation: "",
  resume_url: "",
  offer_letter_url: "",
};

export function EmployeeForm({ mode, employeeId, options, initialValues }: EmployeeFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<EmployeeSchema>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      ...defaultValues,
      ...initialValues,
    },
    mode: "onBlur",
  });

  const selectedDepartment = useWatch({ control: form.control, name: "department_id" });
  const avatarUrl = useWatch({ control: form.control, name: "avatar_url" });
  const availableDesignations = useMemo(() => {
    if (!selectedDepartment) {
      return options.designations;
    }
    return options.designations.filter((item) => item.department_id === selectedDepartment);
  }, [options.designations, selectedDepartment]);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!form.formState.isDirty) {
        return;
      }
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [form.formState.isDirty]);

  const onSubmit = form.handleSubmit(async (values) => {
    setIsSubmitting(true);
    const result = mode === "create" ? await createEmployeeAction(values) : await updateEmployeeAction(employeeId ?? "", values);
    setIsSubmitting(false);

    if (!result.success) {
      if (result.fieldErrors) {
        Object.entries(result.fieldErrors).forEach(([key, message]) => {
          form.setError(key as keyof EmployeeSchema, { message });
        });
      }
      toast.error(result.message ?? "Could not save employee");
      return;
    }

    toast.success(mode === "create" ? "Employee created successfully" : "Employee updated successfully");
    router.push(`/employees/${result.id}`);
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="md:col-span-2">
            <AvatarUpload value={avatarUrl || undefined} onChange={(value) => form.setValue("avatar_url", value, { shouldDirty: true })} />
          </div>

          <div>
            <label className="text-sm">First Name *</label>
            <Input {...form.register("first_name")} />
            <p className="text-xs text-destructive">{form.formState.errors.first_name?.message}</p>
          </div>
          <div>
            <label className="text-sm">Last Name *</label>
            <Input {...form.register("last_name")} />
            <p className="text-xs text-destructive">{form.formState.errors.last_name?.message}</p>
          </div>
          <div>
            <label className="text-sm">Email *</label>
            <Input type="email" {...form.register("email")} />
            <p className="text-xs text-destructive">{form.formState.errors.email?.message}</p>
          </div>
          <div>
            <label className="text-sm">Personal Email</label>
            <Input type="email" {...form.register("personal_email")} />
          </div>
          <div>
            <label className="text-sm">Phone *</label>
            <Input {...form.register("phone")} />
            <p className="text-xs text-destructive">{form.formState.errors.phone?.message}</p>
          </div>
          <div>
            <label className="text-sm">Date of Birth</label>
            <Input type="date" {...form.register("date_of_birth")} />
          </div>
          <div>
            <label className="text-sm">Gender</label>
            <select {...form.register("gender")} className="h-9 w-full rounded-lg border bg-background px-3 text-sm">
              <option value="">Select</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
              <option value="prefer_not_to_say">Prefer not to say</option>
            </select>
          </div>
          <div>
            <label className="text-sm">Nationality</label>
            <Input {...form.register("nationality")} />
          </div>
          <div>
            <label className="text-sm">Marital Status</label>
            <Input {...form.register("marital_status")} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Employment Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <label className="text-sm">Department *</label>
            <select {...form.register("department_id")} className="h-9 w-full rounded-lg border bg-background px-3 text-sm">
              <option value="">Select department</option>
              {options.departments.map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
            <p className="text-xs text-destructive">{form.formState.errors.department_id?.message}</p>
          </div>
          <div>
            <label className="text-sm">Designation *</label>
            <select {...form.register("designation_id")} className="h-9 w-full rounded-lg border bg-background px-3 text-sm">
              <option value="">Select designation</option>
              {availableDesignations.map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
            <p className="text-xs text-destructive">{form.formState.errors.designation_id?.message}</p>
          </div>
          <div>
            <label className="text-sm">Reports To</label>
            <select {...form.register("reports_to")} className="h-9 w-full rounded-lg border bg-background px-3 text-sm">
              <option value="">Select manager</option>
              {options.reportsToEmployees.map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm">Employment Type *</label>
            <select {...form.register("employment_type")} className="h-9 w-full rounded-lg border bg-background px-3 text-sm">
              <option value="full_time">Full Time</option>
              <option value="part_time">Part Time</option>
              <option value="contract">Contract</option>
              <option value="intern">Intern</option>
              <option value="probation">Probation</option>
            </select>
          </div>
          <div>
            <label className="text-sm">Status</label>
            <select {...form.register("status")} className="h-9 w-full rounded-lg border bg-background px-3 text-sm">
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="on_leave">On Leave</option>
              <option value="terminated">Terminated</option>
              <option value="resigned">Resigned</option>
            </select>
          </div>
          <div>
            <label className="text-sm">Date of Joining *</label>
            <Input type="date" {...form.register("date_of_joining")} />
            <p className="text-xs text-destructive">{form.formState.errors.date_of_joining?.message}</p>
          </div>
          <div>
            <label className="text-sm">Date of Leaving</label>
            <Input type="date" {...form.register("date_of_leaving")} />
          </div>
          <div>
            <label className="text-sm">Branch</label>
            <Input {...form.register("branch")} />
          </div>
          <div>
            <label className="text-sm">Work Location</label>
            <Input {...form.register("work_location")} />
          </div>
          <div>
            <label className="text-sm">Notice Period (days)</label>
            <Input type="number" {...form.register("notice_period_days", { valueAsNumber: true })} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Compensation</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <label className="text-sm">Base Salary</label>
            <Input type="number" step="0.01" {...form.register("base_salary", { valueAsNumber: true })} />
          </div>
          <div>
            <label className="text-sm">Currency</label>
            <select {...form.register("currency")} className="h-9 w-full rounded-lg border bg-background px-3 text-sm">
              <option value="INR">INR</option>
              <option value="USD">USD</option>
              <option value="AED">AED</option>
              <option value="EUR">EUR</option>
            </select>
          </div>
          <p className="text-xs text-muted-foreground md:col-span-2">Detailed salary structure configured in Payroll module.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Bank Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <label className="text-sm">Bank Name</label>
            <Input {...form.register("bank_name")} />
          </div>
          <div>
            <label className="text-sm">Bank Account Number</label>
            <Input {...form.register("bank_account_number")} />
          </div>
          <div>
            <label className="text-sm">IFSC Code</label>
            <Input {...form.register("bank_ifsc_code")} />
          </div>
          <div>
            <label className="text-sm">PAN Number</label>
            <Input {...form.register("pan_number")} />
          </div>
          <p className="text-xs text-muted-foreground md:col-span-2">This information is confidential and encrypted.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Emergency Contact</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div>
            <label className="text-sm">Name</label>
            <Input {...form.register("emergency_contact_name")} />
          </div>
          <div>
            <label className="text-sm">Phone</label>
            <Input {...form.register("emergency_contact_phone")} />
          </div>
          <div>
            <label className="text-sm">Relation</label>
            <Input {...form.register("emergency_contact_relation")} />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={isSubmitting}>
          <Save className="size-4" />
          {isSubmitting ? "Saving..." : mode === "create" ? "Create Employee" : "Save Changes"}
        </Button>
      </div>
    </form>
  );
}
