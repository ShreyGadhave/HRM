"use client";

import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type PayrollTrendPoint = {
  month: string;
  net: number;
};

type EmployeePayrollTrendProps = {
  data: PayrollTrendPoint[];
};

export function EmployeePayrollTrend({ data }: EmployeePayrollTrendProps) {
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: 8, bottom: 8 }}>
          <XAxis dataKey="month" />
          <YAxis />
          <Tooltip />
          <Line type="monotone" dataKey="net" stroke="var(--color-chart-2)" strokeWidth={2} dot={{ r: 2 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
