"use client";

import { useMemo, useTransition } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { ExternalLink, Save } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { updateApplicantNotesAction, updateApplicantStageAction, type ApplicantRow, type ApplicantStage } from "@/features/recruitment/actions/recruitment-actions";

type ApplicantDetailSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  applicant: ApplicantRow | null;
  canManage: boolean;
  onApplicantChange: (applicant: ApplicantRow) => void;
};

const STAGE_BUTTONS: Array<{ stage: ApplicantStage; label: string }> = [
  { stage: "applied", label: "Applied" },
  { stage: "screening", label: "Screening" },
  { stage: "interview_scheduled", label: "Interview Scheduled" },
  { stage: "interview_done", label: "Interview Done" },
  { stage: "offer_extended", label: "Offer Extended" },
  { stage: "hired", label: "Hired" },
  { stage: "rejected", label: "Rejected" },
];

function stageToStatus(stage: ApplicantStage) {
  if (stage === "offer_extended") return "offer";
  if (stage === "interview_scheduled" || stage === "interview_done") return "interview";
  return stage;
}

export function ApplicantDetailSheet({ open, onOpenChange, applicant, canManage, onApplicantChange }: ApplicantDetailSheetProps) {
  const [isPending, startTransition] = useTransition();

  const sourceLabel = useMemo(() => {
    if (!applicant) return "";
    const source = applicant.source.toLowerCase();
    if (source === "linkedin") return "LinkedIn";
    if (source === "naukri") return "Naukri";
    if (source === "referral") return "Referral";
    return applicant.source;
  }, [applicant]);

  const saveNotes = () => {
    if (!applicant || !canManage) return;
    startTransition(() => {
      void updateApplicantNotesAction(applicant.id, applicant.notes ?? "").then((result) => {
        if (!result.success) {
          toast.error(result.message ?? "Could not save notes");
          return;
        }
        onApplicantChange({ ...applicant, notes: applicant.notes?.trim() || null });
        toast.success(result.message ?? "Notes updated");
      });
    });
  };

  const setStage = (stage: ApplicantStage) => {
    if (!applicant || !canManage) return;
    startTransition(() => {
      void updateApplicantStageAction(applicant.id, stage).then((result) => {
        if (!result.success) {
          toast.error(result.message ?? "Could not change status");
          return;
        }
        onApplicantChange({ ...applicant, stage, status: stageToStatus(stage) });
        toast.success("Applicant status updated");
      });
    });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{applicant?.name ?? "Applicant details"}</SheetTitle>
          <SheetDescription>View full profile, interview notes, and stage controls.</SheetDescription>
        </SheetHeader>

        {applicant ? (
          <div className="flex h-full flex-col gap-4 overflow-y-auto px-4 pb-6">
            <div className="space-y-3 rounded-lg border p-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Personal info</p>
                <Badge variant="outline" className="capitalize">{sourceLabel}</Badge>
              </div>
              <div className="grid grid-cols-1 gap-2 text-sm md:grid-cols-2">
                <div>
                  <p className="text-muted-foreground">Email</p>
                  <p>{applicant.email}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Phone</p>
                  <p>{applicant.phone ?? "—"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Current company</p>
                  <p>{applicant.current_company ?? "—"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Current designation</p>
                  <p>{applicant.current_designation ?? "—"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Experience</p>
                  <p>{applicant.experience_years} years</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Applied date</p>
                  <p>{format(new Date(applicant.applied_at), "dd MMM yyyy")}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Current salary</p>
                  <p>{applicant.current_salary ? `₹${applicant.current_salary.toLocaleString("en-IN")}` : "—"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Expected salary</p>
                  <p>{applicant.expected_salary ? `₹${applicant.expected_salary.toLocaleString("en-IN")}` : "—"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Notice period</p>
                  <p>{typeof applicant.notice_period_days === "number" ? `${applicant.notice_period_days} days` : "—"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Position</p>
                  <p>{applicant.position_title}</p>
                </div>
              </div>

              {applicant.resume_url ? (
                <a
                  href={applicant.resume_url}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Resume download link
                  <ExternalLink className="ml-2 size-4" />
                </a>
              ) : null}
            </div>

            <div className="space-y-2 rounded-lg border p-3">
              <p className="text-sm font-medium">Interview notes</p>
              <Textarea
                value={applicant.notes ?? ""}
                onChange={(event) => onApplicantChange({ ...applicant, notes: event.target.value })}
                rows={6}
                placeholder="Add interview notes"
              />
              <div className="flex justify-end">
                <Button onClick={saveNotes} disabled={!canManage || isPending}>
                  <Save className="mr-2 size-4" />
                  Save Notes
                </Button>
              </div>
            </div>

            <div className="space-y-2 rounded-lg border p-3">
              <p className="text-sm font-medium">Status change</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {STAGE_BUTTONS.map((item) => (
                  <Button
                    key={item.stage}
                    variant={item.stage === applicant.stage ? "default" : "outline"}
                    disabled={!canManage || isPending}
                    onClick={() => setStage(item.stage)}
                    className="justify-start"
                  >
                    {item.label}
                  </Button>
                ))}
              </div>
            </div>

            {canManage ? (
              <div className="rounded-lg border p-3">
                <p className="mb-2 text-sm font-medium">Employee conversion</p>
                <Link href={`/employees/new?applicantId=${applicant.id}`} className={buttonVariants({ variant: "secondary" })}>
                  Convert to Employee
                </Link>
              </div>
            ) : null}

            <div className="rounded-lg border p-3">
              <p className="mb-2 text-sm font-medium">Quick contact</p>
              <Input value={applicant.email} readOnly />
            </div>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
