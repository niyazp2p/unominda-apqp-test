import type { PlantCode, SystemRole } from "@/types/auth";

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const PERMISSIONS = {
  USERS_READ: "users:read",
  USERS_MANAGE: "users:manage",
  ROLES_MANAGE: "roles:manage",
  TEAMS_MANAGE: "teams:manage",
  PROJECT_CREATE: "project:create",
  PROJECT_READ: "project:read",
  DMP_WRITE: "dmp:write",
  DMP_PLAN_APPROVE: "dmp:plan_approve",
  CHECKLIST_REVIEW: "checklist:review",
  GATE_APPROVE_ADMIN1: "gate:approve_admin1",
  GATE_APPROVE_ADMIN2: "gate:approve_admin2",
  DASHBOARD_VIEW: "dashboard:view",
  // CAD & Product Document Vault
  CAD_READ: "cad:read",
  CAD_UPLOAD: "cad:upload",
  CAD_APPROVE: "cad:approve",
  CAD_DELETE: "cad:delete",
} as const;

export const ROLE_LABELS: Record<SystemRole | string, { label: string; badge: string }> = {
  SUPER_ADMIN: {
    label: "Super Admin",
    badge: "bg-[#2B2A29] text-white border-[#2B2A29]",
  },
  ADMIN_1: {
    label: "Admin 1 (Primary Verifier)",
    badge: "bg-[#E6F5FC] text-[#0077B3] border-[#0095D9]/30",
  },
  ADMIN_2: {
    label: "Admin 2 (Final Approver)",
    badge: "bg-[#FDECEC] text-[#B9151A] border-[#E31E24]/30",
  },
  REVIEWER_NPC: {
    label: "Reviewer / NPC",
    badge: "bg-amber-50 text-amber-800 border-amber-200",
  },
  DESIGN_ENGINEER: {
    label: "Design Engineer",
    badge: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  MANAGEMENT: {
    label: "Executive Management",
    badge: "bg-slate-100 text-slate-700 border-slate-200",
  },
};

export function hasPermission(
  userPermissions: readonly string[] | undefined,
  roleName: string | undefined,
  requiredPermission: PermissionCode
): boolean {
  if (roleName === "SUPER_ADMIN") return true;
  if (!userPermissions) return false;
  return userPermissions.includes(requiredPermission);
}

export function hasAnyPermission(
  userPermissions: readonly string[] | undefined,
  roleName: string | undefined,
  requiredPermissions: readonly PermissionCode[]
): boolean {
  if (roleName === "SUPER_ADMIN") return true;
  if (!userPermissions) return false;
  return requiredPermissions.some((perm) => userPermissions.includes(perm));
}

export function canAccessPlant(
  userPlant: PlantCode | string | undefined,
  role: string | undefined,
  targetPlant: string
): boolean {
  if (role === "SUPER_ADMIN" || userPlant === "ALL") return true;
  if (!userPlant) return false;
  return userPlant.toUpperCase() === targetPlant.toUpperCase();
}