import { z } from "zod";

export const employeeSchema = z.object({
  first_name: z.string().min(1),
  last_name: z.string().min(1),
  email: z.string().email(),
});

export type EmployeeSchema = z.infer<typeof employeeSchema>;
