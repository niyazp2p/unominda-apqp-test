"use client";

import React from "react";
import {
  Search,
  UserPlus,
  KeyRound,
  SlidersHorizontal,
  CheckCircle2,
  Ban,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from "lucide-react";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { UNO_MINDA_BRAND } from "@/lib/brand";
import { PERMISSIONS, ROLE_LABELS } from "@/lib/rbac";
import { useAuthStore } from "@/store/auth-store";
import type {
  AdminUserSummaryOut,
  PaginatedUsersResponse,
  RoleOut,
} from "@/types/admin";

interface UserDirectoryTabProps {
  usersPage: PaginatedUsersResponse | null;
  roles: RoleOut[];
  isLoading: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  plantFilter: string;
  onPlantFilterChange: (plant: string) => void;
  roleFilter: string;
  onRoleFilterChange: (roleId: string) => void;
  statusFilter: "ALL" | "ACTIVE" | "SUSPENDED";
  onStatusFilterChange: (status: "ALL" | "ACTIVE" | "SUSPENDED") => void;
  onlyResetRequests: boolean;
  onToggleResetRequests: () => void;
  onPageChange: (page: number) => void;
  onOpenOnboardModal: () => void;
  onSelectUser: (user: AdminUserSummaryOut, initialTab?: "overview" | "reset") => void;
}

export function UserDirectoryTab({
  usersPage,
  roles,
  isLoading,
  searchQuery,
  onSearchChange,
  plantFilter,
  onPlantFilterChange,
  roleFilter,
  onRoleFilterChange,
  statusFilter,
  onStatusFilterChange,
  onlyResetRequests,
  onToggleResetRequests,
  onPageChange,
  onOpenOnboardModal,
  onSelectUser,
}: UserDirectoryTabProps) {
  const currentUser = useAuthStore((s) => s.user);
  const canSwitchPlant =
    currentUser?.role === "SUPER_ADMIN" || currentUser?.plant_location === "ALL";

  const items = usersPage?.items ?? [];

  return (
    <div className="space-y-4">
      {/* Filter & Action Toolbar */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          {/* Search Input */}
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search ID, name, or email..."
              className="h-9 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0095D9] focus:ring-2 focus:ring-[#0095D9]/20"
            />
          </div>

          {/* Plant Filter (Unlocked for SUPER_ADMIN or ALL-plant users) */}
          {canSwitchPlant && (
            <select
              value={plantFilter}
              onChange={(e) => onPlantFilterChange(e.target.value)}
              className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-[#0095D9]"
            >
              {UNO_MINDA_BRAND.plants.map((p) => (
                <option key={p.code} value={p.code}>
                  Plant: {p.code}
                </option>
              ))}
            </select>
          )}

          {/* Role Filter */}
          <select
            value={roleFilter}
            onChange={(e) => onRoleFilterChange(e.target.value)}
            className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-[#0095D9]"
          >
            <option value="ALL">All Roles</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {ROLE_LABELS[r.name]?.label || r.name}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) =>
              onStatusFilterChange(e.target.value as "ALL" | "ACTIVE" | "SUSPENDED")
            }
            className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-[#0095D9]"
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active Only</option>
            <option value="SUSPENDED">Suspended Only</option>
          </select>

          {/* Pending Password Reset Queue Pill */}
          <button
            type="button"
            onClick={onToggleResetRequests}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition ${
              onlyResetRequests
                ? "border-[#E31E24] bg-[#FDECEC] text-[#B9151A]"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            }`}
          >
            <KeyRound className="h-3.5 w-3.5 text-[#E31E24]" />
            Password Reset Queue
          </button>
        </div>

        {/* Add Employee CTA */}
        <PermissionGate permission={PERMISSIONS.USERS_MANAGE}>
          <button
            type="button"
            onClick={onOpenOnboardModal}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#0095D9] px-4 text-xs font-semibold text-white transition hover:bg-[#0077B3]"
          >
            <UserPlus className="h-4 w-4" />
            Add New Employee
          </button>
        </PermissionGate>
      </div>

      {/* Employee Directory Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-600 uppercase">
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Role &amp; Access</th>
                <th className="px-4 py-3">Plant &amp; Dept</th>
                <th className="px-4 py-3">Reporting Manager</th>
                <th className="px-4 py-3">Account Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    Loading employees...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    No employees found matching your filters.
                  </td>
                </tr>
              ) : (
                items.map((emp) => {
                  const roleMeta = ROLE_LABELS[emp.role_name] || {
                    label: emp.role_name,
                    badge: "bg-slate-100 text-slate-700 border-slate-200",
                  };

                  return (
                    <tr
                      key={emp.id}
                      className={`transition hover:bg-slate-50/80 ${
                        emp.reset_requested ? "bg-amber-50/40" : "bg-white"
                      }`}
                    >
                      {/* Employee Info */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-800">
                            {emp.employee_id}
                          </span>
                          <span className="font-bold text-[#2B2A29]">
                            {emp.full_name}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500">{emp.email}</p>
                      </td>

                      {/* Role */}
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${roleMeta.badge}`}
                        >
                          {roleMeta.label}
                        </span>
                      </td>

                      {/* Plant & Department */}
                      <td className="px-4 py-3">
                        <span className="rounded bg-[#E6F5FC] px-2 py-0.5 text-[11px] font-bold text-[#0077B3]">
                          {emp.plant_location}
                        </span>
                        <p className="mt-1 text-[11px] text-slate-500">
                          {emp.department || "—"}
                        </p>
                      </td>

                      {/* Upline Manager */}
                      <td className="px-4 py-3 text-slate-700">
                        {emp.upline_manager_name ? (
                          <span className="font-medium">{emp.upline_manager_name}</span>
                        ) : (
                          <span className="text-slate-400">Top-level / None</span>
                        )}
                      </td>

                      {/* Status & Reset Flags */}
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {emp.is_active ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-semibold text-[#15803D]">
                              <CheckCircle2 className="h-3 w-3" />
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEE2E2] px-2 py-0.5 text-[11px] font-semibold text-[#B91C1C]">
                              <Ban className="h-3 w-3" />
                              Suspended
                            </span>
                          )}

                          {emp.reset_requested && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#E31E24]/30 bg-[#FDECEC] px-2 py-0.5 text-[10px] font-bold text-[#B9151A]">
                              <AlertCircle className="h-3 w-3" />
                              Reset Requested
                            </span>
                          )}

                          {emp.must_change_password && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                              Temp Password
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Row Actions */}
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {emp.reset_requested && (
                            <PermissionGate permission={PERMISSIONS.USERS_MANAGE}>
                              <button
                                type="button"
                                onClick={() => onSelectUser(emp, "reset")}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#E31E24] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#B9151A]"
                              >
                                <KeyRound className="h-3 w-3" />
                                Issue Temp Password
                              </button>
                            </PermissionGate>
                          )}

                          <button
                            type="button"
                            onClick={() => onSelectUser(emp, "overview")}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-[#0095D9] hover:text-[#0077B3]"
                          >
                            <SlidersHorizontal className="h-3 w-3" />
                            Manage
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {usersPage && usersPage.total > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
            <span>
              Showing page <strong>{usersPage.page}</strong> of{" "}
              <strong>{usersPage.total_pages}</strong> ({usersPage.total} total employees)
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={usersPage.page <= 1}
                onClick={() => onPageChange(usersPage.page - 1)}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={usersPage.page >= usersPage.total_pages}
                onClick={() => onPageChange(usersPage.page + 1)}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}