"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { DndContext, PointerSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { format } from "date-fns";
import { BriefcaseBusiness, GripVertical } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ApplicantDetailSheet } from "@/features/recruitment/components/applicant-detail-sheet";
import {
  closeJobOpeningAction,
  fetchApplicantPipelineAction,
  fetchJobOpeningsAction,
  updateApplicantStageAction,
  type ApplicantRow,
  type ApplicantStage,
  type JobOpeningRow,
} from "@/features/recruitment/actions/recruitment-actions";

type RecruitmentPageViewProps = {
  initialOpenings: JobOpeningRow[];
  initialApplicants: ApplicantRow[];
  canManage: boolean;
};

type StageColumn = {
  id: ApplicantStage;
  title: string;
};

const COLUMNS: StageColumn[] = [
  { id: "applied", title: "Applied" },
  { id: "screening", title: "Screening" },
  { id: "interview_scheduled", title: "Interview Scheduled" },
  { id: "interview_done", title: "Interview Done" },
  { id: "offer_extended", title: "Offer Extended" },
  { id: "hired", title: "Hired" },
  { id: "rejected", title: "Rejected" },
];

function sourceVariant(source: string): "default" | "secondary" | "outline" {
  const normalized = source.toLowerCase();
  if (normalized === "linkedin") return "default";
  if (normalized === "naukri") return "secondary";
  return "outline";
}

function stageToStatus(stage: ApplicantStage) {
  if (stage === "offer_extended") return "offer";
  if (stage === "interview_scheduled" || stage === "interview_done") return "interview";
  return stage;
}

function statusBadgeVariant(status: string): "default" | "secondary" | "outline" {
  if (status === "open") return "default";
  if (status === "closed") return "secondary";
  return "outline";
}

function KanbanColumn({
  column,
  applicants,
  onCardClick,
}: {
  column: StageColumn;
  applicants: ApplicantRow[];
  onCardClick: (applicant: ApplicantRow) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });

  return (
    <div
      ref={setNodeRef}
      className={`w-72 shrink-0 rounded-xl border p-2 ${isOver ? "bg-muted/70" : "bg-muted/30"}`}
    >
      <div className="mb-2 flex items-center justify-between px-1">
        <p className="text-sm font-medium">{column.title}</p>
        <Badge variant="outline">{applicants.length}</Badge>
      </div>

      <div className="space-y-2">
        {applicants.map((applicant) => (
          <ApplicantCard key={applicant.id} applicant={applicant} onClick={() => onCardClick(applicant)} />
        ))}
      </div>
    </div>
  );
}

function ApplicantCard({ applicant, onClick }: { applicant: ApplicantRow; onClick: () => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: applicant.id,
    data: { stage: applicant.stage },
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.6 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="rounded-lg border bg-card p-2 text-sm shadow-xs transition hover:ring-1 hover:ring-foreground/10"
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <button type="button" className="text-left" onClick={onClick}>
          <p className="font-medium leading-tight">{applicant.name}</p>
          <p className="text-xs text-muted-foreground">{applicant.email}</p>
        </button>
        <button type="button" className="mt-0.5 rounded p-1 hover:bg-muted" {...attributes} {...listeners}>
          <GripVertical className="size-4" />
        </button>
      </div>
      <p className="text-xs text-muted-foreground">{applicant.position_title}</p>
      <p className="text-xs">{applicant.experience_years} years exp</p>
      <p className="text-xs text-muted-foreground">Applied {format(new Date(applicant.applied_at), "dd MMM yyyy")}</p>
      <div className="mt-2">
        <Badge variant={sourceVariant(applicant.source)}>{applicant.source}</Badge>
      </div>
    </div>
  );
}

