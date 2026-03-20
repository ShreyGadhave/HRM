import { z } from "zod";

const optionalString = z.string().trim().optional().or(z.literal(""));

export const employeeSchema = z.object({
  first_name: z.string().trim().min(1),
  last_name: z.string().trim().min(1),
  email: z.string().trim().email(),
  personal_email: optionalString,
  phone: optionalString,
  date_of_birth: optionalString,
  gender: optionalString,
  nationality: optionalString,
  marital_status: optionalString,
  department_id: z.string().trim().min(1),
  designation_id: z.string().trim().min(1),
  reports_to: optionalString,
  employment_type: z.string().trim().min(1),
  status: z.string().trim().min(1),
  date_of_joining: z.string().trim().min(1),
  date_of_leaving: optionalString,
  branch: optionalString,
  work_location: optionalString,
  notice_period: z.coerce.number().int().min(0).default(30),
  base_salary: z.coerce.number().min(0).default(0),
  currency: z.string().trim().default("INR"),
  bank_name: optionalString,
  bank_account: optionalString,
  bank_ifsc: optionalString,
  pan_number: optionalString,
  emergency_name: optionalString,
  emergency_phone: optionalString,
  emergency_rel: optionalString,
});

export type EmployeeSchemaValues = z.infer<typeof employeeSchema>;
