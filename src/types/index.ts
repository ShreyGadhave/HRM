export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: "employee" | "admin";
  avatar_url: string | null;
  employee_id: string | null;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  head_id?: string | null;
  description?: string | null;
  is_active?: boolean;
}

export interface Designation {
  id: string;
  title: string;
  department_id: string;
  level?: string | null;
}

export interface Employee {
  id: string;
  employee_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  department_id: string;
  designation_id: string;
  employment_type: "full_time" | "part_time" | "contract" | "intern";
  status: "active" | "inactive" | "on_leave" | "terminated";
  date_of_joining: string;
  date_of_leaving?: string | null;
  avatar_url?: string | null;
  created_at?: string;
}

export interface LeaveRequest {
  id: string;
  employee_id: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  total_days: number;
  status: "pending" | "approved" | "rejected" | "cancelled";
  reason: string;
  approved_by?: string | null;
  approved_at?: string | null;
  rejection_reason?: string | null;
}

export interface LeaveBalance {
  id: string;
  employee_id: string;
  leave_type: string;
  year: number;
  allocated: number;
  used: number;
  pending: number;
}

export interface AttendanceRecord {
  id: string;
  employee_id: string;
  date: string;
  status: "present" | "absent" | "leave" | "wfh" | "late";
  check_in?: string | null;
  check_out?: string | null;
}

export interface PayrollRecord {
  id: string;
  employee_id: string;
  month: number;
  year: number;
  gross_salary: number;
  total_deductions: number;
  net_salary: number;
  status: "draft" | "processed" | "paid";
}

export interface JobOpening {
  id: string;
  title: string;
  department_id: string;
  employment_type: string;
  location: string;
  status: "open" | "closed" | "draft";
  openings_count: number;
  posted_at?: string | null;
}

export interface JobApplicant {
  id: string;
  job_id: string;
  full_name: string;
  email: string;
  phone?: string | null;
  resume_url?: string | null;
  status: "applied" | "screening" | "interview" | "offer" | "hired" | "rejected";
  applied_at: string;
}
