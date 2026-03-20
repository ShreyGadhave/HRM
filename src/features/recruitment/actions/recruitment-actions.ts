"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { jobOpeningSchema, type JobOpeningInput } from "@/features/recruitment/schemas/recruitment-schema";

type ActionResult = {
  success: boolean;
  message?: string;
  id?: string;
};

export type JobOpeningRow = {
  id: string;
  title: string;
  department_name: string;
  num_positions: number;
  applications_count: number;
  status: string;
  posted_date: string;
  department_id: string | null;
  designation_id: string | null;
  employment_type: string;
  min_experience_years: number;
  max_experience_years: number;
  min_salary: number | null;
  max_salary: number | null;
  job_description: string | null;
  requirements: string | null;
  location: string | null;
  closing_date: string | null;
};

export type ApplicantStage =
  | "applied"
  | "screening"
  | "interview_scheduled"
  | "interview_done"
  | "offer_extended"
  | "hired"
  | "rejected";

export type ApplicantRow = {
  id: string;
  job_opening_id: string;
  name: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  resume_url: string | null;
  cover_letter: string | null;
  current_company: string | null;
  current_designation: string | null;
  experience_years: number;
  current_salary: number | null;
  expected_salary: number | null;
  notice_period_days: number | null;
  source: string;
  notes: string | null;
  status: string;
  stage: ApplicantStage;
  applied_at: string;
  position_title: string;
};

type JobOpeningRecord = {
  id: string;
  title: string;
  department_id: string | null;
  designation_id: string | null;
  num_positions: number | null;
  employment_type: string | null;
  min_experience_years: number | null;
  max_experience_years: number | null;
  min_salary: number | null;
  max_salary: number | null;
  job_description: string | null;
  requirements: string | null;
  location: string | null;
  status: string | null;
  closing_date: string | null;
  created_at: string | null;
  departments: { name: string | null } | { name: string | null }[] | null;
};

type ApplicantRecord = {
  id: string;
  job_opening_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  resume_url: string | null;
  cover_letter: string | null;
  current_company: string | null;
  current_designation: string | null;
  experience_years: number | null;
  current_salary: number | null;
  expected_salary: number | null;
  notice_period_days: number | null;
  source: string | null;
  notes: string | null;
  status: string;
  applied_at: string;
  job_openings: { title: string | null } | { title: string | null }[] | null;
};

const HR_ROLES = ["admin"];
const STAGE_TAG_PATTERN = /^\[pipeline_stage:(interview_scheduled|interview_done)\]\n?/;

function asObject<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function sanitizeOptional(value?: string) {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : null;
}

function stripStageTag(notes: string | null) {
  if (!notes) return "";
  return notes.replace(STAGE_TAG_PATTERN, "").trim();
}

function getInterviewTagFromNotes(notes: string | null): ApplicantStage | null {
  const match = notes?.match(STAGE_TAG_PATTERN);
  if (!match?.[1]) return null;
  return match[1] as ApplicantStage;
}

function attachInterviewTag(notes: string, stage: ApplicantStage) {
  if (stage !== "interview_scheduled" && stage !== "interview_done") {
    return notes.trim();
  }
  const cleaned = notes.trim();
  return `[pipeline_stage:${stage}]${cleaned ? `\n${cleaned}` : ""}`;
}

function statusToStage(status: string, notes: string | null): ApplicantStage {
  if (status === "applied") return "applied";
  if (status === "screening") return "screening";
  if (status === "offer") return "offer_extended";
  if (status === "hired") return "hired";
  if (status === "rejected") return "rejected";
  const interviewTag = getInterviewTagFromNotes(notes);
  return interviewTag ?? "interview_scheduled";
}

function stageToStatus(stage: ApplicantStage) {
  if (stage === "offer_extended") return "offer";
  if (stage === "interview_scheduled" || stage === "interview_done") return "interview";
  return stage;
}

async function getCurrentProfile() {
  const supabase = await createClient();
  const userResponse = await supabase.auth.getUser();
  const userId = userResponse.data.user?.id;

  if (!userId) return null;

  const profileResponse = await supabase.from("profiles").select("id, role").eq("id", userId).maybeSingle();
  return profileResponse.data;
}

