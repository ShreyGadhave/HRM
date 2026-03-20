"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { EmployeeFormOption } from "@/features/employees/types/employee.types";

type EmployeeFiltersProps = {
  search: string;
  department: string;
  designation: string;
  status: string;
  employmentType: string;
  from: string;
  to: string;
  departments: EmployeeFormOption[];
  designations: EmployeeFormOption[];
  onSearchChange: (value: string) => void;
  onDepartmentChange: (value: string) => void;
  onDesignationChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onEmploymentTypeChange: (value: string) => void;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  onClear: () => void;
};

export function EmployeeFilters({
  search,
  department,
  designation,
  status,
  employmentType,
  from,
  to,
  departments,
  designations,
  onSearchChange,
  onDepartmentChange,
  onDesignationChange,
  onStatusChange,
  onEmploymentTypeChange,
  onFromChange,
  onToChange,
  onClear,
}: EmployeeFiltersProps) {
  const filteredDesignations = department
    ? designations.filter((item) => item.department_id === department)
    : designations;

  return (
    <Card>
      <CardContent className="pt-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-6">
          <Input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search name, email, employee #"
            aria-label="Search employees"
          />

          <select
            value={department}
            onChange={(event) => onDepartmentChange(event.target.value)}
            className="h-9 rounded-lg border bg-background px-3 text-sm"
            aria-label="Filter by department"
          >
            <option value="">All Departments</option>
            {departments.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>

          <select
            value={designation}
            onChange={(event) => onDesignationChange(event.target.value)}
            className="h-9 rounded-lg border bg-background px-3 text-sm"
            aria-label="Filter by designation"
          >
            <option value="">All Designations</option>
            {filteredDesignations.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(event) => onStatusChange(event.target.value)}
            className="h-9 rounded-lg border bg-background px-3 text-sm"
            aria-label="Filter by status"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="on_leave">On Leave</option>
            <option value="terminated">Terminated</option>
            <option value="resigned">Resigned</option>
          </select>

          <select
            value={employmentType}
            onChange={(event) => onEmploymentTypeChange(event.target.value)}
            className="h-9 rounded-lg border bg-background px-3 text-sm"
            aria-label="Filter by employment type"
          >
            <option value="">All Employment Types</option>
            <option value="full_time">Full Time</option>
            <option value="part_time">Part Time</option>
            <option value="contract">Contract</option>
            <option value="intern">Intern</option>
            <option value="probation">Probation</option>
          </select>

          <div className="flex items-center gap-2">
            <Input type="date" value={from} onChange={(event) => onFromChange(event.target.value)} aria-label="Joining date from" />
            <Input type="date" value={to} onChange={(event) => onToChange(event.target.value)} aria-label="Joining date to" />
          </div>
        </div>

        <div className="mt-3">
          <Button type="button" variant="ghost" onClick={onClear}>
            <X className="size-4" />
            Clear all filters
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
