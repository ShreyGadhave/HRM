"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createJobOpeningAction, updateJobOpeningAction } from "@/features/recruitment/actions/recruitment-actions";
import { jobOpeningSchema, type JobOpeningInput } from "@/features/recruitment/schemas/recruitment-schema";

type FormOptions = {
  departments: Array<{ id: string; name: string }>;
  designations: Array<{ id: string; title: string; department_id: string | null }>;
};

type JobOpeningFormProps = {
  mode: "create" | "edit";
  jobId?: string;
  options: FormOptions;
  initialValues?: Partial<JobOpeningInput>;
};

const defaultValues: JobOpeningInput = {
  title: "",
  department_id: "",
  designation_id: "",
  num_positions: 1,
  employment_type: "full_time",
  min_experience_years: 0,
  max_experience_years: 10,
  min_salary: undefined,
  max_salary: undefined,
  job_description: "",
  requirements: "",
  location: "",
  closing_date: "",
};

export function JobOpeningForm({ mode, jobId, options, initialValues }: JobOpeningFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<JobOpeningInput>({
    resolver: zodResolver(jobOpeningSchema),
    defaultValues: {
      ...defaultValues,
      ...initialValues,
    },
    mode: "onBlur",
  });

  const selectedDepartment = useWatch({ control: form.control, name: "department_id" });
  const filteredDesignations = useMemo(() => {
    if (!selectedDepartment) return options.designations;
    return options.designations.filter((item) => item.department_id === selectedDepartment);
  }, [options.designations, selectedDepartment]);

  const onSubmit = form.handleSubmit(async (values) => {
    setIsSubmitting(true);
    const result = mode === "create" ? await createJobOpeningAction(values) : await updateJobOpeningAction(jobId ?? "", values);
    setIsSubmitting(false);

    if (!result.success) {
      toast.error(result.message ?? "Could not save job opening");
      return;
    }

    toast.success(mode === "create" ? "Job opening created" : "Job opening updated");
    router.push("/recruitment");
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Job Opening Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <label className="text-sm">Title *</label>
            <Input {...form.register("title")} />
            <p className="text-xs text-destructive">{form.formState.errors.title?.message}</p>
          </div>
          <div>
            <label className="text-sm">Department *</label>
            <select {...form.register("department_id")} className="h-9 w-full rounded-lg border bg-background px-3 text-sm">
              <option value="">Select department</option>
              {options.departments.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <p className="text-xs text-destructive">{form.formState.errors.department_id?.message}</p>
          </div>
          <div>
            <label className="text-sm">Designation *</label>
            <select {...form.register("designation_id")} className="h-9 w-full rounded-lg border bg-background px-3 text-sm">
              <option value="">Select designation</option>
              {filteredDesignations.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
            <p className="text-xs text-destructive">{form.formState.errors.designation_id?.message}</p>
          </div>
          <div>
            <label className="text-sm">Number of positions *</label>
            <Input type="number" min={1} {...form.register("num_positions", { valueAsNumber: true })} />
            <p className="text-xs text-destructive">{form.formState.errors.num_positions?.message}</p>
          </div>
          <div>
            <label className="text-sm">Employment type *</label>
            <select {...form.register("employment_type")} className="h-9 w-full rounded-lg border bg-background px-3 text-sm">
              <option value="full_time">Full Time</option>
              <option value="part_time">Part Time</option>
              <option value="contract">Contract</option>
              <option value="intern">Intern</option>
              <option value="probation">Probation</option>
            </select>
          </div>
          <div>
            <label className="text-sm">Location</label>
            <Input {...form.register("location")} />
          </div>
          <div>
            <label className="text-sm">Min experience (years)</label>
            <Input type="number" min={0} step="0.5" {...form.register("min_experience_years", { valueAsNumber: true })} />
          </div>
          <div>
            <label className="text-sm">Max experience (years)</label>
            <Input type="number" min={0} step="0.5" {...form.register("max_experience_years", { valueAsNumber: true })} />
          </div>
          <div>
            <label className="text-sm">Min salary</label>
            <Input type="number" min={0} step="1000" {...form.register("min_salary", { valueAsNumber: true })} />
          </div>
          <div>
            <label className="text-sm">Max salary</label>
            <Input type="number" min={0} step="1000" {...form.register("max_salary", { valueAsNumber: true })} />
          </div>
          <div className="md:col-span-2">
            <label className="text-sm">Closing date</label>
            <Input type="date" {...form.register("closing_date")} />
          </div>
          <div className="md:col-span-2">
            <label className="text-sm">Job description</label>
            <Textarea rows={6} {...form.register("job_description")} />
          </div>
          <div className="md:col-span-2">
            <label className="text-sm">Requirements</label>
            <Textarea rows={6} {...form.register("requirements")} />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => router.push("/recruitment")}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {mode === "create" ? "Create Opening" : "Save Changes"}
        </Button>
      </div>
    </form>
  );
}
