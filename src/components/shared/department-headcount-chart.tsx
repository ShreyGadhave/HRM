"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type DepartmentHeadcountPoint = {
  department: string;
  count: number;
};

type DepartmentHeadcountChartProps = {
  data: DepartmentHeadcountPoint[];
};

export function DepartmentHeadcountChart({ data }: DepartmentHeadcountChartProps) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 8, right: 12, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis type="number" allowDecimals={false} />
          <YAxis type="category" dataKey="department" width={110} />
          <Tooltip />
          <Bar dataKey="count" fill="var(--color-chart-2)" radius={[0, 6, 6, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
