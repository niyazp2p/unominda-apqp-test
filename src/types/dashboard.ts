export type CheckpointStatus =
  | "ON_TIME"
  | "IN_PROGRESS"
  | "DELAYED"
  | "POSTPONED"
  | "CLOSED_WITH_DELAY"
  | "NA"
  | (string & {});

export type RagStatus = "GREEN" | "YELLOW" | "RED";

export type ProjectGrade = "A" | "B" | "C" | "D" | (string & {});

export interface CheckpointMatrixCellOut {
  checkpoint_key: string;
  sop_code: string;
  title: string;
  gate_number: number;
  status: CheckpointStatus;
  open_points: number;
  closed_points: number;
  overdue_points: number;
}

export interface MasterMatrixRowOut {
  serial_no: number;
  project_id: string;
  project_code: string;
  development_type: "FMS" | "BTP" | string;
  customer_name: string;
  model_name: string;
  customer_part_numbers: string[];
  umkl_code?: string | null;
  mds_release_status: string;
  mds_release_date?: string | null;
  microplan_release_date?: string | null;
  responsible_dsn_name: string;
  minda_product_names: string[];
  plant_location: string;
  current_gate_number: number;
  current_gate_label: string; // e.g., "Gate-2"
  category: string;

  checkpoints: CheckpointMatrixCellOut[];
  gate_statuses: Record<string, string>;

  on_time_count: number;
  in_progress_count: number;
  delayed_count: number;
  postponed_count: number;
  closed_with_delay_count: number;
  total_open_points: number;
  total_closed_points: number;
  total_overdue_points: number;
  total_points: number;
  project_rating: number | string; // Decimal serialized by FastAPI
  project_grade: ProjectGrade;
  rag_status: RagStatus;
}

export interface MasterMatrixKPIsOut {
  total_projects: number;
  rag_complete_green: number;
  rag_in_progress_yellow: number;
  rag_open_issue_red: number;
  grade_a_count: number;
  grade_b_count: number;
  grade_c_count: number;
  grade_d_count: number;
  total_open_observations: number;
  total_overdue_observations: number;
  average_project_rating: number | string;
}

export interface MasterMatrixResponse {
  plant_scope: string;
  generated_at: string;
  cached: boolean;
  kpis: MasterMatrixKPIsOut;
  rows: MasterMatrixRowOut[];
}

export const CHECKPOINT_STATUS_META: Record<
  string,
  { label: string; cellClass: string; badgeClass: string }
> = {
  ON_TIME: {
    label: "On Time",
    cellClass: "bg-[#92D050]/25 text-[#15803D] border-[#92D050]/50",
    badgeClass: "bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]",
  },
  IN_PROGRESS: {
    label: "In Progress",
    cellClass: "bg-[#FEF9C3] text-[#854D0E] border-[#FDE047]",
    badgeClass: "bg-[#FEF9C3] text-[#854D0E] border-[#FDE047]",
  },
  DELAYED: {
    label: "Delayed",
    cellClass: "bg-[#FEE2E2] text-[#B91C1C] border-[#FCA5A5]",
    badgeClass: "bg-[#FEE2E2] text-[#B91C1C] border-[#FCA5A5]",
  },
  POSTPONED: {
    label: "Postponed",
    cellClass: "bg-slate-200/80 text-slate-700 border-slate-300",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-300",
  },
  CLOSED_WITH_DELAY: {
    label: "Closed w/ Delay",
    cellClass: "bg-[#E2EFDA] text-[#166534] border-[#BBF7D0]",
    badgeClass: "bg-[#E2EFDA] text-[#166534] border-[#BBF7D0]",
  },
  NA: {
    label: "N/A",
    cellClass: "bg-slate-50 text-slate-400 border-slate-200",
    badgeClass: "bg-slate-50 text-slate-500 border-slate-200",
  },
};