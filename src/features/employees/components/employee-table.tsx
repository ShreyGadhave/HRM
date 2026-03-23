"use client";
/* eslint-disable react-hooks/incompatible-library */

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
  type VisibilityState,
} from "@tanstack/react-table";
import { Download, MoreHorizontal, Plus, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDebounce } from "@/hooks/use-debounce";
import { cn } from "@/lib/utils";
import {
  changeEmployeeStatusAction,
  deleteEmployeeAction,
  exportEmployeesCsvAction,
  fetchEmployeesAction,
} from "@/features/employees/actions/employee-actions";
import { EmployeeFilters } from "@/features/employees/components/employee-filters";
import type { EmployeeFormOption, EmployeeListItem } from "@/features/employees/types/employee.types";

type EmployeeTableProps = {
  departments: EmployeeFormOption[];
  designations: EmployeeFormOption[];
};

function toLabel(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function EmployeeTable({ departments, designations }: EmployeeTableProps) {
  const [query, setQuery] = useQueryStates({
    q: parseAsString.withDefault(""),
    department: parseAsString.withDefault(""),
    designation: parseAsString.withDefault(""),
    status: parseAsString.withDefault(""),
    employmentType: parseAsString.withDefault(""),
    from: parseAsString.withDefault(""),
    to: parseAsString.withDefault(""),
    page: parseAsInteger.withDefault(1),
    pageSize: parseAsInteger.withDefault(10),
    sortBy: parseAsString.withDefault("date_of_joining"),
    sortDir: parseAsString.withDefault("desc"),
  });

  const [searchInput, setSearchInput] = useState(query.q);
  const debouncedSearch = useDebounce(searchInput, 300);

  const [isLoading, setIsLoading] = useState(true);
  const [isPending, startTransition] = useTransition();
  const [rows, setRows] = useState<EmployeeListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalAll, setTotalAll] = useState(0);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

  useEffect(() => {
    void setQuery({ q: debouncedSearch, page: 1 });
  }, [debouncedSearch, setQuery]);

  useEffect(() => {
    setSearchInput(query.q);
  }, [query.q]);

  useEffect(() => {
    let active = true;

    setIsLoading(true);
    void fetchEmployeesAction({
      q: query.q,
      department: query.department,
      designation: query.designation,
      status: query.status,
      employmentType: query.employmentType,
      from: query.from,
      to: query.to,
      page: query.page,
      pageSize: query.pageSize,
      sortBy: query.sortBy as "full_name" | "date_of_joining" | "created_at",
      sortDir: query.sortDir as "asc" | "desc",
    })
      .then((result) => {
        if (!active) {
          return;
        }
        setRows(result.rows);
        setTotal(result.total);
        setTotalAll(result.totalAll);
      })
      .catch((error: unknown) => {
        if (active) {
          toast.error(error instanceof Error ? error.message : "Failed to fetch employees");
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [query]);

  const totalPages = Math.max(1, Math.ceil(total / query.pageSize));

  const handleSort = useCallback((sortBy: "full_name" | "date_of_joining") => {
    const nextSortDir = query.sortBy === sortBy && query.sortDir === "asc" ? "desc" : "asc";
    void setQuery({ sortBy, sortDir: nextSortDir, page: 1 });
  }, [query.sortBy, query.sortDir, setQuery]);

  const handleExport = () => {
    startTransition(() => {
      void exportEmployeesCsvAction({
        q: query.q,
        department: query.department,
        designation: query.designation,
        status: query.status,
        employmentType: query.employmentType,
        from: query.from,
        to: query.to,
        page: 1,
        pageSize: 10000,
        sortBy: query.sortBy as "full_name" | "date_of_joining" | "created_at",
        sortDir: query.sortDir as "asc" | "desc",
      })
        .then((csv) => {
          const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
          const url = URL.createObjectURL(blob);
          const anchor = document.createElement("a");
          anchor.href = url;
          anchor.download = `employees-${format(new Date(), "yyyy-MM-dd")}.csv`;
          anchor.click();
          URL.revokeObjectURL(url);
          toast.success("Employee CSV exported");
        })
        .catch((error: unknown) => {
          toast.error(error instanceof Error ? error.message : "Failed to export employees CSV");
        });
    });
  };

  const handleDelete = useCallback((id: string) => {
    startTransition(() => {
      void deleteEmployeeAction(id).then((result) => {
        if (!result.success) {
          toast.error(result.message ?? "Failed to delete employee");
          return;
        }
        toast.success("Employee deleted");
        void fetchEmployeesAction({
          q: query.q,
          department: query.department,
          designation: query.designation,
          status: query.status,
          employmentType: query.employmentType,
          from: query.from,
          to: query.to,
          page: query.page,
          pageSize: query.pageSize,
          sortBy: query.sortBy as "full_name" | "date_of_joining" | "created_at",
          sortDir: query.sortDir as "asc" | "desc",
        }).then((resultRefresh) => {
          setRows(resultRefresh.rows);
          setTotal(resultRefresh.total);
          setTotalAll(resultRefresh.totalAll);
        });
      });
    });
  }, [query, startTransition]);

  const handleStatusChange = (id: string, status: string) => {
    startTransition(() => {
      void changeEmployeeStatusAction(id, status).then((result) => {
        if (!result.success) {
          toast.error(result.message ?? "Failed to change status");
          return;
        }
        toast.success("Employee status updated");
        setRows((previous) => previous.map((row) => (row.id === id ? { ...row, status: status as EmployeeListItem["status"] } : row)));
      });
    });
  };

  const columns = useMemo<ColumnDef<EmployeeListItem>[]>(
    () => [
      {
        accessorKey: "full_name",
        header: () => (
          <button className="font-medium" onClick={() => handleSort("full_name")}>
            Employee
          </button>
        ),
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <Avatar size="sm">
              <AvatarImage src={row.original.avatar_url ?? undefined} alt={row.original.full_name} />
              <AvatarFallback>{initials(row.original.full_name)}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium">{row.original.full_name}</p>
              <p className="text-xs text-muted-foreground">{row.original.employee_number}</p>
            </div>
          </div>
        ),
      },
      {
        accessorKey: "department_name",
        header: "Department",
      },
      {
        accessorKey: "designation_title",
        header: "Designation",
      },
      {
        accessorKey: "employment_type",
        header: "Employment Type",
        cell: ({ row }) => (
          <Badge variant="outline" className="capitalize">
            {toLabel(row.original.employment_type)}
          </Badge>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <Badge variant="secondary" className="capitalize">
            {toLabel(row.original.status)}
          </Badge>
        ),
      },
      {
        accessorKey: "date_of_joining",
        header: () => (
          <button className="font-medium" onClick={() => handleSort("date_of_joining")}>
            Date of Joining
          </button>
        ),
        cell: ({ row }) => format(new Date(row.original.date_of_joining), "dd MMM yyyy"),
      },
      {
        id: "actions",
        header: "Actions",
        enableHiding: false,
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Open actions" />}>
              <MoreHorizontal className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem render={<Link href={`/employees/${row.original.id}`} />}>View Profile</DropdownMenuItem>
              <DropdownMenuItem render={<Link href={`/employees/${row.original.id}/edit`} />}>Edit</DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleStatusChange(row.original.id, "active")}>Change Status: Active</DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleStatusChange(row.original.id, "inactive")}>Change Status: Inactive</DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onClick={() => handleDelete(row.original.id)}>
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [handleDelete, handleSort],
  );

  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    state: {
      columnVisibility,
    },
    onColumnVisibilityChange: setColumnVisibility,
  });

  return (
    <div className="space-y-4">
      <EmployeeFilters
        search={searchInput}
        department={query.department}
        designation={query.designation}
        status={query.status}
        employmentType={query.employmentType}
        from={query.from}
        to={query.to}
        departments={departments}
        designations={designations}
        onSearchChange={setSearchInput}
        onDepartmentChange={(value) => void setQuery({ department: value, page: 1 })}
        onDesignationChange={(value) => void setQuery({ designation: value, page: 1 })}
        onStatusChange={(value) => void setQuery({ status: value, page: 1 })}
        onEmploymentTypeChange={(value) => void setQuery({ employmentType: value, page: 1 })}
        onFromChange={(value) => void setQuery({ from: value, page: 1 })}
        onToChange={(value) => void setQuery({ to: value, page: 1 })}
        onClear={() =>
          void setQuery({
            q: "",
            department: "",
            designation: "",
            status: "",
            employmentType: "",
            from: "",
            to: "",
            page: 1,
            pageSize: 10,
            sortBy: "date_of_joining",
            sortDir: "desc",
          })
        }
      />

      <Card>
        <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <CardTitle>Employees</CardTitle>

          <div className="flex flex-wrap items-center gap-2">
            <Link href="/employees/new" className={buttonVariants({ variant: "default" })}>
              <Plus className="size-4" />
              Add Employee
            </Link>

            <Button variant="outline" onClick={handleExport} disabled={isPending}>
              <Download className="size-4" />
              Export CSV
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="outline" />}>
                <SlidersHorizontal className="size-4" />
                Columns
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                {table
                  .getAllColumns()
                  .filter((column) => column.getCanHide())
                  .map((column) => (
                    <DropdownMenuCheckboxItem
                      key={column.id}
                      checked={column.getIsVisible()}
                      onCheckedChange={(checked) => column.toggleVisibility(Boolean(checked))}
                    >
                      {toLabel(column.id)}
                    </DropdownMenuCheckboxItem>
                  ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">Showing {rows.length} of {totalAll} employees</p>

          {isLoading ? (
            <LoadingSkeleton className="h-72" />
          ) : (
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead key={header.id}>
                        {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows.length ? (
                  table.getRowModel().rows.map((row) => (
                    <TableRow key={row.id}>
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                      No employees found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}

          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-2 text-sm">
              <span>Rows per page</span>
              <select
                value={query.pageSize}
                onChange={(event) => void setQuery({ pageSize: Number(event.target.value), page: 1 })}
                className="h-8 rounded-lg border bg-background px-2"
                aria-label="Page size"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>

            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" disabled={query.page <= 1} onClick={() => void setQuery({ page: query.page - 1 })}>
                Prev
              </Button>
              {Array.from({ length: totalPages }, (_, index) => index + 1).slice(0, 7).map((pageNumber) => (
                <button
                  key={pageNumber}
                  className={cn(
                    buttonVariants({ variant: pageNumber === query.page ? "default" : "outline", size: "sm" }),
                    "min-w-8",
                  )}
                  onClick={() => void setQuery({ page: pageNumber })}
                >
                  {pageNumber}
                </button>
              ))}
              <Button
                variant="outline"
                size="sm"
                disabled={query.page >= totalPages}
                onClick={() => void setQuery({ page: query.page + 1 })}
              >
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
