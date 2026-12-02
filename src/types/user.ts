import type { PermissionCode, PlantCode, SystemRole } from "./auth";

export interface UplineManagerSummary {
  id: string;
  employee_id: string;
  full_name: string;
  email: string;
}

export interface UserTeamSummary {
  team_id: string;
  team_name: string;
  plant_location: PlantCode | string;
  discipline: "DESIGN" | "QUALITY" | "TOOLING" | "PURCHASE" | string;
}

export interface UserProfileResponse {
  id: string;
  employee_id: string;
  email: string;
  full_name: string;
  plant_location: PlantCode | string;
  department?: string | null;
  avatar_url?: string | null;
  timezone: string;
  preferences: Record<string, unknown>;
  role: SystemRole | string;
  permissions: PermissionCode[];
  upline_manager?: UplineManagerSummary | null;
  teams: UserTeamSummary[];
  must_change_password: boolean;
  created_at: string; // ISO-8601 timestamp
}

export interface UserProfileUpdateRequest {
  full_name?: string | null;
  avatar_url?: string | null;
  timezone?: string | null;
  preferences?: Record<string, unknown> | null;
}

export interface ChangePasswordRequest {
  old_password: string;
  new_password: string; // Min 8 chars, at least 1 letter + 1 number
}

export interface UserSessionResponse {
  id: string;
  device_name?: string | null;
  ip_address?: string | null;
  user_agent?: string | null;
  is_current: boolean;
  last_active_at: string;
  created_at: string;
  expires_at: string;
}

export interface AccountAnonymizeRequest {
  confirm_password: string;
}

export interface UserActionResponse {
  message: string;
  detail?: string | null;
}