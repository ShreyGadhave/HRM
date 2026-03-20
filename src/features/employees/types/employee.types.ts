export type EmployeeStatus = "active" | "inactive" | "on_leave" | "terminated" | "resigned";
export type EmploymentType = "full_time" | "part_time" | "contract" | "intern" | "probation";

export type EmployeeListItem = {
  id: string;
  employee_number: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  department_id: string | null;
  department_name: string;
  designation_id: string | null;
  designation_title: string;
  employment_type: EmploymentType;
  status: EmployeeStatus;
  date_of_joining: string;
};

export type EmployeeListFilters = {
  q?: string;
  department?: string;
  designation?: string;
  status?: string;
  employmentType?: string;
  from?: string;
  to?: string;
  page: number;
  pageSize: number;
  sortBy: "full_name" | "date_of_joining" | "created_at";
  sortDir: "asc" | "desc";
};

export type EmployeeListResult = {
  rows: EmployeeListItem[];
  total: number;
  totalAll: number;
  page: number;
  pageSize: number;
};

export type EmployeeFormOption = {
  id: string;
  label: string;
  department_id?: string | null;
};

export type EmployeeFormOptions = {
  departments: EmployeeFormOption[];
  designations: EmployeeFormOption[];
  reportsToEmployees: EmployeeFormOption[];
};

export type EmployeeMutationResult = {
  success: boolean;
  id?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
};
