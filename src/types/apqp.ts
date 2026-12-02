export interface UserRefOut {
  id: string;
  employee_id: string;
  full_name: string;
  email: string;
}

export type DmpPlanStatus =
  | "DRAFT_PLAN"
  | "PENDING_PLAN_APPROVAL"
  | "APPROVED_BASELINE";

export interface ProjectGateSummaryOut {
  id: string;
  gate_number: number;
  gate_code: string;
  gate_name: string;
  status: string;
  rag_indicator: "GREEN" | "YELLOW" | "RED" | string;
  submitted_by: UserRefOut | null;
  submitted_for_approval_at: string | null;
  admin1_approved_by: UserRefOut | null;
  admin1_approved_at: string | null;
  admin2_approved_by: UserRefOut | null;
  admin2_approved_at: string | null;
  unlocked_at: string | null;
  completed_at: string | null;
}

export interface ProjectSummaryOut {
  id: string;
  project_code: string;
  development_type: "FMS" | "BTP" | string;
  customer_name: string;
  model_name: string;
  customer_part_numbers: string[];
  customer_product_names: string[];
  minda_product_names: string[];
  umkl_code: string | null;
  plant_location: string;
  category: string;
  mds_release_status: string;
  mds_release_date: string | null;
  microplan_release_date: string | null;
  responsible_dsn: UserRefOut;
  team_id: string | null;
  team_name: string | null;
  dmp_plan_status: DmpPlanStatus;
  dmp_plan_submitted_by: UserRefOut | null;
  dmp_plan_submitted_at: string | null;
  dmp_plan_approved_by: UserRefOut | null;
  dmp_plan_approved_at: string | null;
  dmp_plan_approval_remarks: string | null;
  current_gate_number: number;
  current_gate_name: string;
  overall_status: string;
  project_rating: number | string;
  project_grade: string;
  created_at: string;
  updated_at: string;
}

