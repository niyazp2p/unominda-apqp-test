export interface PermissionOut {
  id: string;
  code: string;
  module: string;
  description?: string | null;
}

export interface RoleOut {
  id: string;
  name: string;
  description?: string | null;
  is_system_role: boolean;
  permissions: PermissionOut[];
  created_at: string;
}

export interface CreateRoleRequest {
  name: string;
  description?: string | null;
  permission_codes: string[];
}

export interface AdminUserCreateRequest {
  employee_id: string;
  email: string;
  full_name: string;
  temporary_password: string;
  plant_location: string;
  department?: string | null;
  role_id: string;
  upline_manager_id?: string | null;
}

export interface AdminUserStatusUpdateRequest {
  is_active: boolean;
  reason?: string | null;
}

export interface AdminUserRoleAssignRequest {
  role_id: string;
  reason?: string | null;
}

export interface AdminHierarchyUpdateRequest {
  upline_manager_id?: string | null;
  plant_location?: string | null;
  department?: string | null;
}

export interface AdminResetPasswordRequest {
  temporary_password: string;
  force_change_on_login: boolean;
}

export interface AuditLogEntryOut {
  id: string;
  action: string;
  actor_name?: string | null;
  actor_employee_id?: string | null;
  details: Record<string, unknown>;
  ip_address?: string | null;
  created_at: string;
}

export interface AdminUserSummaryOut {
  id: string;
  employee_id: string;
  email: string;
  full_name: string;
  plant_location: string;
  department?: string | null;
  role_id: string;
  role_name: string;
  upline_manager_id?: string | null;
  upline_manager_name?: string | null;
  is_active: boolean;
  is_deleted: boolean;
  reset_requested: boolean;
  reset_requested_at?: string | null;
  must_change_password: boolean;
  created_at: string;
}

export interface PaginatedUsersResponse {
  items: AdminUserSummaryOut[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AdminUserTeamMembershipOut {
  team_id: string;
  team_name: string;
  plant_location: string;
  discipline: string;
}

export interface AdminUserDetailResponse extends AdminUserSummaryOut {
  timezone: string;
  permissions: string[];
  subordinates_count: number;
  active_sessions_count: number;
  teams: AdminUserTeamMembershipOut[];
  audit_logs: AuditLogEntryOut[];
}

export interface TeamCreateRequest {
  name: string;
  plant_location: string;
  lead_user_id?: string | null;
  description?: string | null;
}

export interface TeamMemberAssignRequest {
  user_id: string;
  discipline: "DESIGN" | "QUALITY" | "TOOLING" | "PURCHASE" | "MANUFACTURING" | string;
}

export interface TeamOut {
  id: string;
  name: string;
  plant_location: string;
  lead_user_id?: string | null;
  description?: string | null;
  is_active: boolean;
  member_count: number;
  created_at: string;
}

export interface OverdueSweepResponse {
  message: string;
  triggered_by: string;
  summary: Record<string, unknown>;
}