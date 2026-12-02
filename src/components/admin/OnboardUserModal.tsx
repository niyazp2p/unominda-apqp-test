"use client";

import React, { useState } from "react";
import { X, UserPlus, AlertCircle } from "lucide-react";
import { apiClient, parseApiError } from "@/lib/api-client";
import { ROLE_LABELS } from "@/lib/rbac";
import { useAuthStore } from "@/store/auth-store";
import type {
  AdminUserCreateRequest,
  AdminUserSummaryOut,
  RoleOut,
} from "@/types/admin";

interface OnboardUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  roles: RoleOut[];
  existingUsers: AdminUserSummaryOut[];
  onCreated: () => void;
}

export function OnboardUserModal({
  isOpen,
  onClose,
  roles,
  existingUsers,
  onCreated,
}: OnboardUserModalProps) {
  const currentUser = useAuthStore((s) => s.user);
  const canPickAnyPlant =
    currentUser?.role === "SUPER_ADMIN" || currentUser?.plant_location === "ALL";

  const [employeeId, setEmployeeId] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [temporaryPassword, setTemporaryPassword] = useState("Minda@1234");
  const [plantLocation, setPlantLocation] = useState(
    canPickAnyPlant ? "BWL" : currentUser?.plant_location || "BWL"
  );
  const [department, setDepartment] = useState("");
  const [roleId, setRoleId] = useState("");
  const [uplineManagerId, setUplineManagerId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const availableRoles = roles.filter(
    (r) => r.name !== "SUPER_ADMIN" || currentUser?.role === "SUPER_ADMIN"
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isSubmitting) return;

    const chosenRoleId = roleId || availableRoles[0]?.id;
    if (!chosenRoleId) {
      setErrorMessage("Please select a role.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const payload: AdminUserCreateRequest = {
        employee_id: employeeId.trim().toUpperCase(),
        email: email.trim().toLowerCase(),
        full_name: fullName.trim(),
        temporary_password: temporaryPassword,
        plant_location: plantLocation,
        department: department.trim() || null,
        role_id: chosenRoleId,
        upline_manager_id: uplineManagerId || null,
      };
      await apiClient.post("/admin/users", payload);
      setEmployeeId("");
      setFullName("");
      setEmail("");
      setDepartment("");
      setUplineManagerId("");
      onCreated();
      onClose();
    } catch (err) {
      setErrorMessage(parseApiError(err).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-[#0095D9]" />
            <h2 className="text-base font-extrabold text-[#2B2A29]">
              Add New Uno Minda Employee
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 text-xs text-slate-500">
          The employee will be required to change this temporary password on their first login.
        </p>

        {errorMessage && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#E31E24]/30 bg-[#FDECEC] px-3 py-2 text-xs font-medium text-[#B9151A]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block font-semibold text-slate-700">Employee ID *</label>
              <input
                type="text"
                required
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                placeholder="e.g. UM1012"
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono uppercase outline-none focus:border-[#0095D9]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Full Name *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Rohit Verma"
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
              />
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block font-semibold text-slate-700">Work Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rohit.verma@unominda.com"
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700">
                Temporary Password *
              </label>
              <input
                type="text"
                required
                minLength={8}
                value={temporaryPassword}
                onChange={(e) => setTemporaryPassword(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono outline-none focus:border-[#0095D9]"
              />
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block font-semibold text-slate-700">Assigned Role *</label>
              <select
                value={roleId || availableRoles[0]?.id || ""}
                onChange={(e) => setRoleId(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9]"
              >
                {availableRoles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {ROLE_LABELS[r.name]?.label || r.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Plant Location *</label>
              <select
                disabled={!canPickAnyPlant}
                value={plantLocation}
                onChange={(e) => setPlantLocation(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9] disabled:bg-slate-100"
              >
                <option value="BWL">BWL (Bawal)</option>
                <option value="GUJ">GUJ (Gujarat)</option>
                <option value="SUK">SUK (Sukhrali)</option>
                <option value="MANESAR">MANESAR (Corporate)</option>
                <option value="ALL">ALL (Global / Multi-Plant)</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block font-semibold text-slate-700">Department</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. Polymer Design"
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700">
                Reporting Manager (Upline)
              </label>
              <select
                value={uplineManagerId}
                onChange={(e) => setUplineManagerId(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-slate-800 outline-none focus:border-[#0095D9]"
              >
                <option value="">None (Top-Level)</option>
                {existingUsers
                  .filter((u) => u.is_active && !u.is_deleted)
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.full_name} ({u.employee_id} • {u.plant_location})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-slate-200 px-4 font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-9 rounded-lg bg-[#0095D9] px-5 font-semibold text-white hover:bg-[#0077B3] disabled:opacity-50"
            >
              {isSubmitting ? "Creating Account..." : "Create Employee Account"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}