"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type PayslipItem = {
  id: string;
  month: number;
  year: number;
  gross_salary: number;
  total_deductions: number;
  net_salary: number;
  status: string;
  payment_date: string | null;
};

type MyPayslipsViewProps = {
  rows: PayslipItem[];
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
}

export function MyPayslipsView({ rows }: MyPayslipsViewProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>My Payslips</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Month</TableHead>
              <TableHead>Gross</TableHead>
              <TableHead>Deductions</TableHead>
              <TableHead>Net</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>{`${row.month}/${row.year}`}</TableCell>
                <TableCell>{formatCurrency(row.gross_salary)}</TableCell>
                <TableCell>{formatCurrency(row.total_deductions)}</TableCell>
                <TableCell>{formatCurrency(row.net_salary)}</TableCell>
                <TableCell><Badge variant="outline" className="capitalize">{row.status}</Badge></TableCell>
                <TableCell>
                  <Link href={`/payroll/${row.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>View / Download PDF</Link>
                </TableCell>
              </TableRow>
            ))}
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">No payslips available.</TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
