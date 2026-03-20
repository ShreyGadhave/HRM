"use client";

import { useMemo, useState, useTransition } from "react";
import { UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  applyLeavePolicyToAllAction,
  deleteDepartmentAction,
  deleteDesignationAction,
  deleteSalaryComponentAction,
  reorderDepartmentsAction,
  updateCompanyInfoAction,
  updateLeavePolicyAction,
  updateUserRoleAction,
  upsertDepartmentAction,
  upsertDesignationAction,
  upsertSalaryComponentAction,
} from "@/features/settings/actions/settings-actions";

type SettingsData = {
  company: {
    id: string;
    company_name: string;
    logo_url: string | null;
    address: string | null;
    industry: string | null;
    timezone: string | null;
    currency: string | null;
  } | null;
  departments: Array<{ id: string; name: string; description: string | null; head_id: string | null; sort_order: number | null }>;
  designations: Array<{ id: string; title: string; department_id: string | null; description: string | null; is_active: boolean }>;
  employees: Array<{ id: string; full_name: string; department_id: string | null }>;
  leavePolicy: {
    id: string;
    annual_leaves: number;
    sick_leaves: number;
    casual_leaves: number;
    maternity_leaves: number;
    paternity_leaves: number;
  } | null;
  salaryComponents: Array<{ id: string; name: string; type: "earning" | "deduction"; is_tax_applicable: boolean; is_active: boolean; description: string | null }>;
  profiles: Array<{ id: string; email: string; full_name: string | null; role: "employee" | "admin" }>;
};

type SettingsPageViewProps = {
  initialData: SettingsData;
};

