"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Lock,
  Unlock,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  FileText,
  History,
  RotateCcw,
  XCircle,
  Send,
} from "lucide-react";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { apiClient, parseApiError } from "@/lib/api-client";
import { downloadAuthenticatedReport } from "@/lib/download";
import { PERMISSIONS } from "@/lib/rbac";
import type {
  GateApprovalActionResponse,
  GateReadinessResponse,
  GateTransitionLogOut,
  ProjectGateSummaryOut,
} from "@/types/apqp";

interface GateControlTabProps {
  projectId: string;
  projectCode: string;
  gates: ProjectGateSummaryOut[];
  currentGateNumber: number;
  onProjectMutated?: () => void;
}

export function GateControlTab({
  projectId,
  projectCode,
  gates,
  currentGateNumber,
  onProjectMutated,
}: GateControlTabProps) {
  const [selectedGateNum, setSelectedGateNum] =
    useState<number>(currentGateNumber);
  const [readiness, setReadiness] = useState<GateReadinessResponse | null>(
    null
  );
  const [logs, setLogs] = useState<GateTransitionLogOut[]>([]);
  const [loadingGate, setLoadingGate] = useState(true);

  const [submitRemarks, setSubmitRemarks] = useState("");
  const [admin1Remarks, setAdmin1Remarks] = useState("");
  const [admin2Remarks, setAdmin2Remarks] = useState("");
  const [revokeReason, setRevokeReason] = useState("");
  const [showRevokeBox, setShowRevokeBox] = useState(false);

  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    setSelectedGateNum(currentGateNumber);
  }, [currentGateNumber]);

  const loadGateState = useCallback(
    async (gateNum: number) => {
      setLoadingGate(true);
      try {
        const [readinessRes, logsRes] = await Promise.all([
          apiClient.get<GateReadinessResponse>(
            `/projects/${projectId}/gates/${gateNum}/readiness`
          ),
          apiClient.get<GateTransitionLogOut[]>(
            `/projects/${projectId}/gates/${gateNum}/logs`
          ),
        ]);
        setReadiness(readinessRes.data);
        setLogs(logsRes.data);
      } catch (err) {
        setBanner({ type: "error", text: parseApiError(err).message });
      } finally {
        setLoadingGate(false);
      }
    },
    [projectId]
  );

  useEffect(() => {
    void loadGateState(selectedGateNum);
  }, [selectedGateNum, loadGateState]);

  async function handleSubmitGateToUpline() {
    if (busyAction) return;
    setBusyAction("submit_upline");
    setBanner(null);

    try {
      await apiClient.post(
        `/projects/${projectId}/gates/${selectedGateNum}/submit-for-approval`,
        { remarks: submitRemarks.trim() || null }
      );
      setSubmitRemarks("");
      setBanner({
        type: "success",
        text: `Gate ${selectedGateNum} submitted to your upline manager & gate approvers for sign-off.`,
      });
      await loadGateState(selectedGateNum);
      onProjectMutated?.();
    } catch (err) {
      setBanner({ type: "error", text: parseApiError(err).message });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSignOff(slot: "admin1" | "admin2") {
    if (busyAction) return;
    setBusyAction(slot);
    setBanner(null);

    const endpoint =
      slot === "admin1"
        ? `/projects/${projectId}/gates/${selectedGateNum}/approve-admin1`
        : `/projects/${projectId}/gates/${selectedGateNum}/approve-admin2`;

    const remarksText = slot === "admin1" ? admin1Remarks : admin2Remarks;

    try {
      const { data } = await apiClient.post<GateApprovalActionResponse>(
        endpoint,
        {
          remarks: remarksText.trim() || null,
        }
      );
      setBanner({
        type: "success",
        text: data.next_gate_unlocked
          ? `${data.message} Gate ${data.next_gate_unlocked} is now unlocked!`
          : data.message,
      });
      setAdmin1Remarks("");
      setAdmin2Remarks("");
      await loadGateState(selectedGateNum);
      onProjectMutated?.();
    } catch (err) {
      setBanner({ type: "error", text: parseApiError(err).message });
      await loadGateState(selectedGateNum);
    } finally {
      setBusyAction(null);
    }
  }

  async function handleRevokePending(e: React.FormEvent) {
    e.preventDefault();
    if (!revokeReason.trim() || busyAction) return;
    setBusyAction("revoke");
    setBanner(null);

    try {
      await apiClient.post(
        `/projects/${projectId}/gates/${selectedGateNum}/revoke-approval`,
        {
          target_role: "ALL",
          reason: revokeReason.trim(),
        }
      );
      setRevokeReason("");
      setShowRevokeBox(false);
      setBanner({
        type: "success",
        text: "Pending gate signatures revoked.",
      });
      await loadGateState(selectedGateNum);
      onProjectMutated?.();
    } catch (err) {
      setBanner({ type: "error", text: parseApiError(err).message });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDownloadCertificate() {
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    try {
      await downloadAuthenticatedReport(
        `/reports/projects/${projectId}/gates/${selectedGateNum}/certificate.pdf`,
        `Gate${selectedGateNum}_Certificate_${projectCode}.pdf`
      );
    } finally {
      setDownloadingPdf(false);
    }
  }

  const activeGateSummary = gates.find((g) => g.gate_number === selectedGateNum);

  return (
    <div className="space-y-5">
      {/* 4-Stage Gate Stepper */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {gates.map((g) => {
          const isSelected = g.gate_number === selectedGateNum;
          const isDone =
            g.status === "COMPLETED" || g.status === "CLOSED_WITH_DELAY";
          const isLocked = g.status === "LOCKED";

          return (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                setBanner(null);
                setSelectedGateNum(g.gate_number);
              }}
              className={`rounded-xl border p-4 text-left transition ${
                isSelected
                  ? "border-[#0095D9] bg-[#E6F5FC]/40 ring-2 ring-[#0095D9]/15"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-extrabold text-[#0077B3]">
                  GATE {g.gate_number}
                </span>
                {isDone ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                    <CheckCircle2 className="h-3 w-3" />
                    Approved
                  </span>
                ) : isLocked ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">
                    <Lock className="h-3 w-3" />
                    Locked
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                    <Unlock className="h-3 w-3" />
                    {g.status.replaceAll("_", " ")}
                  </span>
                )}
              </div>

              <p className="mt-2 text-sm font-extrabold text-[#2B2A29]">
                {g.gate_name}
              </p>

              <p className="mt-1.5 text-[11px] text-slate-500">
                Upline/A1: {g.admin1_approved_by ? "Signed" : "Pending"} • Final/A2:{" "}
                {g.admin2_approved_by ? "Signed" : "Pending"}
              </p>
            </button>
          );
        })}
      </div>

      {banner && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            banner.type === "success"
              ? "border-[#86EFAC] bg-[#DCFCE7] text-[#15803D]"
              : "border-[#E31E24]/30 bg-[#FDECEC] text-[#B9151A]"
          }`}
        >
          {banner.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {loadingGate || !readiness ? (
        <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left 7 Cols: System Gatekeeper 4-Rule Diagnostic */}
          <div className="space-y-4 lg:col-span-7">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                <div>
                  <h2 className="text-base font-extrabold text-[#2B2A29]">
                    Gate {readiness.gate_number}: {readiness.gate_name} — System
                    Lock Check
                  </h2>
                  <p className="text-xs text-slate-500">
                    All conditions must pass before Gate {readiness.gate_number + 1 <= 4 ? readiness.gate_number + 1 : "Release"} unlocks.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={() => void handleDownloadCertificate()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-700 hover:border-[#0095D9] hover:bg-[#E6F5FC] hover:text-[#0077B3]"
                >
                  <FileText className="h-4 w-4 text-[#E31E24]" />
                  {downloadingPdf
                    ? "Generating PDF..."
                    : readiness.status === "COMPLETED" ||
                      readiness.status === "CLOSED_WITH_DELAY"
                    ? "Download Signed Certificate (.pdf)"
                    : "Download Draft Audit (.pdf)"}
                </button>
              </div>

              {/* 4 Rules Checklist */}
              <div className="mt-4 space-y-2.5 text-xs">
                <RuleRow
                  passed={readiness.previous_gate_completed}
                  title="1. Sequential Gate Order"
                  detail={
                    readiness.gate_number === 1
                      ? "Initial Gate 1 entry unlocked."
                      : `Prior Gate ${readiness.gate_number - 1} completed.`
                  }
                />

                <RuleRow
                  passed={readiness.dmp_ready}
                  title="2. 100% Applicable DMP Activities Complete"
                  detail={`${readiness.completed_activities} of ${readiness.total_applicable_activities} tasks completed (${readiness.dmp_completion_percentage}%).`}
                />

                <RuleRow
                  passed={readiness.checklists_ready}
                  title="3. Zero Open or Overdue Checksheet & Observation Items"
                  detail={`Open items: ${readiness.open_checklist_items} • Overdue items: ${readiness.overdue_checklist_items} • Active tickets: ${
                    readiness.open_observations_count +
                    readiness.overdue_observations_count
                  }`}
                />

                <RuleRow
                  passed={readiness.admin1_signed && readiness.admin2_signed}
                  title="4. Upline & Dual Administrative Digital Signatures"
                  detail={`Upline / Admin 1: ${
                    readiness.admin1_signed ? "Signed" : "Pending"
                  } • Final Admin 2: ${
                    readiness.admin2_signed ? "Signed" : "Pending"
                  }`}
                />
              </div>

              {/* Exact Blocking Reasons */}
              {readiness.blocking_reasons.length > 0 && (
                <div className="mt-4 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-4 text-xs">
                  <p className="font-bold text-[#991B1B]">
                    Active System Lock Blockers ({readiness.blocking_reasons.length})
                  </p>
                  <ul className="mt-2 space-y-1.5 text-[#B9151C]">
                    {readiness.blocking_reasons.map((b, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>
                          {b.reference_code && (
                            <strong className="mr-1 font-mono">
                              [{b.reference_code}]
                            </strong>
                          )}
                          {b.message}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Immutable Gate Transition Audit Log */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#2B2A29]">
                <History className="h-4 w-4 text-[#0095D9]" />
                Gate {selectedGateNum} Audit &amp; Signature Trail
              </div>

              {logs.length === 0 ? (
                <p className="mt-2 text-xs text-slate-400">
                  No sign-off events recorded for this gate yet.
                </p>
              ) : (
                <ul className="mt-3 space-y-2 text-xs">
                  {logs.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
                    >
                      <div>
                        <span className="font-bold text-slate-800">
                          {entry.action.replaceAll("_", " ")}
                        </span>
                        {entry.actor && (
                          <span className="ml-1.5 text-slate-500">
                            by {entry.actor.full_name} ({entry.actor.employee_id})
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[11px] text-slate-400">
                        {new Date(entry.created_at).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Right 5 Cols: Engineer Upline Submission + Dual Sign-Off Cards */}
          <div className="space-y-4 lg:col-span-5">
            {/* Step 0: Engineer Submit Gate to Upline Card (Req #5) */}
            {readiness.status !== "COMPLETED" &&
              readiness.status !== "CLOSED_WITH_DELAY" &&
              readiness.status !== "LOCKED" && (
                <div className="rounded-xl border border-[#0095D9]/30 bg-[#E6F5FC]/40 p-5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Send className="h-4 w-4 text-[#0077B3]" />
                      <h3 className="text-sm font-extrabold text-[#2B2A29]">
                        Submit Gate {selectedGateNum} to Upline
                      </h3>
                    </div>
                    {activeGateSummary?.submitted_by ? (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                        Submitted
                      </span>
                    ) : (
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#0077B3]">
                        Execution Step
                      </span>
                    )}
                  </div>

                  {activeGateSummary?.submitted_by && (
                    <p className="mt-2 text-[11px] text-slate-600">
                      Submitted by{" "}
                      <strong>{activeGateSummary.submitted_by.full_name}</strong>{" "}
                      {activeGateSummary.submitted_for_approval_at &&
                        `on ${new Date(
                          activeGateSummary.submitted_for_approval_at
                        ).toLocaleString()}`}
                    </p>
                  )}

                  <PermissionGate permission={PERMISSIONS.DMP_WRITE}>
                    <div className="mt-3 space-y-2 text-xs">
                      <input
                        type="text"
                        value={submitRemarks}
                        onChange={(e) => setSubmitRemarks(e.target.value)}
                        placeholder="Completion summary note for upline manager..."
                        className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
                      />
                      <button
                        type="button"
                        disabled={!readiness.dmp_ready || busyAction !== null}
                        onClick={() => void handleSubmitGateToUpline()}
                        className="h-9 w-full rounded-lg bg-[#0077B3] font-semibold text-white hover:bg-[#005f8f] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {busyAction === "submit_upline"
                          ? "Notifying Upline..."
                          : readiness.dmp_ready
                          ? `Submit Gate ${selectedGateNum} for Upline Approval`
                          : `Complete 100% DMP Tasks First (${readiness.dmp_completion_percentage}%)`}
                      </button>
                    </div>
                  </PermissionGate>
                </div>
              )}

            {/* Admin 1 / Upline Primary Verifier Card */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-[#0095D9]" />
                  <h3 className="text-sm font-extrabold text-[#2B2A29]">
                    1. Upline / Primary Verifier (Admin 1)
                  </h3>
                </div>
                {readiness.admin1_signed ? (
                  <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                    Signed
                  </span>
                ) : (
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                    Pending
                  </span>
                )}
              </div>

              {readiness.admin1_signed && readiness.admin1_approved_by ? (
                <div className="mt-3 rounded-lg border border-[#86EFAC] bg-[#DCFCE7]/40 p-3 text-xs text-[#15803D]">
                  <p className="font-bold">
                    Digitally Signed by {readiness.admin1_approved_by.full_name} (
                    {readiness.admin1_approved_by.employee_id})
                  </p>
                  {readiness.admin1_approved_at && (
                    <p className="mt-0.5 font-mono text-[11px]">
                      {new Date(readiness.admin1_approved_at).toLocaleString()}
                    </p>
                  )}
                  {readiness.admin1_remarks && (
                    <p className="mt-1.5 italic">
                      &ldquo;{readiness.admin1_remarks}&rdquo;
                    </p>
                  )}
                </div>
              ) : (
                <PermissionGate
                  permission={PERMISSIONS.GATE_APPROVE_ADMIN1}
                  fallback={
                    <p className="mt-3 text-xs text-slate-500">
                      Requires Upline / Primary Verifier (Admin 1) digital sign-off.
                    </p>
                  }
                >
                  <div className="mt-3 space-y-2.5 text-xs">
                    <textarea
                      rows={2}
                      value={admin1Remarks}
                      onChange={(e) => setAdmin1Remarks(e.target.value)}
                      placeholder="Primary verification remarks (optional)..."
                      className="w-full rounded-lg border border-slate-300 bg-white p-2.5 outline-none focus:border-[#0095D9]"
                    />
                    <button
                      type="button"
                      disabled={
                        !readiness.ready_for_admin1 || busyAction !== null
                      }
                      onClick={() => void handleSignOff("admin1")}
                      className="h-9 w-full rounded-lg bg-[#0095D9] font-semibold text-white hover:bg-[#0077B3] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {busyAction === "admin1"
                        ? "Applying Signature..."
                        : "Apply Upline / Admin 1 Sign-Off"}
                    </button>
                  </div>
                </PermissionGate>
              )}
            </div>

            {/* Admin 2 Final Approver Card */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-[#16A34A]" />
                  <h3 className="text-sm font-extrabold text-[#2B2A29]">
                    2. Final Release Approver (Admin 2)
                  </h3>
                </div>
                {readiness.admin2_signed ? (
                  <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                    Signed
                  </span>
                ) : (
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                    Pending
                  </span>
                )}
              </div>

              {readiness.admin2_signed && readiness.admin2_approved_by ? (
                <div className="mt-3 rounded-lg border border-[#86EFAC] bg-[#DCFCE7]/40 p-3 text-xs text-[#15803D]">
                  <p className="font-bold">
                    Digitally Signed by {readiness.admin2_approved_by.full_name} (
                    {readiness.admin2_approved_by.employee_id})
                  </p>
                  {readiness.admin2_approved_at && (
                    <p className="mt-0.5 font-mono text-[11px]">
                      {new Date(readiness.admin2_approved_at).toLocaleString()}
                    </p>
                  )}
                  {readiness.admin2_remarks && (
                    <p className="mt-1.5 italic">
                      &ldquo;{readiness.admin2_remarks}&rdquo;
                    </p>
                  )}
                </div>
              ) : (
                <PermissionGate
                  permission={PERMISSIONS.GATE_APPROVE_ADMIN2}
                  fallback={
                    <p className="mt-3 text-xs text-slate-500">
                      Requires Final Approver (Admin 2 / Super Admin) sign-off to unlock next gate.
                    </p>
                  }
                >
                  <div className="mt-3 space-y-2.5 text-xs">
                    <textarea
                      rows={2}
                      value={admin2Remarks}
                      onChange={(e) => setAdmin2Remarks(e.target.value)}
                      placeholder="Final gate release remarks (optional)..."
                      className="w-full rounded-lg border border-slate-300 bg-white p-2.5 outline-none focus:border-[#0095D9]"
                    />
                    <button
                      type="button"
                      disabled={
                        !readiness.ready_for_admin2 || busyAction !== null
                      }
                      onClick={() => void handleSignOff("admin2")}
                      className="h-9 w-full rounded-lg bg-[#16A34A] font-semibold text-white hover:bg-[#15803D] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {busyAction === "admin2"
                        ? "Unlocking Next Gate..."
                        : "Apply Final Admin 2 Sign-Off & Unlock Next Gate"}
                    </button>
                  </div>
                </PermissionGate>
              )}
            </div>

            {/* Revoke Pending Approval */}
            {(readiness.admin1_signed || readiness.admin2_signed) &&
              readiness.status !== "COMPLETED" &&
              readiness.status !== "CLOSED_WITH_DELAY" && (
                <PermissionGate permission={PERMISSIONS.GATE_APPROVE_ADMIN1}>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                    {!showRevokeBox ? (
                      <button
                        type="button"
                        onClick={() => setShowRevokeBox(true)}
                        className="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-[#B9151A]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Revoke pending signature before gate lock
                      </button>
                    ) : (
                      <form onSubmit={handleRevokePending} className="space-y-2.5">
                        <p className="font-bold text-slate-800">
                          Revoke Pending Gate Approval
                        </p>
                        <input
                          type="text"
                          required
                          minLength={3}
                          value={revokeReason}
                          onChange={(e) => setRevokeReason(e.target.value)}
                          placeholder="Reason for revoking pending approval..."
                          className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setShowRevokeBox(false)}
                            className="h-8 rounded-lg border border-slate-200 bg-white px-3 font-semibold text-slate-600"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={busyAction === "revoke"}
                            className="h-8 rounded-lg bg-[#E31E24] px-3 font-semibold text-white"
                          >
                            Revoke
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </PermissionGate>
              )}
          </div>
        </div>
      )}
    </div>
  );
}

function RuleRow({
  passed,
  title,
  detail,
}: {
  passed: boolean;
  title: string;
  detail: string;
}) {
  return (
    <div
      className={`flex items-start justify-between gap-3 rounded-lg border p-3 ${
        passed
          ? "border-[#86EFAC] bg-[#DCFCE7]/30"
          : "border-slate-200 bg-slate-50"
      }`}
    >
      <div>
        <p className="font-bold text-slate-800">{title}</p>
        <p className="mt-0.5 text-[11px] text-slate-600">{detail}</p>
      </div>
      <span
        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
          passed
            ? "bg-[#16A34A] text-white"
            : "bg-amber-200 text-amber-950"
        }`}
      >
        {passed ? "PASS" : "PENDING"}
      </span>
    </div>
  );
}