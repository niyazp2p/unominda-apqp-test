"use client";

import React, { useState } from "react";
import { ShieldCheck, Plus, Check, AlertCircle, CheckCircle2 } from "lucide-react";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { apiClient, parseApiError } from "@/lib/api-client";
import { PERMISSIONS, ROLE_LABELS } from "@/lib/rbac";
import type { CreateRoleRequest, PermissionOut, RoleOut } from "@/types/admin";

interface RolesPermissionsTabProps {
  roles: RoleOut[];
  permissions: PermissionOut[];
  onRefreshRoles: () => void;
}

export function RolesPermissionsTab({
  roles,
  permissions,
  onRefreshRoles,
}: RolesPermissionsTabProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [roleName, setRoleName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedCodes, setSelectedCodes] = useState<string[]>([
    "project:read",
    "dashboard:view",
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function togglePermissionCode(code: string) {
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  }

  async function handleCreateRole(e: React.FormEvent) {
    e.preventDefault();
    if (!roleName.trim() || selectedCodes.length === 0 || submitting) return;

    setSubmitting(true);
    setFeedback(null);

    try {
      const payload: CreateRoleRequest = {
        name: roleName.trim(),
        description: description.trim() || null,
        permission_codes: selectedCodes,
      };
      await apiClient.post("/admin/roles", payload);
      setRoleName("");
      setDescription("");
      setShowCreateForm(false);
      setFeedback({ type: "success", text: "Custom role created." });
      onRefreshRoles();
    } catch (err) {
      setFeedback({ type: "error", text: parseApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div>
          <h2 className="text-sm font-extrabold text-[#2B2A29]">
            RBAC Roles &amp; Capability Matrix
          </h2>
          <p className="text-xs text-slate-500">
            Inspect system roles and create custom plant roles with granular permissions.
          </p>
        </div>

        <PermissionGate permission={PERMISSIONS.ROLES_MANAGE}>
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0095D9] px-4 text-xs font-semibold text-white hover:bg-[#0077B3]"
          >
            <Plus className="h-4 w-4" />
            {showCreateForm ? "Close Form" : "Create Custom Role"}
          </button>
        </PermissionGate>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium ${
            feedback.type === "success"
              ? "border-[#86EFAC] bg-[#DCFCE7] text-[#15803D]"
              : "border-[#E31E24]/30 bg-[#FDECEC] text-[#B9151A]"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Create Custom Role Panel */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateRole}
          className="rounded-xl border border-[#0095D9]/30 bg-[#E6F5FC]/30 p-5 text-xs"
        >
          <h3 className="font-bold text-[#2B2A29]">Define Custom Role</h3>
          <div className="mt-3 grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block font-semibold text-slate-700">Role Name *</label>
              <input
                type="text"
                required
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
                placeholder="e.g. TOOLING_AUDITOR"
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono uppercase outline-none focus:border-[#0095D9]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief summary of responsibilities"
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
              />
            </div>
          </div>

          <div className="mt-4">
            <p className="font-semibold text-slate-700">Select Permissions *</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {permissions.map((perm) => {
                const checked = selectedCodes.includes(perm.code);
                return (
                  <label
                    key={perm.id}
                    className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2.5 transition ${
                      checked
                        ? "border-[#0095D9] bg-white"
                        : "border-slate-200 bg-white/70 hover:bg-white"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePermissionCode(perm.code)}
                      className="mt-0.5 rounded border-slate-300 text-[#0095D9]"
                    />
                    <div>
                      <p className="font-mono text-[11px] font-bold text-slate-800">
                        {perm.code}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {perm.description || perm.module}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-4 font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || selectedCodes.length === 0}
              className="h-9 rounded-lg bg-[#0095D9] px-5 font-semibold text-white hover:bg-[#0077B3] disabled:opacity-50"
            >
              {submitting ? "Creating..." : "Save Custom Role"}
            </button>
          </div>
        </form>
      )}

      {/* Roles Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {roles.map((role) => {
          const badgeMeta = ROLE_LABELS[role.name];
          return (
            <div
              key={role.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#0095D9]" />
                  <h3 className="text-sm font-extrabold text-[#2B2A29]">
                    {badgeMeta?.label || role.name}
                  </h3>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    role.is_system_role
                      ? "bg-slate-100 text-slate-600"
                      : "bg-[#E6F5FC] text-[#0077B3]"
                  }`}
                >
                  {role.is_system_role ? "System Role" : "Custom Role"}
                </span>
              </div>

              <p className="mt-1 text-xs text-slate-500">
                {role.description || "Standard Uno Minda RBAC role."}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
                {role.permissions.map((p) => (
                  <span
                    key={p.id}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700"
                  >
                    <Check className="h-2.5 w-2.5 text-[#16A34A]" />
                    {p.code}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}