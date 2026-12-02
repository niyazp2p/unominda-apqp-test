"use client";

import React, { useEffect, useState } from "react";
import { X, Plus, Flag, GitCommit, AlertCircle } from "lucide-react";
import { apiClient, parseApiError } from "@/lib/api-client";
import type { AdminUserSummaryOut, PaginatedUsersResponse } from "@/types/admin";
import type { MilestoneOut } from "@/types/apqp";

/* -------------------------------------------------------------------------- */
/* 1. Add Custom Activity Modal                                               */
/* -------------------------------------------------------------------------- */

export function AddCustomActivityModal({
  isOpen,
  projectId,
  onClose,
  onCreated,
}: {
  isOpen: boolean;
  projectId: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [gateNumber, setGateNumber] = useState(1);
  const [apqpSno, setApqpSno] = useState("");
  const [activityName, setActivityName] = useState("");
  const [planStart, setPlanStart] = useState("");
  const [planEnd, setPlanEnd] = useState("");
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activityName.trim() || saving) return;
    setSaving(true);
    setError(null);
    try {
      await apiClient.post(`/projects/${projectId}/dmp/activities`, {
        gate_number: gateNumber,
        apqp_sno: apqpSno.trim() || null,
        activity_name: activityName.trim(),
        is_applicable: true,
        is_mandatory: true,
        plan_start_date: planStart || null,
        plan_end_date: planEnd || null,
        remarks: remarks.trim() || null,
      });
      setActivityName("");
      setApqpSno("");
      setPlanStart("");
      setPlanEnd("");
      setRemarks("");
      onCreated();
      onClose();
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-[#0095D9]" />
            <h3 className="text-sm font-extrabold text-[#2B2A29]">
              Add Custom DMP Activity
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

        {error && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#E31E24]/30 bg-[#FDECEC] px-3 py-2 text-xs text-[#B9151A]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-semibold text-slate-700">Stage-Gate *</label>
              <select
                value={gateNumber}
                onChange={(e) => setGateNumber(Number(e.target.value))}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9]"
              >
                <option value={1}>Gate 1: Requirement Review</option>
                <option value={2}>Gate 2: Design Review</option>
                <option value={3}>Gate 3: Validation Review</option>
                <option value={4}>Gate 4: Release Approval</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700">
                APQP S.No (Optional)
              </label>
              <input
                type="text"
                value={apqpSno}
                onChange={(e) => setApqpSno(e.target.value)}
                placeholder="e.g. 22"
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono outline-none focus:border-[#0095D9]"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700">
              Activity Name *
            </label>
            <input
              type="text"
              required
              value={activityName}
              onChange={(e) => setActivityName(e.target.value)}
              placeholder="e.g. Moldflow Warpage Simulation Review"
              className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-semibold text-slate-700">Plan Start</label>
              <input
                type="date"
                value={planStart}
                onChange={(e) => setPlanStart(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Plan End</label>
              <input
                type="date"
                value={planEnd}
                onChange={(e) => setPlanEnd(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700">Remarks</label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
            />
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
              className="h-9 rounded-lg bg-[#0095D9] px-4 font-semibold text-white hover:bg-[#0077B3] disabled:opacity-50"
            >
              {saving ? "Adding..." : "Add Activity"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Milestone Pinning Modal (Customer OTS & Minda UPPT/HVPT)                */
/* -------------------------------------------------------------------------- */

const STANDARD_MILESTONES = [
  { track: "CUSTOMER_OTS" as const, code: "PO_LOI", label: "PO / LOI Go Ahead" },
  { track: "CUSTOMER_OTS" as const, code: "TOOL_CUTTING", label: "Tool Cutting Go Ahead" },
  { track: "CUSTOMER_OTS" as const, code: "T0_T1", label: "T0 & T1" },
  { track: "CUSTOMER_OTS" as const, code: "ES2", label: "ES2" },
  { track: "CUSTOMER_OTS" as const, code: "PAV", label: "PAV" },
  { track: "CUSTOMER_OTS" as const, code: "PPAP", label: "PPAP" },
  { track: "CUSTOMER_OTS" as const, code: "SOP", label: "SOP" },
  { track: "MINDA_INTERNAL" as const, code: "UPPT", label: "UPPT" },
  { track: "MINDA_INTERNAL" as const, code: "HVPT", label: "HVPT" },
];

export function MilestonePinModal({
  isOpen,
  projectId,
  existingMilestones,
  onClose,
  onSaved,
}: {
  isOpen: boolean;
  projectId: string;
  existingMilestones: MilestoneOut[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [selectedCode, setSelectedCode] = useState("T0_T1");
  const [planDate, setPlanDate] = useState("");
  const [actualDate, setActualDate] = useState("");
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const found = existingMilestones.find((m) => m.milestone_code === selectedCode);
    setPlanDate(found?.plan_date || "");
    setActualDate(found?.actual_date || "");
    setRemarks(found?.remarks || "");
    setError(null);
  }, [isOpen, selectedCode, existingMilestones]);

  if (!isOpen) return null;

  const chosenPreset =
    STANDARD_MILESTONES.find((m) => m.code === selectedCode) ||
    STANDARD_MILESTONES[0];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);

    try {
      await apiClient.post(`/projects/${projectId}/milestones`, {
        track: chosenPreset.track,
        milestone_code: chosenPreset.code,
        milestone_label: chosenPreset.label,
        plan_date: planDate || null,
        actual_date: actualDate || null,
        status: actualDate ? "COMPLETED" : "PENDING",
        remarks: remarks.trim() || null,
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Flag className="h-4 w-4 text-amber-500" />
            <h3 className="text-sm font-extrabold text-[#2B2A29]">
              Pin Customer OTS / Minda Milestone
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

        {error && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#E31E24]/30 bg-[#FDECEC] px-3 py-2 text-xs text-[#B9151A]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700">Milestone *</label>
            <select
              value={selectedCode}
              onChange={(e) => setSelectedCode(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9]"
            >
              {STANDARD_MILESTONES.map((m) => (
                <option key={m.code} value={m.code}>
                  [{m.track === "CUSTOMER_OTS" ? "Customer OTS" : "Minda"}]{" "}
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-semibold text-slate-700">Plan Date</label>
              <input
                type="date"
                value={planDate}
                onChange={(e) => setPlanDate(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Actual Date</label>
              <input
                type="date"
                value={actualDate}
                onChange={(e) => setActualDate(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700">Remarks</label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Aligned with customer SOR master schedule"
              className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
            />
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
              className="h-9 rounded-lg bg-[#0095D9] px-4 font-semibold text-white hover:bg-[#0077B3] disabled:opacity-50"
            >
              {saving ? "Saving..." : "Pin Milestone"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. DMP Revision Snapshot Modal (Rev 02, 03...)                             */
/* -------------------------------------------------------------------------- */

export function RevisionSnapshotModal({
  isOpen,
  projectId,
  onClose,
  onCreated,
}: {
  isOpen: boolean;
  projectId: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [users, setUsers] = useState<AdminUserSummaryOut[]>([]);
  const [revisionNote, setRevisionNote] = useState("");
  const [verifiedById, setVerifiedById] = useState("");
  const [approvedById, setApprovedById] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    apiClient
      .get<PaginatedUsersResponse>("/admin/users", {
        params: { page: 1, page_size: 100, is_active: true },
      })
      .then((res) => setUsers(res.data.items))
      .catch(() => setUsers([]));
  }, [isOpen]);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!revisionNote.trim() || saving) return;
    setSaving(true);
    setError(null);
    try {
      await apiClient.post(`/projects/${projectId}/dmp/revisions`, {
        revision_note: revisionNote.trim(),
        verified_by_id: verifiedById || null,
        approved_by_id: approvedById || null,
      });
      setRevisionNote("");
      onCreated();
      onClose();
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <GitCommit className="h-4 w-4 text-[#0095D9]" />
            <h3 className="text-sm font-extrabold text-[#2B2A29]">
              Freeze DMP Revision Snapshot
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

        <p className="mt-2 text-xs text-slate-500">
          Creates the next formal DMP revision baseline (e.g., Rev 02) with Prepared / Verified / Approved block.
        </p>

        {error && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#E31E24]/30 bg-[#FDECEC] px-3 py-2 text-xs text-[#B9151A]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700">
              Revision Summary *
            </label>
            <input
              type="text"
              required
              value={revisionNote}
              onChange={(e) => setRevisionNote(e.target.value)}
              placeholder="e.g. Updated T0/T1 baseline per MSIL SOR Rev B"
              className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-semibold text-slate-700">Verified By</label>
              <select
                value={verifiedById}
                onChange={(e) => setVerifiedById(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-slate-800 outline-none focus:border-[#0095D9]"
              >
                <option value="">Pending</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} ({u.employee_id})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Approved By</label>
              <select
                value={approvedById}
                onChange={(e) => setApprovedById(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-slate-800 outline-none focus:border-[#0095D9]"
              >
                <option value="">Pending</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} ({u.employee_id})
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
              className="h-9 rounded-lg bg-[#0095D9] px-4 font-semibold text-white hover:bg-[#0077B3] disabled:opacity-50"
            >
              {saving ? "Saving..." : "Create Revision"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}