async function ensureHrAccess() {
  const profile = await getCurrentProfile();
  if (!profile?.role || !HR_ROLES.includes(profile.role)) {
    return null;
  }
  return profile;
}

function toOpeningRow(opening: JobOpeningRecord, applicationsCount: number): JobOpeningRow {
  const department = asObject<{ name: string | null }>(opening.departments);
  return {
    id: opening.id,
    title: opening.title,
    department_name: department?.name ?? "Unassigned",
    num_positions: Number(opening.num_positions ?? 1),
    applications_count: applicationsCount,
    status: opening.status ?? "open",
    posted_date: opening.created_at ?? new Date().toISOString(),
    department_id: opening.department_id,
    designation_id: opening.designation_id,
    employment_type: opening.employment_type ?? "full_time",
    min_experience_years: Number(opening.min_experience_years ?? 0),
    max_experience_years: Number(opening.max_experience_years ?? 10),
    min_salary: opening.min_salary ? Number(opening.min_salary) : null,
    max_salary: opening.max_salary ? Number(opening.max_salary) : null,
    job_description: opening.job_description,
    requirements: opening.requirements,
    location: opening.location,
    closing_date: opening.closing_date,
  };
}

function toApplicantRow(applicant: ApplicantRecord): ApplicantRow {
  const opening = asObject<{ title: string | null }>(applicant.job_openings);
  const stage = statusToStage(applicant.status, applicant.notes);

  return {
    id: applicant.id,
    job_opening_id: applicant.job_opening_id,
    name: `${applicant.first_name} ${applicant.last_name}`.trim(),
    first_name: applicant.first_name,
    last_name: applicant.last_name,
    email: applicant.email,
    phone: applicant.phone,
    resume_url: applicant.resume_url,
    cover_letter: applicant.cover_letter,
    current_company: applicant.current_company,
    current_designation: applicant.current_designation,
    experience_years: Number(applicant.experience_years ?? 0),
    current_salary: applicant.current_salary ? Number(applicant.current_salary) : null,
    expected_salary: applicant.expected_salary ? Number(applicant.expected_salary) : null,
    notice_period_days: applicant.notice_period_days,
    source: applicant.source ?? "direct",
    notes: stripStageTag(applicant.notes) || null,
    status: applicant.status,
    stage,
    applied_at: applicant.applied_at,
    position_title: opening?.title ?? "Unknown role",
  };
}

export async function getRecruitmentFormOptionsAction() {
  const supabase = await createClient();
  const [departmentsResult, designationsResult] = await Promise.all([
    supabase.from("departments").select("id, name").order("name", { ascending: true }),
    supabase.from("designations").select("id, title, department_id").order("title", { ascending: true }),
  ]);

  return {
    departments: departmentsResult.data ?? [],
    designations: designationsResult.data ?? [],
  };
}

export async function fetchJobOpeningsAction(): Promise<JobOpeningRow[]> {
  const supabase = await createClient();

  const [openingsResult, applicantsResult] = await Promise.all([
    supabase
      .from("job_openings")
      .select(
        "id, title, department_id, designation_id, num_positions, employment_type, min_experience_years, max_experience_years, min_salary, max_salary, job_description, requirements, location, status, closing_date, created_at, departments(name)",
      )
      .order("created_at", { ascending: false }),
    supabase.from("job_applicants").select("id, job_opening_id"),
  ]);

  const countMap = new Map<string, number>();
  for (const row of applicantsResult.data ?? []) {
    const existing = countMap.get(row.job_opening_id) ?? 0;
    countMap.set(row.job_opening_id, existing + 1);
  }

  return (openingsResult.data as JobOpeningRecord[] | null | undefined)?.map((opening) => toOpeningRow(opening, countMap.get(opening.id) ?? 0)) ?? [];
}