export function RecruitmentPageView({ initialOpenings, initialApplicants, canManage }: RecruitmentPageViewProps) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));
  const [activeTab, setActiveTab] = useState<"jobs" | "pipeline">("jobs");
  const [openings, setOpenings] = useState<JobOpeningRow[]>(initialOpenings);
  const [applicants, setApplicants] = useState<ApplicantRow[]>(initialApplicants);
  const [selectedJobOpeningId, setSelectedJobOpeningId] = useState<string>("");
  const [selectedApplicant, setSelectedApplicant] = useState<ApplicantRow | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const groupedApplicants = useMemo(() => {
    return COLUMNS.reduce<Record<ApplicantStage, ApplicantRow[]>>((acc, column) => {
      acc[column.id] = applicants.filter((item) => item.stage === column.id);
      return acc;
    }, {
      applied: [],
      screening: [],
      interview_scheduled: [],
      interview_done: [],
      offer_extended: [],
      hired: [],
      rejected: [],
    });
  }, [applicants]);

  const refreshJobOpenings = () => {
    startTransition(() => {
      void fetchJobOpeningsAction().then((rows) => setOpenings(rows));
    });
  };

  const refreshApplicants = (jobOpeningId?: string) => {
    startTransition(() => {
      void fetchApplicantPipelineAction(jobOpeningId).then((rows) => {
        setApplicants(rows);
      });
    });
  };

  const closePosition = (id: string) => {
    startTransition(() => {
      void closeJobOpeningAction(id).then((result) => {
        if (!result.success) {
          toast.error(result.message ?? "Could not close position");
          return;
        }
        toast.success("Position closed");
        refreshJobOpenings();
      });
    });
  };

  const openPipelineForJob = (jobOpeningId: string) => {
    setSelectedJobOpeningId(jobOpeningId);
    setActiveTab("pipeline");
    refreshApplicants(jobOpeningId);
  };

  const onDragEnd = (event: DragEndEvent) => {
    const applicantId = String(event.active.id);
    const targetStage = event.over?.id as ApplicantStage | undefined;
    if (!targetStage) return;

    const currentApplicant = applicants.find((item) => item.id === applicantId);
    if (!currentApplicant || currentApplicant.stage === targetStage) return;

    const previous = applicants;
    const next = applicants.map((item) => {
      if (item.id !== applicantId) return item;
      return {
        ...item,
        stage: targetStage,
        status: stageToStatus(targetStage),
      };
    });
    setApplicants(next);

    startTransition(() => {
      void updateApplicantStageAction(applicantId, targetStage).then((result) => {
        if (!result.success) {
          setApplicants(previous);
          toast.error(result.message ?? "Could not update applicant stage");
          return;
        }
        toast.success("Applicant moved");
      });
    });
  };

  const onSheetApplicantChanged = (updated: ApplicantRow) => {
    setApplicants((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    setSelectedApplicant(updated);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Track job openings and applicant movement from applied to hired.</p>
        {canManage ? (
          <Link href="/recruitment/new" className={buttonVariants({ size: "sm" })}>
            <BriefcaseBusiness className="mr-2 size-4" />
            Add Job Opening
          </Link>
        ) : null}
      </div>

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "jobs" | "pipeline")}>
        <TabsList>
          <TabsTrigger value="jobs">Job Openings</TabsTrigger>
          <TabsTrigger value="pipeline">Applicant Pipeline</TabsTrigger>
        </TabsList>

        <TabsContent value="jobs" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>All Positions</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Positions</TableHead>
                    <TableHead>Applications</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Posted date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {openings.map((opening) => (
                    <TableRow key={opening.id}>
                      <TableCell>{opening.title}</TableCell>
                      <TableCell>{opening.department_name}</TableCell>
                      <TableCell>{opening.num_positions}</TableCell>
                      <TableCell>{opening.applications_count}</TableCell>
                      <TableCell>
                        <Badge variant={statusBadgeVariant(opening.status)} className="capitalize">
                          {opening.status.replaceAll("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell>{format(new Date(opening.posted_date), "dd MMM yyyy")}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          <Button variant="outline" size="sm" onClick={() => openPipelineForJob(opening.id)}>
                            View Applications
                          </Button>
                          {canManage ? (
                            <Link href={`/recruitment/${opening.id}/edit`} className={buttonVariants({ variant: "secondary", size: "sm" })}>
                              Edit
                            </Link>
                          ) : null}
                          {canManage ? (
                            <Button variant="ghost" size="sm" disabled={isPending || opening.status === "closed"} onClick={() => closePosition(opening.id)}>
                              Close Position
                            </Button>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pipeline" className="space-y-4">
          <Card>
            <CardContent className="pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedJobOpeningId}
                  onChange={(event) => {
                    const value = event.target.value;
                    setSelectedJobOpeningId(value);
                    refreshApplicants(value || undefined);
                  }}
                  className="h-9 rounded-lg border bg-background px-3 text-sm"
                >
                  <option value="">All job openings</option>
                  {openings.map((opening) => (
                    <option key={opening.id} value={opening.id}>
                      {opening.title}
                    </option>
                  ))}
                </select>
                <Button variant="outline" onClick={() => refreshApplicants(selectedJobOpeningId || undefined)} disabled={isPending}>
                  Refresh
                </Button>
              </div>
            </CardContent>
          </Card>

          <DndContext sensors={sensors} onDragEnd={onDragEnd}>
            <div className="overflow-x-auto pb-2">
              <div className="flex min-w-max gap-3">
                {COLUMNS.map((column) => (
                  <KanbanColumn
                    key={column.id}
                    column={column}
                    applicants={groupedApplicants[column.id]}
                    onCardClick={(applicant) => {
                      setSelectedApplicant(applicant);
                      setSheetOpen(true);
                    }}
                  />
                ))}
              </div>
            </div>
          </DndContext>
        </TabsContent>
      </Tabs>

      <ApplicantDetailSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        applicant={selectedApplicant}
        canManage={canManage}
        onApplicantChange={onSheetApplicantChanged}
      />
    </div>
  );
}
