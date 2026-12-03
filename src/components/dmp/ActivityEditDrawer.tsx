"use client";

import React, { useEffect, useState } from "react";
import {
  X,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Ban,
  Clock,
  ShieldAlert,
  Lock,
  Link2,
} from "lucide-react";
import { apiClient, parseApiError } from "@/lib/api-client";
import { useAuthStore } from "@/store/auth-store";
import type {
  DMPActivityOut,
  DMPActivityUpdateRequest,
  DmpPlanStatus,
} from "@/types/apqp";

interface ActivityEditDrawerProps {
  activity: DMPActivityOut | null;
  gateStatus: string;
  dmpPlanStatus: DmpPlanStatus;
  responsibleDsnId: string;
  onClose: () => void;
  onSaved: () => void;
}

export function ActivityEditDrawer({
  activity,
  gateStatus,
  dmpPlanStatus,
  responsibleDsnId,
  onClose,
  onSaved,
}: ActivityEditDrawerProps) {
  const currentUser = useAuthStore((s) => s.user);
  const roleName = currentUser?.role;

  const [isApplicable, setIsApplicable] = useState(true);
  const [department, setDepartment] = useState("DESIGN");
  const [planStart, setPlanStart] = useState("");
  const [planEnd, setPlanEnd] = useState("");
  const [actualStart, setActualStart] = useState("");
  const [actualEnd, setActualEnd] = useState("");
  const [progressPct, setProgressPct] = useState(0);
  const [isBlocker, setIsBlocker] = useState(false);
  const [blockerReason, setBlockerReason] = useState("");
  const [documentUrl, setDocumentUrl] = useState("");
  const [statusOverride, setStatusOverride] = useState<string>("");
  const [remarks, setRemarks] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!activity) return;
    setIsApplicable(activity.is_applicable);
    setDepartment(activity.department || "DESIGN");
    setPlanStart(activity.plan_start_date || "");
    setPlanEnd(activity.plan_end_date || "");
    setActualStart(activity.actual_start_date || "");
    setActualEnd(activity.actual_end_date || "");
    setProgressPct(activity.progress_pct ?? 0);
    setIsBlocker(Boolean(activity.is_blocker));
    setBlockerReason(activity.blocker_reason || "");
    setDocumentUrl(activity.document_url || "");
    setStatusOverride(activity.status === "POSTPONED" ? "POSTPONED" : "");
    setRemarks(activity.remarks || "");
    setErrorMessage(null);
  }, [activity]);

  if (!activity) return null;

  const isGateClosed =
    gateStatus === "COMPLETED" ||
    gateStatus === "CLOSED_WITH_DELAY" ||
    gateStatus === "LOCKED";

  // Req #3 & #6: Only ADMIN_1 (before baseline lock) or SUPER_ADMIN can edit PLAN fields
  const canEditPlan =
    !isGateClosed &&
    (roleName === "SUPER_ADMIN" ||
      (roleName === "ADMIN_1" && dmpPlanStatus !== "APPROVED_BASELINE"));

  // Req #4: Execution allowed only once APPROVED_BASELINE is active & user is assigned engineer / Admin
  const isAssignedOwner =
    currentUser?.id === responsibleDsnId ||
    currentUser?.id === activity.owner?.id;
  const canEditExecution =
    !isGateClosed &&
    dmpPlanStatus === "APPROVED_BASELINE" &&
    (roleName === "SUPER_ADMIN" || roleName === "ADMIN_1" || isAssignedOwner);

  const canSaveAnything = canEditPlan || canEditExecution;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!activity || isSaving || !canSaveAnything) return;

    setIsSaving(true);
    setErrorMessage(null);

    try {
      const payload: DMPActivityUpdateRequest = {};

      if (canEditPlan) {
        payload.is_applicable = isApplicable;
        payload.department = department;
        payload.plan_start_date = isApplicable ? planStart || null : null;
        payload.plan_end_date = isApplicable ? planEnd || null : null;
        if (!isApplicable) {
          payload.status = "NA";
        }
      }

      if (canEditExecution && isApplicable) {
        payload.actual_start_date = actualStart || null;
        payload.actual_end_date = actualEnd || null;
        payload.progress_pct = progressPct;
        payload.is_blocker = isBlocker;
        payload.blocker_reason = isBlocker ? blockerReason.trim() || null : null;
        payload.document_url = documentUrl.trim() || null;
        payload.remarks = remarks.trim() || null;
        if (statusOverride === "POSTPONED") {
          payload.status = "POSTPONED";
        }
      }

      await apiClient.patch(`/dmp/activities/${activity.id}`, payload);
      onSaved();
      onClose();
    } catch (err) {
      setErrorMessage(parseApiError(err).message);
    } finally {
      setIsSaving(false);
    }
  }

  function handleQuickCompleteToday() {
    const todayIso = new Date().toISOString().slice(0, 10);
    setIsApplicable(true);
    setStatusOverride("");
    setProgressPct(100);
    setIsBlocker(false);
    if (!actualStart) {
      setActualStart(planStart || todayIso);
    }
    setActualEnd(todayIso);
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-[#E6F5FC] px-2 py-0.5 font-mono text-[11px] font-bold text-[#0077B3]">
                Gate {activity.gate_number} • #{activity.serial_no}
              </span>
              {activity.apqp_sno && (
                <span className="font-mono text-[11px] text-slate-400">
                  APQP S.No: {activity.apqp_sno}
                </span>
              )}
              {dmpPlanStatus === "APPROVED_BASELINE" && (
                <span className="inline-flex items-center gap-1 rounded bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                  <Lock className="h-2.5 w-2.5" />
                  Baseline Protected
                </span>
              )}
            </div>
            <h2 className="mt-1.5 text-sm font-extrabold text-[#2B2A29]">
              {activity.activity_name}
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

        {/* Form Body */}
        <form
          onSubmit={handleSave}
          className="flex-1 space-y-4 overflow-y-auto p-6 text-xs"
        >
          {gateStatus === "LOCKED" && (
            <div className="rounded-lg border border-slate-300 bg-slate-100 px-3.5 py-2.5 font-semibold text-slate-700">
              Gate {activity.gate_number} is LOCKED until Gate {activity.gate_number - 1} is approved by upline.
            </div>
          )}

          {(gateStatus === "COMPLETED" || gateStatus === "CLOSED_WITH_DELAY") && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 font-semibold text-amber-900">
              Gate {activity.gate_number} is already approved and locked.
            </div>
          )}

          {dmpPlanStatus !== "APPROVED_BASELINE" && !isGateClosed && (
            <div className="rounded-lg border border-[#0095D9]/30 bg-[#E6F5FC]/60 px-3.5 py-2.5 font-medium text-[#0077B3]">
              <strong>Planning Phase ({dmpPlanStatus.replaceAll("_", " ")}):</strong>{" "}
              Admin fills planned dates and submits to Super Admin. Execution actuals unlock after baseline approval.
            </div>
          )}

          {errorMessage && (
            <div className="flex items-center gap-2 rounded-lg border border-[#E31E24]/30 bg-[#FDECEC] px-3.5 py-2.5 font-medium text-[#B9151A]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Applicability & Department */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div>
              <p className="font-bold text-slate-800">Scope &amp; Department</p>
              <p className="text-[11px] text-slate-500">
                {canEditPlan
                  ? "Configure department & N/A applicability."
                  : "Locked by approved DMP baseline."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                disabled={!canEditPlan}
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="h-8 rounded-lg border border-slate-300 bg-white px-2 text-[11px] font-bold text-slate-700 disabled:opacity-60"
              >
                <option value="DESIGN">Design</option>
                <option value="QUALITY">Quality</option>
                <option value="ENGINEERING">Engineering</option>
                <option value="TOOLING">Tooling</option>
                <option value="PURCHASE">Purchase</option>
                <option value="MANUFACTURING">Manufacturing</option>
              </select>

              <button
                type="button"
                disabled={!canEditPlan}
                onClick={() => setIsApplicable((v) => !v)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 font-semibold transition disabled:opacity-60 ${
                  isApplicable
                    ? "bg-[#16A34A] text-white"
                    : "bg-slate-300 text-slate-800"
                }`}
              >
                {isApplicable ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Applicable
                  </>
                ) : (
                  <>
                    <Ban className="h-3.5 w-3.5" />
                    N/A
                  </>
                )}
              </button>
            </div>
          </div>

          {isApplicable && (
            <>
              {/* PLAN Track (Protected once APPROVED_BASELINE) */}
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-bold text-[#0077B3]">
                    <Calendar className="h-4 w-4" />
                    Baseline PLAN Dates
                  </span>
                  {!canEditPlan && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-400">
                      <Lock className="h-3 w-3" />
                      Protected
                    </span>
                  )}
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block font-semibold text-slate-700">
                      Plan Start Date
                    </label>
                    <input
                      type="date"
                      disabled={!canEditPlan}
                      value={planStart}
                      onChange={(e) => setPlanStart(e.target.value)}
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9] disabled:bg-slate-100 disabled:text-slate-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700">
                      Plan End Date
                    </label>
                    <input
                      type="date"
                      disabled={!canEditPlan}
                      value={planEnd}
                      onChange={(e) => setPlanEnd(e.target.value)}
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9] disabled:bg-slate-100 disabled:text-slate-500"
                    />
                  </div>
                </div>
              </div>

              {/* ACTUAL Execution Track (Assigned Project Engineer Only) */}
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-bold text-[#15803D]">
                    <Clock className="h-4 w-4" />
                    Execution ACTUAL &amp; Progress
                  </span>

                  {canEditExecution && (
                    <button
                      type="button"
                      onClick={handleQuickCompleteToday}
                      className="rounded-md bg-[#DCFCE7] px-2.5 py-1 text-[11px] font-bold text-[#15803D] hover:bg-[#BBF7D0]"
                    >
                      Mark Completed Today
                    </button>
                  )}
                </div>

                {!canEditExecution && dmpPlanStatus === "APPROVED_BASELINE" && !isGateClosed && (
                  <p className="mt-1.5 text-[11px] text-amber-700">
                    Read-only: Only the engineer assigned to this project can update execution actuals.
                  </p>
                )}

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block font-semibold text-slate-700">
                      Actual Start Date
                    </label>
                    <input
                      type="date"
                      disabled={!canEditExecution}
                      value={actualStart}
                      onChange={(e) => setActualStart(e.target.value)}
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9] disabled:bg-slate-100 disabled:text-slate-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700">
                      Actual End Date
                    </label>
                    <input
                      type="date"
                      disabled={!canEditExecution}
                      value={actualEnd}
                      onChange={(e) => {
                        setActualEnd(e.target.value);
                        if (e.target.value) setProgressPct(100);
                      }}
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9] disabled:bg-slate-100 disabled:text-slate-500"
                    />
                  </div>
                </div>

                {/* Progress % Slider (Concept 2) */}
                <div className="mt-3">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700">
                    <span>Completion Progress</span>
                    <span className="font-mono font-extrabold text-[#0077B3]">
                      {progressPct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    disabled={!canEditExecution}
                    value={progressPct}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setProgressPct(val);
                      if (val === 100 && !actualEnd) {
                        setActualEnd(new Date().toISOString().slice(0, 10));
                      }
                    }}
                    className="mt-1.5 w-full accent-[#0095D9]"
                  />
                </div>

                {/* Blocker Flag (Concept 2) */}
                <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                  <label className="flex items-center gap-2 font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      disabled={!canEditExecution}
                      checked={isBlocker}
                      onChange={(e) => setIsBlocker(e.target.checked)}
                      className="rounded border-slate-300 text-[#E31E24]"
                    />
                    <ShieldAlert className="h-3.5 w-3.5 text-[#E31E24]" />
                    Flag as Active Blocker
                  </label>

                  {isBlocker && (
                    <input
                      type="text"
                      disabled={!canEditExecution}
                      value={blockerReason}
                      onChange={(e) => setBlockerReason(e.target.value)}
                      placeholder="Specify blocker (e.g. Customer SOR math data pending)..."
                      className="mt-2 h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-[11px] outline-none focus:border-[#E31E24]"
                    />
                  )}
                </div>

                {/* Deliverable Document Link (Concept 1 Documents tab) */}
                <div className="mt-3">
                  <label className="flex items-center gap-1 font-semibold text-slate-700">
                    <Link2 className="h-3.5 w-3.5 text-[#0095D9]" />
                    Deliverable / Evidence URL
                  </label>
                  <input
                    type="text"
                    disabled={!canEditExecution}
                    value={documentUrl}
                    onChange={(e) => setDocumentUrl(e.target.value)}
                    placeholder="https://dms.unominda.local/..."
                    className="mt-1 h-8 w-full rounded-lg border border-slate-300 bg-white px-3 text-[11px] outline-none focus:border-[#0095D9] disabled:bg-slate-100"
                  />
                </div>

                <label className="mt-3 flex items-center gap-2 text-[11px] text-slate-600">
                  <input
                    type="checkbox"
                    disabled={!canEditExecution}
                    checked={statusOverride === "POSTPONED"}
                    onChange={(e) =>
                      setStatusOverride(e.target.checked ? "POSTPONED" : "")
                    }
                    className="rounded border-slate-300 text-[#0095D9]"
                  />
                  Hold / Postpone this activity temporarily
                </label>
              </div>
            </>
          )}

          {/* Remarks */}
          <div>
            <label className="block font-semibold text-slate-700">
              Engineering Remarks
            </label>
            <textarea
              rows={2}
              disabled={!canEditExecution}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder={
                canEditExecution
                  ? "e.g. Completed per MSIL SOR Rev B..."
                  : "Unlocks after DMP baseline approval..."
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 outline-none focus:border-[#0095D9] disabled:bg-slate-100 disabled:text-slate-400"
            />
          </div>

          {/* Save Footer */}
          {canSaveAnything && (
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
                disabled={isSaving}
                className="h-9 rounded-lg bg-[#0095D9] px-5 font-semibold text-white hover:bg-[#0077B3] disabled:opacity-50"
              >
                {isSaving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}