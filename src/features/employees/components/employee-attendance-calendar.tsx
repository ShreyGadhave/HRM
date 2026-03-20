"use client";

import { Calendar } from "@/components/ui/calendar";

type AttendanceStatusEntry = {
  date: string;
  status: string;
};

type EmployeeAttendanceCalendarProps = {
  entries: AttendanceStatusEntry[];
};

export function EmployeeAttendanceCalendar({ entries }: EmployeeAttendanceCalendarProps) {
  const present = entries.filter((item) => item.status === "present").map((item) => new Date(item.date));
  const absent = entries.filter((item) => item.status === "absent").map((item) => new Date(item.date));
  const onLeave = entries.filter((item) => item.status === "on_leave").map((item) => new Date(item.date));

  return (
    <div>
      <Calendar
        mode="single"
        month={new Date()}
        modifiers={{ present, absent, onLeave }}
        modifiersClassNames={{
          present: "bg-muted text-foreground",
          absent: "bg-destructive/20 text-destructive",
          onLeave: "bg-secondary text-secondary-foreground",
        }}
      />
      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-muted" />Present</span>
        <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-destructive/70" />Absent</span>
        <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-secondary" />Leave</span>
      </div>
    </div>
  );
}
