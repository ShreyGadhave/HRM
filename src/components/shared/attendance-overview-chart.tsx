"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type AttendanceOverviewPoint = {
  day: string;
  present: number;
  absent: number;
  on_leave: number;
};

type AttendanceOverviewChartProps = {
  data: AttendanceOverviewPoint[];
};

export function AttendanceOverviewChart({ data }: AttendanceOverviewChartProps) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="day" />
          <YAxis allowDecimals={false} />
          <Tooltip />
          <Legend />
          <Area type="monotone" dataKey="present" stroke="var(--color-chart-2)" fill="var(--color-chart-2)" fillOpacity={0.25} />
          <Area type="monotone" dataKey="absent" stroke="var(--color-chart-4)" fill="var(--color-chart-4)" fillOpacity={0.2} />
          <Area type="monotone" dataKey="on_leave" stroke="var(--color-chart-1)" fill="var(--color-chart-1)" fillOpacity={0.2} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
