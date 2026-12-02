"use client";

import React, { useEffect, useState } from "react";
import { X, Edit3, AlertCircle } from "lucide-react";
import { apiClient, parseApiError } from "@/lib/api-client";
import type {
  EmployeeListItemOut,
  EmployeeWorkspaceResponse,
  EmploymentType,
  WorkShiftOut,
} from "@/types/employee";

interface EditEmployeeProfileModalProps {
  isOpen: boolean;
  workspace: EmployeeWorkspaceResponse | null;
  shifts: WorkShiftOut[];
  managers: EmployeeListItemOut[];
  onClose: () => void;
  onSaved: () => void;
}

export function EditEmployeeProfileModal({
  isOpen,
  workspace,
  shifts,
  managers,
  onClose,
  onSaved,
}: EditEmployeeProfileModalProps) {
  const [fullName, setFullName] = useState("");
  const [designation, setDesignation] = useState("");
  const [department, setDepartment] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [joiningDate, setJoiningDate] = useState("");
  const [employmentType, setEmploymentType] =
    useState<EmploymentType>("PERMANENT");
  const [workLocation, setWorkLocation] = useState("");
  const [plantLocation, setPlantLocation] = useState("BWL");
  const [shiftId, setShiftId] = useState("");
  const [uplineManagerId, setUplineManagerId] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !workspace) return;
    setFullName(workspace.full_name);
    setDesignation(workspace.designation || "");
    setDepartment(workspace.department || "");
    setPhoneNumber(workspace.phone_number || "");
    setJoiningDate(workspace.joining_date || "");
    setEmploymentType(
      (workspace.employment_type as EmploymentType) || "PERMANENT"
    );
    setWorkLocation(workspace.work_location || "");
    setPlantLocation(workspace.plant_location);
    setShiftId(workspace.shift?.id || "");
    setUplineManagerId(workspace.upline_manager_id || "");
    setErrorMessage(null);
  }, [isOpen, workspace]);

  if (!isOpen || !workspace) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!workspace || saving) return;
    setSaving(true);
    setErrorMessage(null);
    try {
      await apiClient.patch(`/employees/${workspace.id}/profile`, {
        full_name: fullName.trim(),
        designation: designation.trim() || null,
        department: department.trim() || null,
        phone_number: phoneNumber.trim() || null,
        joining_date: joiningDate || null,
        employment_type: employmentType,
        work_location: workLocation.trim() || null,
        plant_location: plantLocation,
        shift_id: shiftId || null,
        upline_manager_id: uplineManagerId || null,
      });
      onSaved();
      onClose();
    } catch (err) {
      setErrorMessage(parseApiError(err).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Edit3 className="h-4 w-4 text-[#0095D9]" />
            <h3 className="text-sm font-extrabold text-[#2B2A29]">
              Edit Employee Profile — {workspace.employee_id}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
          {errorMessage && (
            <div className="flex items-center gap-2 rounded-lg border border-[#E31E24]/30 bg-[#FDECEC] px-3 py-2 text-[#B9151A]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-semibold text-slate-700">Full Name *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Designation</label>
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="e.g. Senior Design Engineer"
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-semibold text-slate-700">Department</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. Design Department"
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Phone Number</label>
              <input
                type="text"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+91 98765 43210"
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block font-semibold text-slate-700">Joining Date</label>
              <input
                type="date"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700">
                Employment Type
              </label>
              <select
                value={employmentType}
                onChange={(e) =>
                  setEmploymentType(e.target.value as EmploymentType)
                }
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 outline-none focus:border-[#0095D9]"
              >
                <option value="PERMANENT">Permanent</option>
                <option value="CONTRACT">Contract</option>
                <option value="PROBATION">Probation</option>
                <option value="INTERN">Intern</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Plant</label>
              <select
                value={plantLocation}
                onChange={(e) => setPlantLocation(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-semibold outline-none focus:border-[#0095D9]"
              >
                <option value="BWL">BWL</option>
                <option value="GUJ">GUJ</option>
                <option value="SUK">SUK</option>
                <option value="ALL">ALL</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block font-semibold text-slate-700">
                Work Location
              </label>
              <input
                type="text"
                value={workLocation}
                onChange={(e) => setWorkLocation(e.target.value)}
                placeholder="Plant 1 - Greater Noida"
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Work Shift</label>
              <select
                value={shiftId}
                onChange={(e) => setShiftId(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 outline-none focus:border-[#0095D9]"
              >
                <option value="">Default Shift</option>
                {shifts.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.start_time}–{s.end_time})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700">
                Reporting To
              </label>
              <select
                value={uplineManagerId}
                onChange={(e) => setUplineManagerId(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 outline-none focus:border-[#0095D9]"
              >
                <option value="">None (Top-Level)</option>
                {managers
                  .filter((m) => m.id !== workspace.id)
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.full_name} ({m.employee_id})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-slate-200 px-4 font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-9 rounded-lg bg-[#0095D9] px-5 font-semibold text-white hover:bg-[#0077B3] disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}