export interface PaginatedProjectsResponse {
  items: ProjectSummaryOut[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface WeekBucketOut {
  key: string;
  year: number;
  month: number;
  month_label: string;
  week_of_month: number;
  week_label: string;
}

export interface MilestoneOut {
  id: string;
  track: "CUSTOMER_OTS" | "MINDA_INTERNAL" | string;
  milestone_code: string;
  milestone_label: string;
  plan_date: string | null;
  actual_date: string | null;
  plan_week: WeekBucketOut | null;
  actual_week: WeekBucketOut | null;
  slip_days: number | null;
  status: string;
  remarks: string | null;
}

export interface DMPActivityOut {
  id: string;
  project_id: string;
  project_code: string | null;
  project_name: string | null;
  gate_id: string;
  gate_number: number;
  serial_no: number;
  apqp_sno: string | null;
  activity_name: string;
  department: string;
  is_applicable: boolean;
  is_mandatory: boolean;
  owner: UserRefOut | null;
  depends_on_activity_id: string | null;
  depends_on_activity_name: string | null;
  plan_start_date: string | null;
  plan_end_date: string | null;
  actual_start_date: string | null;
  actual_end_date: string | null;
  progress_pct: number;
  is_blocker: boolean;
  blocker_reason: string | null;
  document_url: string | null;
  plan_weeks: WeekBucketOut[];
  actual_weeks: WeekBucketOut[];
  slip_days: number | null;
  is_delayed: boolean;
  status: string;
  remarks: string | null;
  updated_at: string;
}

export interface DMPActivityUpdateRequest {
  apqp_sno?: string | null;
  activity_name?: string;
  department?: string;
  is_applicable?: boolean;
  owner_user_id?: string | null;
  depends_on_activity_id?: string | null;
  plan_start_date?: string | null;
  plan_end_date?: string | null;
  actual_start_date?: string | null;
  actual_end_date?: string | null;
  progress_pct?: number;
  is_blocker?: boolean;
  blocker_reason?: string | null;
  document_url?: string | null;
  status?: string;
  remarks?: string | null;
}

export interface DMPRevisionOut {
  id: string;
  revision_number: string;
  revision_note: string;
  revision_date: string;
  prepared_by: UserRefOut;
  verified_by: UserRefOut | null;
  approved_by: UserRefOut | null;
  created_at: string;
}

export interface DMPGateSectionOut {
  gate_id: string;
  gate_number: number;
  gate_code: string;
  gate_name: string;
  status: string;
  rag_indicator: "GREEN" | "YELLOW" | "RED" | string;
  submitted_by: UserRefOut | null;
  submitted_for_approval_at: string | null;
  admin1_approved_by: UserRefOut | null;
  admin1_approved_at: string | null;
  admin2_approved_by: UserRefOut | null;
  admin2_approved_at: string | null;
  total_applicable: number;
  completed_count: number;
  delayed_count: number;
  completion_percentage: number;
  open_points: number;
  closed_points: number;
  overdue_points: number;
  activities: DMPActivityOut[];
}

export interface ProjectDetailResponse extends ProjectSummaryOut {
  gates: ProjectGateSummaryOut[];
  milestones: MilestoneOut[];
  latest_revision: DMPRevisionOut | null;
}

export interface ProjectDMPResponse {
  project_id: string;
  project_code: string;
  customer_name: string;
  model_name: string;
  customer_part_numbers: string[];
  customer_product_names: string[];
  minda_product_names: string[];
  plant_location: string;
  responsible_dsn: UserRefOut;
  dmp_plan_status: DmpPlanStatus;
  dmp_plan_submitted_by: UserRefOut | null;
  dmp_plan_submitted_at: string | null;
  dmp_plan_approved_by: UserRefOut | null;
  dmp_plan_approved_at: string | null;
  dmp_plan_approval_remarks: string | null;
  current_gate_number: number;
  overall_progress_pct: number;
  latest_revision: DMPRevisionOut | null;
  revisions: DMPRevisionOut[];
  customer_milestones: MilestoneOut[];
  minda_milestones: MilestoneOut[];
  gate_sections: DMPGateSectionOut[];
}

/* -------------------------------------------------------------------------- */
/* Concept 2: Global Activities & Tasks Hub                                   */
/* -------------------------------------------------------------------------- */

export interface GlobalActivitiesKPIsOut {
  total_activities: number;
  completed_count: number;
  completed_pct: number;
  in_progress_count: number;
  in_progress_pct: number;
  pending_count: number;
  pending_pct: number;
  overdue_count: number;
  overdue_pct: number;
  blockers_count: number;
  blockers_pct: number;
}

export interface PaginatedActivitiesResponse {
  kpis: GlobalActivitiesKPIsOut;
  items: DMPActivityOut[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

/* -------------------------------------------------------------------------- */
/* Concept 3: Quality Checksheets, Templates & Observations                   */
/* -------------------------------------------------------------------------- */

export interface ChecklistTemplateItemOut {
  id: string;
  item_code: string;
  sort_order: number;
  question_text: string;
  is_mandatory: boolean;
}

export interface ChecklistTemplateOut {
  id: string;
  sop_code: string;
  title: string;
  gate_number: number;
  checkpoint_key: string;
  is_active: boolean;
  items: ChecklistTemplateItemOut[];
}

export interface ObservationBriefOut {
  id: string;
  ticket_number: string;
  status: string;
  issue_description: string;
  target_date: string;
  assigned_to: UserRefOut;
  evidence_url: string | null;
}

export interface ChecklistResponseOut {
  id: string;
  checklist_id: string;
  item_code: string;
  sort_order: number;
  question_text: string;
  status: string;
  mom_notes: string | null;
  reviewed_by: UserRefOut | null;
  observations: ObservationBriefOut[];
  updated_at: string;
}

export interface ProjectChecklistSummaryOut {
  id: string;
  project_id: string;
  project_code: string | null;
  project_name: string | null;
  gate_id: string;
  gate_number: number;
  sop_code: string;
  title: string;
  checkpoint_key: string;
  part_number_ref: string | null;
  rev_no: string;
  review_date: string | null;
  status: string;
  prepared_by: UserRefOut | null;
  verified_by: UserRefOut | null;
  verified_at: string | null;
  approved_by: UserRefOut | null;
  approved_at: string | null;
  total_items: number;
  closed_count: number;
  open_count: number;
  overdue_count: number;
  na_count: number;
  created_at: string;
}

export interface ProjectChecklistDetailResponse extends ProjectChecklistSummaryOut {
  responses: ChecklistResponseOut[];
}

export interface GlobalChecklistsKPIsOut {
  total_templates: number;
  assigned_checklists: number;
  completed_checklists: number;
  open_items: number;
  overdue_items: number;
  na_items: number;
}

export interface GlobalChecklistsResponse {
  kpis: GlobalChecklistsKPIsOut;
  items: ProjectChecklistSummaryOut[];
}

export interface ObservationOut {
  id: string;
  ticket_number: string;
  project_id: string;
  project_code: string;
  customer_name: string;
  model_name: string;
  plant_location: string;
  gate_id: string;
  gate_number: number;
  checklist_id: string;
  sop_code: string;
  response_id: string;
  item_code: string;
  question_text: string;
  issue_description: string;
  action_plan: string | null;
  assigned_to: UserRefOut;
  raised_by: UserRefOut;
  target_date: string;
  is_overdue: boolean;
  status: string;
  evidence_url: string | null;
  closure_remarks: string | null;
  verified_by: UserRefOut | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaginatedObservationsResponse {
  items: ObservationOut[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

/* -------------------------------------------------------------------------- */
/* Gatekeeper & Approvals                                                     */
/* -------------------------------------------------------------------------- */

export interface GateBlockingReasonOut {
  rule: string;
  message: string;
  reference_id: string | null;
  reference_code: string | null;
}

export interface GateReadinessResponse {
  project_id: string;
  project_code: string;
  gate_id: string;
  gate_number: number;
  gate_code: string;
  gate_name: string;
  status: string;
  rag_indicator: string;
  previous_gate_completed: boolean;
  total_applicable_activities: number;
  completed_activities: number;
  dmp_completion_percentage: number;
  dmp_ready: boolean;
  open_checklist_items: number;
  overdue_checklist_items: number;
  open_observations_count: number;
  overdue_observations_count: number;
  checklists_ready: boolean;
  admin1_signed: boolean;
  admin1_approved_by: UserRefOut | null;
  admin1_approved_at: string | null;
  admin1_remarks: string | null;
  admin2_signed: boolean;
  admin2_approved_by: UserRefOut | null;
  admin2_approved_at: string | null;
  admin2_remarks: string | null;
  ready_for_admin1: boolean;
  ready_for_admin2: boolean;
  can_unlock_next_gate: boolean;
  blocking_reasons: GateBlockingReasonOut[];
}

export interface GateApprovalActionResponse {
  message: string;
  gate_number: number;
  gate_name: string;
  new_gate_status: string;
  next_gate_unlocked: number | null;
  project_current_gate: number;
  readiness: GateReadinessResponse;
}

export interface GateTransitionLogOut {
  id: string;
  gate_number: number;
  gate_name: string;
  action: string;
  actor: UserRefOut | null;
  blocking_reasons: Record<string, unknown>[];
  ip_address: string | null;
  created_at: string;
}

export interface ProjectCreateRequest {
  project_code?: string | null;
  development_type: "FMS" | "BTP" | string;
  customer_name: string;
  model_name: string;
  customer_part_numbers: string[];
  customer_product_names: string[];
  minda_product_names: string[];
  umkl_code?: string | null;
  plant_location: string;
  category: "A1" | "G3" | "AS" | string;
  mds_release_status: "RELEASED" | "RE_CHECK" | "NOT_RELEASED" | string;
  mds_release_date?: string | null;
  microplan_release_date?: string | null;
  responsible_dsn_id: string;
  team_id?: string | null;
}

export interface ProjectUpdateRequest {
  development_type?: "FMS" | "BTP" | string;
  customer_name?: string;
  model_name?: string;
  customer_part_numbers?: string[];
  customer_product_names?: string[];
  minda_product_names?: string[];
  umkl_code?: string | null;
  category?: "A1" | "G3" | "AS" | string;
  mds_release_status?: "RELEASED" | "RE_CHECK" | "NOT_RELEASED" | string;
  mds_release_date?: string | null;
  microplan_release_date?: string | null;
  responsible_dsn_id?: string;
  team_id?: string | null;
}

export interface DMPExcelImportResponse {
  dry_run: boolean;
  project_id: string | null;
  project_code: string | null;
  activities_parsed: number;
  activities_matched_to_template: number;
  milestones_matched: number;
  extracted_part_numbers: string[];
  warnings: string[];
}