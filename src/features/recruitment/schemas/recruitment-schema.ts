import { z } from "zod";

const optionalText = z.string().trim().optional().or(z.literal(""));

export const jobOpeningSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  department_id: z.string().trim().min(1, "Department is required"),
  designation_id: z.string().trim().min(1, "Designation is required"),
  num_positions: z.coerce.number().int().min(1, "At least one position is required"),
  employment_type: z.enum(["full_time", "part_time", "contract", "intern", "probation"]),
  min_experience_years: z.coerce.number().min(0).max(50).default(0),
  max_experience_years: z.coerce.number().min(0).max(50).default(10),
  min_salary: z.coerce.number().min(0).optional(),
  max_salary: z.coerce.number().min(0).optional(),
  job_description: optionalText,
  requirements: optionalText,
  location: optionalText,
  closing_date: optionalText,
});

export type JobOpeningInput = z.input<typeof jobOpeningSchema>;
