"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Building2 } from "lucide-react";

export interface Department {
  id: string;
  name: string;
  description?: string;
  parent_department_id?: string | null;
  head_name: string;
  headcount: number;
}

interface DepartmentsListProps {
  departments: Department[];
  isAdmin: boolean;
}

export function DepartmentsList({ departments, isAdmin }: DepartmentsListProps) {
  if (departments.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center py-8">
            <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
            <p className="text-muted-foreground">No departments found</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {departments.map((department) => (
        <Card key={department.id} className="hover:shadow-md transition-shadow">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <CardTitle className="text-lg">{department.name}</CardTitle>
                {department.description && (
                  <CardDescription className="mt-1">{department.description}</CardDescription>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Department Head */}
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Department Head</p>
              <p className="text-sm">{department.head_name}</p>
            </div>

            {/* Headcount */}
            <div className="flex items-center gap-2 pt-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <Badge variant="outline">
                {department.headcount} {department.headcount === 1 ? "Employee" : "Employees"}
              </Badge>
            </div>

            {/* Admin Actions */}
            {isAdmin && (
              <div className="pt-2 border-t">
                <p className="text-xs text-muted-foreground mb-2">Admin Actions</p>
                <div className="flex gap-2">
                  <button className="text-xs px-2 py-1 bg-muted hover:bg-muted/80 rounded transition-colors">
                    Edit
                  </button>
                  <button className="text-xs px-2 py-1 bg-muted hover:bg-muted/80 rounded transition-colors">
                    Manage Head
                  </button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
