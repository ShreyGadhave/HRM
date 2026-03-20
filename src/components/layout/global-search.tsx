"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { searchEmployeesAction } from "@/components/layout/actions";

type EmployeeResult = {
  id: string;
  full_name: string;
  email: string;
  employee_number: string;
};

export function GlobalSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<EmployeeResult[]>([]);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const handle = setTimeout(() => {
      startTransition(() => {
        void searchEmployeesAction(query).then((data) => setResults(data as EmployeeResult[]));
      });
    }, 250);

    return () => clearTimeout(handle);
  }, [query]);

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} aria-label="Open global search">
        <Search className="size-4" />
        <span className="hidden sm:inline">Search</span>
        <span className="ml-2 hidden rounded border px-1 text-[10px] text-muted-foreground sm:inline">Cmd+K</span>
      </Button>

      <CommandDialog open={open} onOpenChange={setOpen} title="Search employees" description="Find employees by name">
        <Command>
          <CommandInput value={query} onValueChange={setQuery} placeholder="Search employees by name" />
          <CommandList>
            <CommandEmpty>{isPending ? "Searching..." : "No employee found"}</CommandEmpty>
            <CommandGroup heading="Employees">
              {results.map((employee) => (
                <CommandItem
                  key={employee.id}
                  onClick={() => {
                    setOpen(false);
                    router.push(`/employees/${employee.id}`);
                  }}
                >
                  <div className="flex flex-col">
                    <span>{employee.full_name}</span>
                    <span className="text-xs text-muted-foreground">{employee.employee_number} · {employee.email}</span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading="Quick Links">
              <CommandItem
                onSelect={() => {
                  setOpen(false);
                  router.push("/employees");
                }}
              >
                Employees Directory
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
