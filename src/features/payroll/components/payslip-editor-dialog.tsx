"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { updatePayslipAction } from "@/features/payroll/actions/payroll-actions";

type PayslipEditorDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  payrollId: string;
  employeeName: string;
  departmentName: string;
  month: number;
  year: number;
  initialValues: {
    basic_salary: number;
    hra: number;
    da: number;
    other_allowances: number;
    overtime_pay: number;
    bonus: number;
    pf_employee: number;
    esi: number;
    professional_tax: number;
    income_tax: number;
    other_deductions: number;
    working_days: number;
    paid_days: number;
    absent_days: number;
  };
  onSaved: () => void;
};

function toNumber(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function PayslipEditorDialog({
  open,
  onOpenChange,
  payrollId,
  employeeName,
  departmentName,
  month,
  year,
  initialValues,
  onSaved,
}: PayslipEditorDialogProps) {
  const [values, setValues] = useState(initialValues);
  const [isSaving, setIsSaving] = useState(false);

  const totals = useMemo(() => {
    const gross = values.basic_salary + values.hra + values.da + values.other_allowances + values.overtime_pay + values.bonus;
    const deductions = values.pf_employee + values.esi + values.professional_tax + values.income_tax + values.other_deductions;
    return {
      gross,
      deductions,
      net: gross - deductions,
    };
  }, [values]);

  const setField = (key: keyof typeof values, val: string) => {
    setValues((prev) => ({ ...prev, [key]: toNumber(val) }));
  };

  const save = async (submit: boolean) => {
    setIsSaving(true);
    const result = await updatePayslipAction(payrollId, values, submit);
    setIsSaving(false);

    if (!result.success) {
      toast.error(result.message ?? "Failed to save payslip");
      return;
    }

    toast.success(result.message ?? "Payslip saved");
    onOpenChange(false);
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Payslip Editor</DialogTitle>
          <DialogDescription>
            {employeeName} · {departmentName} · {month}/{year}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <p className="font-medium">Earnings</p>
            <Input type="number" value={values.basic_salary} onChange={(e) => setField("basic_salary", e.target.value)} placeholder="Basic" />
            <Input type="number" value={values.hra} onChange={(e) => setField("hra", e.target.value)} placeholder="HRA" />
            <Input type="number" value={values.da} onChange={(e) => setField("da", e.target.value)} placeholder="DA" />
            <Input type="number" value={values.other_allowances} onChange={(e) => setField("other_allowances", e.target.value)} placeholder="Allowances" />
            <Input type="number" value={values.overtime_pay} onChange={(e) => setField("overtime_pay", e.target.value)} placeholder="Overtime" />
            <Input type="number" value={values.bonus} onChange={(e) => setField("bonus", e.target.value)} placeholder="Bonus" />
          </div>

          <div className="space-y-3">
            <p className="font-medium">Deductions</p>
            <Input type="number" value={values.pf_employee} onChange={(e) => setField("pf_employee", e.target.value)} placeholder="PF" />
            <Input type="number" value={values.esi} onChange={(e) => setField("esi", e.target.value)} placeholder="ESI" />
            <Input type="number" value={values.professional_tax} onChange={(e) => setField("professional_tax", e.target.value)} placeholder="Professional Tax" />
            <Input type="number" value={values.income_tax} onChange={(e) => setField("income_tax", e.target.value)} placeholder="Income Tax" />
            <Input type="number" value={values.other_deductions} onChange={(e) => setField("other_deductions", e.target.value)} placeholder="Other" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <Input type="number" value={values.working_days} onChange={(e) => setField("working_days", e.target.value)} placeholder="Working days" />
          <Input type="number" value={values.paid_days} onChange={(e) => setField("paid_days", e.target.value)} placeholder="Paid days" />
          <Input type="number" value={values.absent_days} onChange={(e) => setField("absent_days", e.target.value)} placeholder="Absent days" />
        </div>

        <div className="rounded-lg border p-3 text-sm">
          <p>Gross: {totals.gross.toFixed(2)}</p>
          <p>Total Deductions: {totals.deductions.toFixed(2)}</p>
          <p className="text-base font-semibold">Net: {totals.net.toFixed(2)}</p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => void save(false)} disabled={isSaving}>Save as Draft</Button>
          <Button onClick={() => void save(true)} disabled={isSaving}>Submit</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
