"use client";

import { useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { MoreHorizontal } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { formatDate, getInitials, getStatusColor } from "@/lib/utils";
import type { Employee } from "@/types";

type EmployeeColumnsOptions = {
  onTerminate: (id: string) => Promise<void> | void;
};

function EmployeeActionsCell({ employee, onTerminate }: { employee: Employee; onTerminate: (id: string) => Promise<void> | void }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" />}>
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem render={<Link href={`/employees/${employee.id}`} />}>View</DropdownMenuItem>
          <DropdownMenuItem render={<Link href={`/employees/${employee.id}/edit`} />}>Edit</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setOpen(true)}>
            Terminate
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Terminate employee"
        description="This will mark the employee as terminated. You can still retain historical records."
        loading={loading}
        variant="destructive"
        onConfirm={async () => {
          setLoading(true);
          await onTerminate(employee.id);
          setLoading(false);
          setOpen(false);
        }}
      />
    </>
  );
}

export function getEmployeeColumns({ onTerminate }: EmployeeColumnsOptions): ColumnDef<Employee>[] {
  return [
    {
      id: "select",
      header: () => <input type="checkbox" aria-label="Select all" />,
      cell: () => <input type="checkbox" aria-label="Select row" />,
    },
    {
      accessorKey: "employee_number",
      header: "Employee #",
    },
    {
      id: "name",
      header: "Name",
      cell: ({ row }) => {
        const employee = row.original;
        const fullName = `${employee.first_name} ${employee.last_name}`.trim();

        return (
          <div className="flex items-center gap-2">
            <Avatar size="sm">
              <AvatarImage src={employee.avatar_url ?? undefined} alt={fullName} />
              <AvatarFallback>{getInitials(fullName)}</AvatarFallback>
            </Avatar>
            <div>
              <Link href={`/employees/${employee.id}`} className="font-medium hover:underline">
                {fullName}
              </Link>
              <p className="text-xs text-muted-foreground">{employee.email}</p>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "department",
      header: "Department",
      cell: () => "-",
    },
    {
      accessorKey: "designation",
      header: "Designation",
      cell: () => "-",
    },
    {
      accessorKey: "employment_type",
      header: "Employment",
      cell: ({ row }) => <Badge className="capitalize">{row.original.employment_type.replaceAll("_", " ")}</Badge>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <Badge className={getStatusColor(row.original.status)}>{row.original.status.replaceAll("_", " ")}</Badge>,
    },
    {
      accessorKey: "date_of_joining",
      header: "Joined",
      cell: ({ row }) => formatDate(row.original.date_of_joining),
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => <EmployeeActionsCell employee={row.original} onTerminate={onTerminate} />,
    },
  ];
}