function TextField({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return (
    <div>
      <label className="text-sm">{label}</label>
      <Input type={type} value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

export function SettingsPageView({ initialData }: SettingsPageViewProps) {
  const [tab, setTab] = useState("company");
  const [isPending, startTransition] = useTransition();

  const [company, setCompany] = useState({
    company_name: initialData.company?.company_name ?? "",
    logo_url: initialData.company?.logo_url ?? "",
    address: initialData.company?.address ?? "",
    industry: initialData.company?.industry ?? "",
    timezone: initialData.company?.timezone ?? "Asia/Kolkata",
    currency: initialData.company?.currency ?? "INR",
  });

  const [departments, setDepartments] = useState(initialData.departments);
  const [designations, setDesignations] = useState(initialData.designations);
  const [salaryComponents, setSalaryComponents] = useState(initialData.salaryComponents);
  const [profiles, setProfiles] = useState(initialData.profiles);

  const [leavePolicy, setLeavePolicy] = useState({
    annual_leaves: initialData.leavePolicy?.annual_leaves ?? 18,
    sick_leaves: initialData.leavePolicy?.sick_leaves ?? 12,
    casual_leaves: initialData.leavePolicy?.casual_leaves ?? 6,
    maternity_leaves: initialData.leavePolicy?.maternity_leaves ?? 180,
    paternity_leaves: initialData.leavePolicy?.paternity_leaves ?? 15,
  });

  const [departmentDialogOpen, setDepartmentDialogOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<{ id?: string; name: string; description: string; head_id: string } | null>(null);

  const [designationDialogOpen, setDesignationDialogOpen] = useState(false);
  const [editingDesignation, setEditingDesignation] = useState<{ id?: string; title: string; department_id: string; description: string; is_active: boolean } | null>(null);

  const [componentDialogOpen, setComponentDialogOpen] = useState(false);
  const [editingComponent, setEditingComponent] = useState<{ id?: string; name: string; type: "earning" | "deduction"; is_tax_applicable: boolean; is_active: boolean; description: string } | null>(null);

  const [isLogoUploading, setIsLogoUploading] = useState(false);
  const [draggingDepartmentId, setDraggingDepartmentId] = useState<string | null>(null);

  const employeeOptions = useMemo(() => initialData.employees, [initialData.employees]);

  const uploadLogo = async (file?: File) => {
    if (!file) return;
    setIsLogoUploading(true);
    const supabase = createClient();
    const extension = file.name.split(".").pop() ?? "png";
    const path = `company/logo-${crypto.randomUUID()}.${extension}`;
    const upload = await supabase.storage.from("company-assets").upload(path, file, { upsert: true, cacheControl: "3600" });

    if (upload.error) {
      setIsLogoUploading(false);
      toast.error(upload.error.message);
      return;
    }

    const url = supabase.storage.from("company-assets").getPublicUrl(path).data.publicUrl;
    setCompany((prev) => ({ ...prev, logo_url: url }));
    setIsLogoUploading(false);
    toast.success("Logo uploaded");
  };

  const saveCompany = () => {
    startTransition(() => {
      void updateCompanyInfoAction(company).then((result) => {
        if (!result.success) {
          toast.error(result.message ?? "Could not save company info");
          return;
        }
        toast.success("Company info updated");
      });
    });
  };

  const openDepartmentDialog = (item?: (typeof departments)[number]) => {
    setEditingDepartment(
      item
        ? {
            id: item.id,
            name: item.name,
            description: item.description ?? "",
            head_id: item.head_id ?? "",
          }
        : { name: "", description: "", head_id: "" },
    );
    setDepartmentDialogOpen(true);
  };

  const saveDepartment = () => {
    if (!editingDepartment) return;
    startTransition(() => {
      void upsertDepartmentAction(editingDepartment).then((result) => {
        if (!result.success) {
          toast.error(result.message ?? "Could not save department");
          return;
        }
        toast.success("Department saved");
        setDepartmentDialogOpen(false);
      });
    });
  };

  const removeDepartment = (id: string) => {
    startTransition(() => {
      void deleteDepartmentAction(id).then((result) => {
        if (!result.success) {
          toast.error(result.message ?? "Could not delete department");
          return;
        }
        setDepartments((prev) => prev.filter((item) => item.id !== id));
        toast.success("Department deleted");
      });
    });
  };

  const handleDepartmentDrop = (targetId: string) => {
    if (!draggingDepartmentId || draggingDepartmentId === targetId) return;

    const sourceIndex = departments.findIndex((item) => item.id === draggingDepartmentId);
    const targetIndex = departments.findIndex((item) => item.id === targetId);
    if (sourceIndex < 0 || targetIndex < 0) return;

    const next = [...departments];
    const [moved] = next.splice(sourceIndex, 1);
    next.splice(targetIndex, 0, moved);
    setDepartments(next);

    startTransition(() => {
      void reorderDepartmentsAction(next.map((item) => item.id)).then((result) => {
        if (!result.success) {
          toast.error(result.message ?? "Could not reorder departments");
          return;
        }
        toast.success("Department order updated");
      });
    });
  };

  const openDesignationDialog = (item?: (typeof designations)[number]) => {
    setEditingDesignation(
      item
        ? {
            id: item.id,
            title: item.title,
            department_id: item.department_id ?? "",
            description: item.description ?? "",
            is_active: item.is_active,
          }
        : { title: "", department_id: "", description: "", is_active: true },
    );
    setDesignationDialogOpen(true);
  };

  const saveDesignation = () => {
    if (!editingDesignation) return;
    startTransition(() => {
      void upsertDesignationAction(editingDesignation).then((result) => {
        if (!result.success) {
          toast.error(result.message ?? "Could not save designation");
          return;
        }
        toast.success("Designation saved");
        setDesignationDialogOpen(false);
      });
    });
  };

  const removeDesignation = (id: string) => {
    startTransition(() => {
      void deleteDesignationAction(id).then((result) => {
        if (!result.success) {
          toast.error(result.message ?? "Could not delete designation");
          return;
        }
        setDesignations((prev) => prev.filter((item) => item.id !== id));
        toast.success("Designation deleted");
      });
    });
  };

  const saveLeavePolicy = () => {
    startTransition(() => {
      void updateLeavePolicyAction(leavePolicy).then((result) => {
        if (!result.success) {
          toast.error(result.message ?? "Could not save leave policy");
          return;
        }
        toast.success("Leave policy updated");
      });
    });
  };

  const applyLeaveToAll = () => {
    startTransition(() => {
      void applyLeavePolicyToAllAction().then((result) => {
        if (!result.success) {
          toast.error(result.message ?? "Could not apply leave policy");
          return;
        }
        toast.success("Leave policy applied to all employees");
      });
    });
  };

  const openComponentDialog = (item?: (typeof salaryComponents)[number]) => {
    setEditingComponent(
      item
        ? {
            id: item.id,
            name: item.name,
            type: item.type,
            is_tax_applicable: item.is_tax_applicable,
            is_active: item.is_active,
            description: item.description ?? "",
          }
        : { name: "", type: "earning", is_tax_applicable: false, is_active: true, description: "" },
    );
    setComponentDialogOpen(true);
  };

  const saveComponent = () => {
    if (!editingComponent) return;
    startTransition(() => {
      void upsertSalaryComponentAction(editingComponent).then((result) => {
        if (!result.success) {
          toast.error(result.message ?? "Could not save salary component");
          return;
        }
        toast.success("Salary component saved");
        setComponentDialogOpen(false);
      });
    });
  };

  const removeComponent = (id: string) => {
    startTransition(() => {
      void deleteSalaryComponentAction(id).then((result) => {
        if (!result.success) {
          toast.error(result.message ?? "Could not delete salary component");
          return;
        }
        setSalaryComponents((prev) => prev.filter((item) => item.id !== id));
        toast.success("Salary component deleted");
      });
    });
  };

  const updateRole = (id: string, role: "employee" | "admin") => {
    startTransition(() => {
      void updateUserRoleAction(id, role).then((result) => {
        if (!result.success) {
          toast.error(result.message ?? "Could not update role");
          return;
        }
        setProfiles((prev) => prev.map((item) => (item.id === id ? { ...item, role } : item)));
        toast.success("Role updated");
      });
    });
  };

  return (
    <div className="space-y-4">
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="company">Company Info</TabsTrigger>
          <TabsTrigger value="departments">Departments</TabsTrigger>
          <TabsTrigger value="designations">Designations</TabsTrigger>
          <TabsTrigger value="leave">Leave Policy</TabsTrigger>
          <TabsTrigger value="salary">Salary Components</TabsTrigger>
          <TabsTrigger value="roles">Roles & Permissions</TabsTrigger>
        </TabsList>

        <TabsContent value="company">
          <Card>
            <CardHeader>
              <CardTitle>Company Information</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <TextField label="Company name" value={company.company_name} onChange={(value) => setCompany((prev) => ({ ...prev, company_name: value }))} />
              <div>
                <label className="text-sm">Company logo</label>
                <div className="flex items-center gap-2">
                  <label>
                    <input type="file" accept="image/*" className="hidden" onChange={(event) => void uploadLogo(event.target.files?.[0])} />
                    <Button type="button" variant="outline" disabled={isLogoUploading}>
                      <UploadCloud className="size-4" />
                      {isLogoUploading ? "Uploading..." : "Upload Logo"}
                    </Button>
                  </label>
                  <Input value={company.logo_url} onChange={(event) => setCompany((prev) => ({ ...prev, logo_url: event.target.value }))} placeholder="Logo URL" />
                </div>
              </div>
              <TextField label="Address" value={company.address} onChange={(value) => setCompany((prev) => ({ ...prev, address: value }))} />
              <TextField label="Industry" value={company.industry} onChange={(value) => setCompany((prev) => ({ ...prev, industry: value }))} />
              <TextField label="Timezone" value={company.timezone} onChange={(value) => setCompany((prev) => ({ ...prev, timezone: value }))} />
              <TextField label="Currency" value={company.currency} onChange={(value) => setCompany((prev) => ({ ...prev, currency: value }))} />
              <div className="md:col-span-2 flex justify-end">
                <Button onClick={saveCompany} disabled={isPending}>Save Company Info</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="departments">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Departments</CardTitle>
              <Button size="sm" onClick={() => openDepartmentDialog()}>Add Department</Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Head</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {departments.map((item) => (
                    <TableRow
                      key={item.id}
                      draggable
                      onDragStart={() => setDraggingDepartmentId(item.id)}
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={() => handleDepartmentDrop(item.id)}
                    >
                      <TableCell>{item.name}</TableCell>
                      <TableCell>{item.description || "—"}</TableCell>
                      <TableCell>{employeeOptions.find((e) => e.id === item.head_id)?.full_name ?? "—"}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => openDepartmentDialog(item)}>Edit</Button>
                          <Button variant="destructive" size="sm" onClick={() => removeDepartment(item.id)}>Delete</Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="designations">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Designations</CardTitle>
              <Button size="sm" onClick={() => openDesignationDialog()}>Add Designation</Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {designations.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>{item.title}</TableCell>
                      <TableCell>{departments.find((dept) => dept.id === item.department_id)?.name ?? "—"}</TableCell>
                      <TableCell>{item.is_active ? "Active" : "Inactive"}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" onClick={() => openDesignationDialog(item)}>Edit</Button>
                          <Button size="sm" variant="destructive" onClick={() => removeDesignation(item.id)}>Delete</Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="leave">
          <Card>
            <CardHeader>
              <CardTitle>Leave Policy</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <TextField label="Annual" value={String(leavePolicy.annual_leaves)} onChange={(value) => setLeavePolicy((prev) => ({ ...prev, annual_leaves: Number(value) || 0 }))} type="number" />
              <TextField label="Sick" value={String(leavePolicy.sick_leaves)} onChange={(value) => setLeavePolicy((prev) => ({ ...prev, sick_leaves: Number(value) || 0 }))} type="number" />
              <TextField label="Casual" value={String(leavePolicy.casual_leaves)} onChange={(value) => setLeavePolicy((prev) => ({ ...prev, casual_leaves: Number(value) || 0 }))} type="number" />
              <TextField label="Maternity" value={String(leavePolicy.maternity_leaves)} onChange={(value) => setLeavePolicy((prev) => ({ ...prev, maternity_leaves: Number(value) || 0 }))} type="number" />
              <TextField label="Paternity" value={String(leavePolicy.paternity_leaves)} onChange={(value) => setLeavePolicy((prev) => ({ ...prev, paternity_leaves: Number(value) || 0 }))} type="number" />
              <div className="md:col-span-2 flex justify-end gap-2">
                <Button variant="outline" onClick={applyLeaveToAll} disabled={isPending}>Apply to all employees</Button>
                <Button onClick={saveLeavePolicy} disabled={isPending}>Save Policy</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="salary">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Salary Components</CardTitle>
              <Button size="sm" onClick={() => openComponentDialog()}>Add Component</Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Tax Applicable</TableHead>
                    <TableHead>Active</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {salaryComponents.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>{item.name}</TableCell>
                      <TableCell className="capitalize">{item.type}</TableCell>
                      <TableCell>{item.is_tax_applicable ? "Yes" : "No"}</TableCell>
                      <TableCell>{item.is_active ? "Yes" : "No"}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" onClick={() => openComponentDialog(item)}>Edit</Button>
                          <Button size="sm" variant="destructive" onClick={() => removeComponent(item.id)}>Delete</Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="roles">
          <Card>
            <CardHeader>
              <CardTitle>Roles & Permissions</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {profiles.map((profile) => (
                    <TableRow key={profile.id}>
                      <TableCell>{profile.full_name ?? "Unknown"}</TableCell>
                      <TableCell>{profile.email}</TableCell>
                      <TableCell>
                        <select
                          value={profile.role}
                          onChange={(event) => updateRole(profile.id, event.target.value as "employee" | "admin")}
                          className="h-9 rounded-lg border bg-background px-3 text-sm"
                        >
                          <option value="employee">employee</option>
                          <option value="admin">admin</option>
                        </select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={departmentDialogOpen} onOpenChange={setDepartmentDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingDepartment?.id ? "Edit Department" : "Add Department"}</DialogTitle>
            <DialogDescription>Manage department details and department head.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <TextField label="Name" value={editingDepartment?.name ?? ""} onChange={(value) => setEditingDepartment((prev) => (prev ? { ...prev, name: value } : prev))} />
            <TextField label="Description" value={editingDepartment?.description ?? ""} onChange={(value) => setEditingDepartment((prev) => (prev ? { ...prev, description: value } : prev))} />
            <div>
              <label className="text-sm">Department head</label>
              <select
                value={editingDepartment?.head_id ?? ""}
                onChange={(event) => setEditingDepartment((prev) => (prev ? { ...prev, head_id: event.target.value } : prev))}
                className="h-9 w-full rounded-lg border bg-background px-3 text-sm"
              >
                <option value="">None</option>
                {employeeOptions.map((employee) => (
                  <option key={employee.id} value={employee.id}>{employee.full_name}</option>
                ))}
              </select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDepartmentDialogOpen(false)}>Cancel</Button>
            <Button onClick={saveDepartment} disabled={isPending || !(editingDepartment?.name ?? "").trim()}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={designationDialogOpen} onOpenChange={setDesignationDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingDesignation?.id ? "Edit Designation" : "Add Designation"}</DialogTitle>
            <DialogDescription>Manage title and linked department.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <TextField label="Title" value={editingDesignation?.title ?? ""} onChange={(value) => setEditingDesignation((prev) => (prev ? { ...prev, title: value } : prev))} />
            <div>
              <label className="text-sm">Department</label>
              <select
                value={editingDesignation?.department_id ?? ""}
                onChange={(event) => setEditingDesignation((prev) => (prev ? { ...prev, department_id: event.target.value } : prev))}
                className="h-9 w-full rounded-lg border bg-background px-3 text-sm"
              >
                <option value="">Unassigned</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>{department.name}</option>
                ))}
              </select>
            </div>
            <TextField label="Description" value={editingDesignation?.description ?? ""} onChange={(value) => setEditingDesignation((prev) => (prev ? { ...prev, description: value } : prev))} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDesignationDialogOpen(false)}>Cancel</Button>
            <Button onClick={saveDesignation} disabled={isPending || !(editingDesignation?.title ?? "").trim()}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={componentDialogOpen} onOpenChange={setComponentDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingComponent?.id ? "Edit Salary Component" : "Add Salary Component"}</DialogTitle>
            <DialogDescription>Configure earnings and deductions.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <TextField label="Name" value={editingComponent?.name ?? ""} onChange={(value) => setEditingComponent((prev) => (prev ? { ...prev, name: value } : prev))} />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm">Type</label>
                <select
                  value={editingComponent?.type ?? "earning"}
                  onChange={(event) => setEditingComponent((prev) => (prev ? { ...prev, type: event.target.value as "earning" | "deduction" } : prev))}
                  className="h-9 w-full rounded-lg border bg-background px-3 text-sm"
                >
                  <option value="earning">earning</option>
                  <option value="deduction">deduction</option>
                </select>
              </div>
              <div>
                <label className="text-sm">Tax Applicable</label>
                <select
                  value={editingComponent?.is_tax_applicable ? "yes" : "no"}
                  onChange={(event) => setEditingComponent((prev) => (prev ? { ...prev, is_tax_applicable: event.target.value === "yes" } : prev))}
                  className="h-9 w-full rounded-lg border bg-background px-3 text-sm"
                >
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                </select>
              </div>
            </div>
            <TextField label="Description" value={editingComponent?.description ?? ""} onChange={(value) => setEditingComponent((prev) => (prev ? { ...prev, description: value } : prev))} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setComponentDialogOpen(false)}>Cancel</Button>
            <Button onClick={saveComponent} disabled={isPending || !(editingComponent?.name ?? "").trim()}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
