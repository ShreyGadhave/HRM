import { z } from "zod";

const optionalText = z.string().trim().optional().or(z.literal(""));

export const employeeSchema = z.object({
  first_name: z.string().trim().min(1, "First name is required"),
  last_name: z.string().trim().min(1, "Last name is required"),
  email: z.string().trim().email("Enter a valid email"),
  personal_email: optionalText,
  phone: z.string().trim().min(8, "Phone is required"),
  date_of_birth: optionalText,
  gender: optionalText,
  nationality: optionalText,
  marital_status: optionalText,
  avatar_url: optionalText,
  department_id: z.string().trim().min(1, "Department is required"),
  designation_id: z.string().trim().min(1, "Designation is required"),
  reports_to: optionalText,
  employment_type: z.string().trim().min(1, "Employment type is required"),
  status: z.string().trim().min(1).default("active"),
  date_of_joining: z.string().trim().min(1, "Date of joining is required"),
  date_of_leaving: optionalText,
  branch: optionalText,
  work_location: optionalText,
  notice_period_days: z.coerce.number().int().min(0).max(365).optional(),
  base_salary: z.coerce.number().min(0).optional(),
  currency: z.enum(["INR", "USD", "AED", "EUR"]).default("INR"),
  bank_name: optionalText,
  bank_account_number: optionalText,
  bank_ifsc_code: optionalText,
  pan_number: optionalText,
  emergency_contact_name: optionalText,
  emergency_contact_phone: optionalText,
  emergency_contact_relation: optionalText,
  resume_url: optionalText,
  offer_letter_url: optionalText,
});

export const employeeListQuerySchema = z.object({
  q: z.string().optional(),
  department: z.string().optional(),
  designation: z.string().optional(),
  status: z.string().optional(),
  employmentType: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  sortBy: z.enum(["full_name", "date_of_joining", "created_at"]).default("date_of_joining"),
  sortDir: z.enum(["asc", "desc"]).default("desc"),
});

export type EmployeeSchema = z.input<typeof employeeSchema>;
export type EmployeeListQuerySchema = z.infer<typeof employeeListQuerySchema>;