export async function fetchApplicantPipelineAction(jobOpeningId?: string): Promise<ApplicantRow[]> {
  const supabase = await createClient();

  let query = supabase
    .from("job_applicants")
    .select(
      "id, job_opening_id, first_name, last_name, email, phone, resume_url, cover_letter, current_company, current_designation, experience_years, current_salary, expected_salary, notice_period_days, source, notes, status, applied_at, job_openings(title)",
    )
    .order("applied_at", { ascending: false });

  if (jobOpeningId) {
    query = query.eq("job_opening_id", jobOpeningId);
  }

  const result = await query;
  return ((result.data ?? []) as ApplicantRecord[]).map(toApplicantRow);
}

export async function fetchJobOpeningByIdAction(id: string) {
  const supabase = await createClient();
  const result = await supabase
    .from("job_openings")
    .select(
      "id, title, department_id, designation_id, num_positions, employment_type, min_experience_years, max_experience_years, min_salary, max_salary, job_description, requirements, location, closing_date",
    )
    .eq("id", id)
    .maybeSingle();

  return result.data;
}

export async function createJobOpeningAction(input: JobOpeningInput): Promise<ActionResult> {
  const isHr = await ensureHrAccess();
  if (!isHr) {
    return { success: false, message: "Not authorized" };
  }

  const parsed = jobOpeningSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0]?.message ?? "Invalid job opening data" };
  }

  const values = parsed.data;
  if (values.max_experience_years < values.min_experience_years) {
    return { success: false, message: "Max experience must be greater than or equal to min experience" };
  }

  if (typeof values.min_salary === "number" && typeof values.max_salary === "number" && values.max_salary < values.min_salary) {
    return { success: false, message: "Max salary must be greater than or equal to min salary" };
  }

  const supabase = await createClient();
  const authResult = await supabase.auth.getUser();

  const payload = {
    title: values.title,
    department_id: values.department_id,
    designation_id: values.designation_id,
    num_positions: values.num_positions,
    employment_type: values.employment_type,
    min_experience_years: values.min_experience_years,
    max_experience_years: values.max_experience_years,
    min_salary: typeof values.min_salary === "number" ? values.min_salary : null,
    max_salary: typeof values.max_salary === "number" ? values.max_salary : null,
    job_description: sanitizeOptional(values.job_description),
    requirements: sanitizeOptional(values.requirements),
    location: sanitizeOptional(values.location),
    closing_date: sanitizeOptional(values.closing_date),
    posted_by: authResult.data.user?.id ?? null,
    status: "open",
  };

  const insert = await supabase.from("job_openings").insert(payload).select("id").single();
  if (insert.error) {
    return { success: false, message: insert.error.message };
  }

  revalidatePath("/recruitment");
  return { success: true, id: insert.data.id };
}

export async function updateJobOpeningAction(id: string, input: JobOpeningInput): Promise<ActionResult> {
  const isHr = await ensureHrAccess();
  if (!isHr) {
    return { success: false, message: "Not authorized" };
  }

  const parsed = jobOpeningSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0]?.message ?? "Invalid job opening data" };
  }

  const values = parsed.data;
  if (values.max_experience_years < values.min_experience_years) {
    return { success: false, message: "Max experience must be greater than or equal to min experience" };
  }

  if (typeof values.min_salary === "number" && typeof values.max_salary === "number" && values.max_salary < values.min_salary) {
    return { success: false, message: "Max salary must be greater than or equal to min salary" };
  }

  const supabase = await createClient();
  const update = await supabase
    .from("job_openings")
    .update({
      title: values.title,
      department_id: values.department_id,
      designation_id: values.designation_id,
      num_positions: values.num_positions,
      employment_type: values.employment_type,
      min_experience_years: values.min_experience_years,
      max_experience_years: values.max_experience_years,
      min_salary: typeof values.min_salary === "number" ? values.min_salary : null,
      max_salary: typeof values.max_salary === "number" ? values.max_salary : null,
      job_description: sanitizeOptional(values.job_description),
      requirements: sanitizeOptional(values.requirements),
      location: sanitizeOptional(values.location),
      closing_date: sanitizeOptional(values.closing_date),
    })
    .eq("id", id);

  if (update.error) {
    return { success: false, message: update.error.message };
  }

  revalidatePath("/recruitment");
  return { success: true, id };
}

