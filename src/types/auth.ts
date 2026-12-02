export interface LoginRequest {
  identifier: string; // Employee ID (e.g., UM0001 / UM1003) or corporate email
  password: string;
  device_name?: string | null;
}

export interface AuthUserSummary {
  id: string; // UUID
  employee_id: string;
  email: string;
  full_name: string;
  role: SystemRole | string;
  plant_location: PlantCode | string;
  permissions: PermissionCode[];
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: "bearer" | string;
  expires_in: number; // Default 900s (15 min)
  must_change_password: boolean;
  user: AuthUserSummary;
}

export interface RefreshTokenRequest {
  refresh_token: string;
}

export interface ForgotPasswordRequest {
  identifier: string; // Employee ID or corporate email
  reason?: string | null;
}

export interface AuthMessageResponse {
  message: string;
  detail?: string | null;
}

export type SystemRole =
  | "SUPER_ADMIN"
  | "ADMIN_1"
  | "ADMIN_2"
  | "REVIEWER_NPC"
  | "DESIGN_ENGINEER"
  | "MANAGEMENT";

export type PlantCode = "ALL" | "BWL" | "GUJ" | "SUK" | "MANESAR";

export type PermissionCode =
  | "users:read"
  | "users:manage"
  | "roles:manage"
  | "teams:manage"
  | "project:create"
  | "project:read"
  | "dmp:write"
  | "checklist:review"
  | "gate:approve_admin1"
  | "gate:approve_admin2"
  | "dashboard:view"
  | (string & {});