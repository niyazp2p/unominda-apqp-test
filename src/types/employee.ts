export type EmploymentType = "PERMANENT" | "CONTRACT" | "PROBATION" | "INTERN";
export type LeaveType = "CASUAL" | "SICK" | "EARNED" | "COMP_OFF";
export type LeaveDecision = "APPROVED" | "REJECTED";
export type EmployeeDocType =
  | "OFFER_LETTER"
  | "ID_PROOF"
  | "QUALIFICATION"
  | "NDA"
  | "APPRAISAL"
  | "OTHER";

export interface WorkShiftOut {
  id: string;
  name: string;
  start_time: string;
  end_time: string;
  plant_location: string;
  is_active: boolean;
}

export interface EmployeeListItemOut {
  id: string;
  employee_id: string;
  email: string;
  full_name: string;
  designation?: string | null;
  department?: string | null;
  plant_location: string;
  work_location?: string | null;
  employment_type: EmploymentType | string;
  is_active: boolean;
  role_name: string;
  active_tasks_count: number;
  overdue_tasks_count: number;
}

export interface PaginatedEmployeesResponse {
  items: EmployeeListItemOut[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface WorkloadBreakdownOut {
  workload_pct: number;
  total_activities: number;
  in_progress_count: number;
  completed_count: number;
  pending_count: number;
  overdue_count: number;
}

export interface EmployeeProjectAllocationOut {
  project_id: string;
  project_code: string;
  customer_name: string;
  model_name: string;
  plant_location: string;
  current_gate_number: number;
  project_grade: string;
  role_in_project: string;
  allocation_pct: number;
}

export interface AssignedWorkItemOut {
  id: string;
  source_type: "DMP_ACTIVITY" | "OBSERVATION_TICKET" | "REQUIREMENT_REVIEW";
  title: string;
  project_id: string;
  project_code: string;
  gate_label: string;
  due_date?: string | null;
  status: string;
}

export interface EmployeeWorkHistoryItemOut {
  id: string;
  event_date: string;
  activity_title: string;
  remarks: string;
  source: string;
}

export interface EmployeeWorkspaceResponse {
  id: string;
  employee_id: string;
  email: string;
  full_name: string;
  designation?: string | null;
  department?: string | null;
  phone_number?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  plant_location: string;
  work_location?: string | null;
  joining_date?: string | null;
  experience_years?: number | null;
  employment_type: string;
  is_active: boolean;
  role_id: string;
  role_name: string;
  upline_manager_id?: string | null;
  upline_manager_name?: string | null;
  shift?: WorkShiftOut | null;
  teams: Array<{
    team_id: string;
    team_name: string;
    plant_location: string;
    discipline: string;
  }>;
  workload: WorkloadBreakdownOut;
  active_projects_count: number;
  project_allocations: EmployeeProjectAllocationOut[];
  recent_assigned_activities: AssignedWorkItemOut[];
  work_history: EmployeeWorkHistoryItemOut[];
}

export interface EmployeeProfilePatchRequest {
  full_name?: string | null;
  designation?: string | null;
  department?: string | null;
  phone_number?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  joining_date?: string | null;
  employment_type?: EmploymentType | null;
  work_location?: string | null;
  plant_location?: string | null;
  shift_id?: string | null;
  upline_manager_id?: string | null;
}

export interface EmployeeDocumentOut {
  id: string;
  user_id: string;
  doc_type: string;
  title: string;
  file_url: string;
  uploaded_by_name: string;
  uploaded_at: string;
}

export interface PerformanceReviewOut {
  id: string;
  user_id: string;
  employee_name: string;
  review_cycle: string;
  goals_json: Array<Record<string, unknown>>;
  self_assessment?: string | null;
  manager_feedback?: string | null;
  rating?: number | string | null;
  reviewed_by_name?: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface LeaveRequestOut {
  id: string;
  user_id: string;
  employee_name: string;
  employee_code: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  days_count: number | string;
  reason: string;
  status: string;
  approved_by_name?: string | null;
  reviewer_remarks?: string | null;
  decided_at?: string | null;
  created_at: string;
}