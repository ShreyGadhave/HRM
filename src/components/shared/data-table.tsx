"use client";
/* eslint-disable react-hooks/incompatible-library */

import { useMemo, useState } from "react";
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { Inbox, Search, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/shared/empty-state";

type DataTableProps<TData, TValue> = {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  loading?: boolean;
  pageCount?: number;
  emptyTitle?: string;
  emptyDescription?: string;
};

export function DataTable<TData, TValue>({
  columns,
  data,
  loading = false,
  pageCount = 1,
  emptyTitle = "No records found",
  emptyDescription = "Try adjusting your search or filters.",
}: DataTableProps<TData, TValue>) {
  const [query, setQuery] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    per_page: parseAsInteger.withDefault(10),
    sort: parseAsString.withDefault(""),
    sort_dir: parseAsString.withDefault("asc"),
    q: parseAsString.withDefault(""),
  });

  const sorting = useMemo<SortingState>(() => {
    if (!query.sort) return [];
    return [{ id: query.sort, desc: query.sort_dir === "desc" }];
  }, [query.sort, query.sort_dir]);

  const [rowSelection, setRowSelection] = useState({});

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount,
    state: {
      sorting,
      rowSelection,
    },
    onSortingChange: (updater) => {
      const nextSorting = typeof updater === "function" ? updater(sorting) : updater;
      const firstSort = nextSorting[0];
      void setQuery({
        sort: firstSort?.id ?? "",
        sort_dir: firstSort?.desc ? "desc" : "asc",
        page: 1,
      });
    },
    enableRowSelection: true,
    enableMultiRowSelection: true,
    onRowSelectionChange: setRowSelection,
  });

  const currentPage = Math.min(Math.max(query.page, 1), Math.max(pageCount, 1));
  const pages = Array.from({ length: Math.max(pageCount, 1) }, (_, index) => index + 1).slice(
    Math.max(0, currentPage - 3),
    Math.max(5, currentPage + 2),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute top-2.5 left-2 size-4 text-muted-foreground" />
          <Input
            className="pl-8"
            placeholder="Search..."
            value={query.q}
            onChange={(event) => void setQuery({ q: event.target.value, page: 1 })}
          />
        </div>

        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Rows per page</span>
          <select
            className="h-8 rounded-lg border bg-background px-2"
            value={query.per_page}
            onChange={(event) => void setQuery({ per_page: Number(event.target.value), page: 1 })}
          >
            {[5, 10, 20, 50].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              <TableHead>
                <input
                  type="checkbox"
                  checked={table.getIsAllPageRowsSelected()}
                  onChange={(event) => table.toggleAllPageRowsSelected(event.target.checked)}
                  aria-label="Select all rows"
                />
              </TableHead>
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id}>
                  {header.isPlaceholder ? null : (
                    <button
                      type="button"
                      className="font-medium"
                      onClick={header.column.getCanSort() ? header.column.getToggleSortingHandler() : undefined}
                    >
                      {flexRender(header.column.columnDef.header, header.getContext())}
                    </button>
                  )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {loading ? (
            Array.from({ length: 5 }).map((_, index) => (
              <TableRow key={`loading-${index}`}>
                <TableCell>
                  <Skeleton className="h-4 w-4" />
                </TableCell>
                {columns.map((_, columnIndex) => (
                  <TableCell key={`loading-cell-${columnIndex}`}>
                    <Skeleton className="h-4 w-full" />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : table.getRowModel().rows.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow key={row.id} data-state={row.getIsSelected() ? "selected" : undefined}>
                <TableCell>
                  <input
                    type="checkbox"
                    checked={row.getIsSelected()}
                    onChange={(event) => row.toggleSelected(event.target.checked)}
                    aria-label="Select row"
                  />
                </TableCell>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length + 1}>
                <EmptyState icon={Inbox} title={emptyTitle} description={emptyDescription} />
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <p className="text-sm text-muted-foreground">
          Page {currentPage} of {Math.max(pageCount, 1)}
        </p>

        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="icon-sm" onClick={() => void setQuery({ page: 1 })} disabled={currentPage === 1}>
            <ChevronsLeft className="size-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => void setQuery({ page: Math.max(1, currentPage - 1) })}
            disabled={currentPage === 1}
          >
            <ChevronLeft className="size-4" />
          </Button>

          <div className="hidden items-center gap-1 md:flex">
            {pages.map((page) => (
              <Button
                key={page}
                type="button"
                variant={page === currentPage ? "default" : "outline"}
                size="sm"
                onClick={() => void setQuery({ page })}
              >
                {page}
              </Button>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => void setQuery({ page: Math.min(Math.max(pageCount, 1), currentPage + 1) })}
            disabled={currentPage >= pageCount}
          >
            <ChevronRight className="size-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => void setQuery({ page: Math.max(pageCount, 1) })}
            disabled={currentPage >= pageCount}
          >
            <ChevronsRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
