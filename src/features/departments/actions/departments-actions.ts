"use server";

import { createClient } from "@/lib/supabase/server";

export async function fetchDepartmentsWithHeadcountAction() {
  const supabase = await createClient();

  // Fetch departments with head information
  const departmentsResult = await supabase.from("departments").select(
    `
      id, 
      name, 
      description,
      parent_department_id,
      is_active,
      head_id,
      head:employees!head_id(full_name)
    `
  ).eq("is_active", true).order("name", { ascending: true });

  if (departmentsResult.error) {
    return { success: false, data: [], message: departmentsResult.error.message };
  }

  // Fetch employee count for each department separately
  const employeeCountResult = await supabase
    .from("employees")
    .select("department_id", { count: "exact" })
    .eq("status", "active");

  if (employeeCountResult.error) {
    return { success: false, data: [], message: employeeCountResult.error.message };
  }

  // Count employees per department
  const countMap = new Map<string, number>();
  employeeCountResult.data?.forEach((emp: any) => {
    const deptId = emp.department_id;
    countMap.set(deptId, (countMap.get(deptId) || 0) + 1);
  });

  // Add headcount to each department
  const departments = departmentsResult.data?.map((dept: any) => ({
    ...dept,
    headcount: countMap.get(dept.id) || 0,
    head_name: dept.head?.[0]?.full_name || "No Head",
  })) || [];

  return { success: true, data: departments };
}

export async function fetchParentDepartmentsAction() {
  const supabase = await createClient();

  const result = await supabase
    .from("departments")
    .select("id, name")
    .is("parent_department_id", null)
    .eq("is_active", true)
    .order("name", { ascending: true });

  return result.data || [];
}
