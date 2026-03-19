export type EmployeeStatus = "active" | "inactive" | "on_leave" | "terminated" | "resigned";

export type Employee = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  status: EmployeeStatus;
};
