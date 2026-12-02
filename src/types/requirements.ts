export type RequirementCategory =
  | "ENGINEERING"
  | "TOOLING"
  | "MATERIAL"
  | "REGULATORY"
  | "PACKAGING"
  | "COSTING";

export type RequirementPriority = "HIGH" | "MEDIUM" | "LOW";

export type RequirementStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "IN_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "ARCHIVED";

export type RequirementReviewDecision = "IN_REVIEW" | "APPROVED" | "REJECTED";

export interface RequirementUserBrief {
  id: string; // UUID
  employee_id: string;
  full_name: string;
  email: string;
}

export interface RequirementCreateRequest {
  title: string;
  description?: string | null;
  part_number_ref?: string | null;
  category?: RequirementCategory;
  priority?: RequirementPriority;
  submit_immediately?: boolean; // true -> PENDING_REVIEW, false -> DRAFT
  assigned_reviewer_id?: string | null;
  target_due_date?: string | null; // YYYY-MM-DD
}

export interface RequirementUpdateRequest {
  title?: string | null;
  description?: string | null;
  part_number_ref?: string | null;
  category?: RequirementCategory | null;
  priority?: RequirementPriority | null;
  assigned_reviewer_id?: string | null;
  target_due_date?: string | null; // YYYY-MM-DD
  submit_for_review?: boolean | null;
}

export interface RequirementReviewRequest {
  decision: RequirementReviewDecision;
  remarks?: string | null;
}

export interface RequirementConvertRequest {
  create_dmp_activity?: boolean;
  target_gate_number?: 1 | 2 | 3 | 4;
  owner_user_id?: string | null;
  plan_start_date?: string | null; // YYYY-MM-DD
  plan_end_date?: string | null; // YYYY-MM-DD
  remarks?: string | null;
}

export interface RequirementArchiveRequest {
  archive: boolean; // true -> ARCHIVED, false -> DRAFT
  remarks?: string | null;
}

export interface RequirementOut {
  id: string;
  project_id: string;
  req_code: string; // e.g. "REQ-0267"
  title: string;
  description?: string | null;
  part_number_ref?: string | null;
  category: RequirementCategory | string;
  priority: RequirementPriority | string;
  status: RequirementStatus | string;
  is_converted: boolean;
  converted_dmp_activity_id?: string | null;
  converted_at?: string | null;
  requested_by: RequirementUserBrief;
  assigned_reviewer?: RequirementUserBrief | null;
  reviewed_by?: RequirementUserBrief | null;
  review_remarks?: string | null;
  reviewed_at?: string | null;
  requested_on: string; // YYYY-MM-DD
  target_due_date?: string | null; // YYYY-MM-DD
  created_at: string;
  updated_at: string;
}

export interface PaginatedRequirementsResponse {
  items: RequirementOut[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface RequirementAuditLogOut {
  id: string;
  action:
    | "CREATED"
    | "UPDATED"
    | "SUBMITTED_FOR_REVIEW"
    | "IN_REVIEW"
    | "APPROVED"
    | "REJECTED"
    | "CONVERTED"
    | "ARCHIVED"
    | "RESTORED"
    | string;
  from_status?: string | null;
  to_status?: string | null;
  actor: RequirementUserBrief;
  remarks?: string | null;
  metadata_json: Record<string, unknown>;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Overview Dashboard Analytics Contracts
// ---------------------------------------------------------------------------

export interface KPIMetricCard {
  count: number;
  delta_pct: number; // e.g., +12.0 or -5.0 vs preceding 30-day window
}

export interface RequirementsTrendPoint {
  date: string; // YYYY-MM-DD
  label: string; // e.g., "Oct 5"
  count: number;
}

export interface RequirementStatusSlice {
  status: string;
  label: string;
  count: number;
  percentage: number;
}

export interface RequirementsOverviewResponse {
  project_id: string;
  project_code: string;
  trend_days: number;
  kpis: {
    total_requirements: KPIMetricCard;
    pending_review: KPIMetricCard;
    approved: KPIMetricCard;
    rejected: KPIMetricCard;
    converted_to_projects: KPIMetricCard;
    [key: string]: KPIMetricCard;
  };
  trend_series: RequirementsTrendPoint[];
  status_breakdown: RequirementStatusSlice[];
  recent_requirements: RequirementOut[];
}

// ---------------------------------------------------------------------------
// UI Badge & Label Metadata Helpers
// ---------------------------------------------------------------------------

export const REQUIREMENT_PRIORITY_META: Record<
  RequirementPriority,
  { label: string; badgeClass: string }
> = {
  HIGH: {
    label: "High",
    badgeClass: "bg-[#FDECEC] text-[#B9151A] border-[#E31E24]/25",
  },
  MEDIUM: {
    label: "Medium",
    badgeClass: "bg-[#E6F5FC] text-[#0077B3] border-[#0095D9]/25",
  },
  LOW: {
    label: "Low",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

export const REQUIREMENT_STATUS_META: Record<
  RequirementStatus,
  { label: string; badgeClass: string; chartColor: string }
> = {
  APPROVED: {
    label: "Approved",
    badgeClass: "bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]",
    chartColor: "#16A34A",
  },
  PENDING_REVIEW: {
    label: "Pending Review",
    badgeClass: "bg-[#FEF9C3] text-[#854D0E] border-[#FDE047]",
    chartColor: "#0095D9",
  },
  IN_REVIEW: {
    label: "In Review",
    badgeClass: "bg-[#E6F5FC] text-[#0077B3] border-[#0095D9]/30",
    chartColor: "#0284C7",
  },
  REJECTED: {
    label: "Rejected",
    badgeClass: "bg-[#FEE2E2] text-[#B91C1C] border-[#FCA5A5]",
    chartColor: "#E31E24",
  },
  DRAFT: {
    label: "Draft",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
    chartColor: "#CBD5E1",
  },
  ARCHIVED: {
    label: "Archived",
    badgeClass: "bg-slate-100 text-slate-500 border-slate-200",
    chartColor: "#94A3B8",
  },
};

export const REQUIREMENT_CATEGORY_LABELS: Record<RequirementCategory, string> = {
  ENGINEERING: "Engineering & Design",
  TOOLING: "Tooling & Molding",
  MATERIAL: "Material & MDS",
  REGULATORY: "Regulatory & Homologation",
  PACKAGING: "Packaging & Logistics",
  COSTING: "Costing & Commercial",
};