"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  X,
  KeyRound,
  Shield,
  GitBranch,
  Ban,
  CheckCircle2,
  History,
  AlertCircle,
} from "lucide-react";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { apiClient, parseApiError } from "@/lib/api-client";
import { PERMISSIONS, ROLE_LABELS } from "@/lib/rbac";
import { useAuthStore } from "@/store/auth-store";
import type {
  AdminUserDetailResponse,
  AdminUserSummaryOut,
  RoleOut,
} from "@/types/admin";

interface UserDetailDrawerProps {
  userId: string | null;
  initialSection?: "overview" | "reset";
  roles: RoleOut[];
  allUsers: AdminUserSummaryOut[];
  onClose: () => void;
  onUpdated: () => void;
}

export function UserDetailDrawer({
  userId,
  initialSection = "overview",
  roles,
  allUsers,
  onClose,
  onUpdated,
}: UserDetailDrawerProps) {
  const currentUser = useAuthStore((s) => s.user);
  const [detail, setDetail] = useState<AdminUserDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Editable Fields
  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [roleReason, setRoleReason] = useState("");
  const [uplineId, setUplineId] = useState("");
  const [plant, setPlant] = useState("BWL");
  const [department, setDepartment] = useState("");
  const [tempPassword, setTempPassword] = useState("MindaReset@2026");
  const [forceChangeOnLogin, setForceChangeOnLogin] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const loadDetail = useCallback(async (targetId: string) => {
    setIsLoading(true);
    setFeedback(null);
    try {
      const { data } = await apiClient.get<AdminUserDetailResponse>(
        `/admin/users/${targetId}`
      );
      setDetail(data);
      setSelectedRoleId(data.role_id);
      setUplineId(data.upline_manager_id || "");
      setPlant(data.plant_location);
      setDepartment(data.department || "");
    } catch (err) {
      setFeedback({ type: "error", text: parseApiError(err).message });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (userId) {
      void loadDetail(userId);
    } else {
      setDetail(null);
    }
  }, [userId, loadDetail]);

  if (!userId) return null;

  async function handleRoleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!detail || busyAction) return;
    setBusyAction("role");
    setFeedback(null);
    try {
      await apiClient.put(`/admin/users/${detail.id}/roles`, {
        role_id: selectedRoleId,
        reason: roleReason.trim() || null,
      });
      setRoleReason("");
      setFeedback({ type: "success", text: "Employee role updated." });
      await loadDetail(detail.id);
      onUpdated();
    } catch (err) {
      setFeedback({ type: "error", text: parseApiError(err).message });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleHierarchyUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!detail || busyAction) return;
    setBusyAction("hierarchy");
    setFeedback(null);
    try {
      await apiClient.patch(`/admin/users/${detail.id}/hierarchy`, {
        upline_manager_id: uplineId || null,
        plant_location: plant,
        department: department.trim() || null,
      });
      setFeedback({
        type: "success",
        text: "Reporting manager and plant assignment saved.",
      });
      await loadDetail(detail.id);
      onUpdated();
    } catch (err) {
      setFeedback({ type: "error", text: parseApiError(err).message });
    } finally {
      setBusyAction(null);
    }
  }

  async function handlePasswordReset(e: React.FormEvent) {
    e.preventDefault();
    if (!detail || busyAction) return;
    setBusyAction("password");
    setFeedback(null);
    try {
      await apiClient.post(`/admin/users/${detail.id}/reset-password`, {
        temporary_password: tempPassword,
        force_change_on_login: forceChangeOnLogin,
      });
      setFeedback({
        type: "success",
        text: `Temporary password issued. Share "${tempPassword}" securely with ${detail.full_name}.`,
      });
      await loadDetail(detail.id);
      onUpdated();
    } catch (err) {
      setFeedback({ type: "error", text: parseApiError(err).message });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleToggleStatus() {
    if (!detail || busyAction) return;
    setBusyAction("status");
    setFeedback(null);
    try {
      const nextActive = !detail.is_active;
      await apiClient.patch(`/admin/users/${detail.id}/status`, {
        is_active: nextActive,
        reason: nextActive ? "Reactivated by admin" : "Suspended by admin",
      });
      setFeedback({
        type: "success",
        text: nextActive
          ? "Employee account reactivated."
          : "Employee suspended and all active sessions signed out.",
      });
      await loadDetail(detail.id);
      onUpdated();
    } catch (err) {
      setFeedback({ type: "error", text: parseApiError(err).message });
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <p className="font-mono text-xs font-bold text-[#0095D9]">
              {detail?.employee_id || "Loading..."}
            </p>
            <h2 className="text-base font-extrabold text-[#2B2A29]">
              {detail?.full_name || "Employee Details"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Drawer Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6 text-xs">
          {feedback && (
            <div
              className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 font-medium ${
                feedback.type === "success"
                  ? "border-[#86EFAC] bg-[#DCFCE7] text-[#15803D]"
                  : "border-[#E31E24]/30 bg-[#FDECEC] text-[#B9151A]"
              }`}
            >
              {feedback.type === "success" ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {isLoading || !detail ? (
            <div className="py-12 text-center text-slate-500">
              Loading employee record &amp; audit trail...
            </div>
          ) : (
            <>
              {/* Quick Stats Strip */}
              <div className="grid grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div>
                  <p className="text-[11px] text-slate-500">Direct Reports</p>
                  <p className="mt-0.5 font-mono text-base font-extrabold text-slate-900">
                    {detail.subordinates_count}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Active Devices</p>
                  <p className="mt-0.5 font-mono text-base font-extrabold text-[#0077B3]">
                    {detail.active_sessions_count}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">CFT Teams</p>
                  <p className="mt-0.5 font-mono text-base font-extrabold text-slate-900">
                    {detail.teams.length}
                  </p>
                </div>
              </div>

              {/* 1. Issue Temporary Password (Highlighted if reset_requested) */}
              <PermissionGate permission={PERMISSIONS.USERS_MANAGE}>
                <form
                  onSubmit={handlePasswordReset}
                  className={`rounded-xl border p-4 ${
                    detail.reset_requested || initialSection === "reset"
                      ? "border-[#E31E24]/40 bg-[#FDECEC]/40"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-[#2B2A29]">
                    <KeyRound className="h-4 w-4 text-[#E31E24]" />
                    Issue Temporary Password
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Resets the employee&apos;s password and signs out any existing sessions.
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2.5">
                    <input
                      type="text"
                      required
                      minLength={8}
                      value={tempPassword}
                      onChange={(e) => setTempPassword(e.target.value)}
                      className="h-9 flex-1 rounded-lg border border-slate-300 bg-white px-3 font-mono outline-none focus:border-[#0095D9]"
                    />
                    <button
                      type="submit"
                      disabled={busyAction === "password"}
                      className="h-9 rounded-lg bg-[#E31E24] px-4 font-semibold text-white hover:bg-[#B9151A] disabled:opacity-50"
                    >
                      {busyAction === "password" ? "Resetting..." : "Set Temp Password"}
                    </button>
                  </div>

                  <label className="mt-2.5 flex items-center gap-2 text-[11px] text-slate-600">
                    <input
                      type="checkbox"
                      checked={forceChangeOnLogin}
                      onChange={(e) => setForceChangeOnLogin(e.target.checked)}
                      className="rounded border-slate-300 text-[#0095D9]"
                    />
                    Require employee to choose a new password on next sign-in
                  </label>
                </form>
              </PermissionGate>

              {/* 2. Role Assignment */}
              <PermissionGate permission={PERMISSIONS.USERS_MANAGE}>
                <form
                  onSubmit={handleRoleUpdate}
                  className="rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex items-center gap-2 font-bold text-[#2B2A29]">
                    <Shield className="h-4 w-4 text-[#0095D9]" />
                    Role &amp; Access Level
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <select
                      value={selectedRoleId}
                      onChange={(e) => setSelectedRoleId(e.target.value)}
                      className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9]"
                    >
                      {roles
                        .filter(
                          (r) =>
                            r.name !== "SUPER_ADMIN" ||
                            currentUser?.role === "SUPER_ADMIN"
                        )
                        .map((r) => (
                          <option key={r.id} value={r.id}>
                            {ROLE_LABELS[r.name]?.label || r.name}
                          </option>
                        ))}
                    </select>

                    <input
                      type="text"
                      value={roleReason}
                      onChange={(e) => setRoleReason(e.target.value)}
                      placeholder="Optional note (e.g. Gate 2 verifier)"
                      className="h-9 rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={busyAction === "role"}
                    className="mt-3 h-8 rounded-lg bg-[#0095D9] px-3.5 font-semibold text-white hover:bg-[#0077B3] disabled:opacity-50"
                  >
                    {busyAction === "role" ? "Saving..." : "Update Role"}
                  </button>
                </form>
              </PermissionGate>

              {/* 3. Reporting Manager & Plant Hierarchy */}
              <PermissionGate permission={PERMISSIONS.USERS_MANAGE}>
                <form
                  onSubmit={handleHierarchyUpdate}
                  className="rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex items-center gap-2 font-bold text-[#2B2A29]">
                    <GitBranch className="h-4 w-4 text-[#0095D9]" />
                    Reporting Manager &amp; Plant
                  </div>

                  <div className="mt-3 space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600">
                        Reporting Manager (Upline)
                      </label>
                      <select
                        value={uplineId}
                        onChange={(e) => setUplineId(e.target.value)}
                        className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-slate-800 outline-none focus:border-[#0095D9]"
                      >
                        <option value="">None (Top-Level)</option>
                        {allUsers
                          .filter(
                            (u) => u.id !== detail.id && u.is_active && !u.is_deleted
                          )
                          .map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.full_name} ({u.employee_id} • {u.plant_location})
                            </option>
                          ))}
                      </select>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600">
                          Plant
                        </label>
                        <select
                          value={plant}
                          onChange={(e) => setPlant(e.target.value)}
                          className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9]"
                        >
                          <option value="BWL">BWL</option>
                          <option value="GUJ">GUJ</option>
                          <option value="SUK">SUK</option>
                          <option value="MANESAR">MANESAR</option>
                          <option value="ALL">ALL</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600">
                          Department
                        </label>
                        <input
                          type="text"
                          value={department}
                          onChange={(e) => setDepartment(e.target.value)}
                          className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={busyAction === "hierarchy"}
                    className="mt-3 h-8 rounded-lg bg-[#2B2A29] px-3.5 font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {busyAction === "hierarchy" ? "Saving..." : "Save Reporting Line"}
                  </button>
                </form>
              </PermissionGate>

              {/* 4. Suspend / Reactivate Account */}
              {detail.id !== currentUser?.id && (
                <PermissionGate permission={PERMISSIONS.USERS_MANAGE}>
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div>
                      <p className="font-bold text-slate-800">
                        {detail.is_active ? "Suspend Account" : "Reactivate Account"}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {detail.is_active
                          ? "Immediately signs out all active sessions and blocks login."
                          : "Restores sign-in access for this employee."}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={busyAction === "status"}
                      onClick={() => void handleToggleStatus()}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 font-semibold text-white ${
                        detail.is_active
                          ? "bg-[#E31E24] hover:bg-[#B9151A]"
                          : "bg-[#16A34A] hover:bg-[#15803D]"
                      }`}
                    >
                      {detail.is_active ? (
                        <>
                          <Ban className="h-3.5 w-3.5" />
                          Suspend
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Activate
                        </>
                      )}
                    </button>
                  </div>
                </PermissionGate>
              )}

              {/* 5. Immutable Admin Audit Log */}
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center gap-2 font-bold text-[#2B2A29]">
                  <History className="h-4 w-4 text-[#0095D9]" />
                  Security &amp; Change History
                </div>

                {detail.audit_logs.length === 0 ? (
                  <p className="mt-2 text-[11px] text-slate-400">
                    No administrative changes recorded yet.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2.5">
                    {detail.audit_logs.map((log) => (
                      <li
                        key={log.id}
                        className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-[11px]"
                      >
                        <div className="flex items-center justify-between font-semibold text-slate-800">
                          <span>{log.action.replaceAll("_", " ")}</span>
                          <span className="font-mono text-[10px] text-slate-400">
                            {new Date(log.created_at).toLocaleString()}
                          </span>
                        </div>
                        <p className="mt-0.5 text-slate-500">
                          By: {log.actor_name || "System"}{" "}
                          {log.actor_employee_id ? `(${log.actor_employee_id})` : ""}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}