export async function closeJobOpeningAction(id: string): Promise<ActionResult> {
  const isHr = await ensureHrAccess();
  if (!isHr) {
    return { success: false, message: "Not authorized" };
  }

  const supabase = await createClient();
  const update = await supabase.from("job_openings").update({ status: "closed" }).eq("id", id);
  if (update.error) {
    return { success: false, message: update.error.message };
  }

  revalidatePath("/recruitment");
  return { success: true, id };
}

export async function updateApplicantStageAction(applicantId: string, stage: ApplicantStage): Promise<ActionResult> {
  const isHr = await ensureHrAccess();
  if (!isHr) {
    return { success: false, message: "Not authorized" };
  }

  const supabase = await createClient();
  const applicantResult = await supabase.from("job_applicants").select("id, notes").eq("id", applicantId).maybeSingle();

  if (!applicantResult.data) {
    return { success: false, message: "Applicant not found" };
  }

  const notes = stripStageTag(applicantResult.data.notes);
  const nextNotes =
    stage === "interview_scheduled" || stage === "interview_done" ? attachInterviewTag(notes, stage) : notes;

  const update = await supabase
    .from("job_applicants")
    .update({
      status: stageToStatus(stage),
      notes: nextNotes || null,
    })
    .eq("id", applicantId);

  if (update.error) {
    return { success: false, message: update.error.message };
  }

  revalidatePath("/recruitment");
  return { success: true };
}

export async function updateApplicantNotesAction(applicantId: string, notes: string): Promise<ActionResult> {
  const isHr = await ensureHrAccess();
  if (!isHr) {
    return { success: false, message: "Not authorized" };
  }

  const supabase = await createClient();
  const existing = await supabase.from("job_applicants").select("id, notes").eq("id", applicantId).maybeSingle();
  if (!existing.data) {
    return { success: false, message: "Applicant not found" };
  }

  const interviewTag = getInterviewTagFromNotes(existing.data.notes);
  const cleanedNotes = notes.trim();
  const payloadNotes = interviewTag ? attachInterviewTag(cleanedNotes, interviewTag) : cleanedNotes;

  const update = await supabase
    .from("job_applicants")
    .update({ notes: payloadNotes || null })
    .eq("id", applicantId);

  if (update.error) {
    return { success: false, message: update.error.message };
  }

  revalidatePath("/recruitment");
  return { success: true, message: "Interview notes updated" };
}

export async function fetchApplicantEmployeePrefillAction(applicantId: string) {
  const isHr = await ensureHrAccess();
  if (!isHr) {
    return null;
  }

  const supabase = await createClient();
  const applicantResult = await supabase
    .from("job_applicants")
    .select("id, first_name, last_name, email, phone, resume_url, expected_salary, experience_years, job_opening_id, job_openings(department_id, designation_id, employment_type, location)")
    .eq("id", applicantId)
    .maybeSingle();

  if (!applicantResult.data) {
    return null;
  }

  const opening = asObject<{
    department_id: string | null;
    designation_id: string | null;
    employment_type: string | null;
    location: string | null;
  }>(applicantResult.data.job_openings as { department_id: string | null; designation_id: string | null; employment_type: string | null; location: string | null } | { department_id: string | null; designation_id: string | null; employment_type: string | null; location: string | null }[] | null);

  return {
    first_name: applicantResult.data.first_name,
    last_name: applicantResult.data.last_name,
    email: applicantResult.data.email,
    phone: applicantResult.data.phone ?? "",
    resume_url: applicantResult.data.resume_url ?? "",
    department_id: opening?.department_id ?? "",
    designation_id: opening?.designation_id ?? "",
    employment_type: opening?.employment_type ?? "full_time",
    work_location: opening?.location ?? "",
    base_salary: Number(applicantResult.data.expected_salary ?? 0),
    date_of_joining: new Date().toISOString().slice(0, 10),
    status: "active",
    currency: "INR",
  };
}
