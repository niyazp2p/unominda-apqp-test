"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Wrench,
  ShieldCheck,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { apiClient, parseApiError } from "@/lib/api-client";
import { PERMISSIONS } from "@/lib/rbac";
import { useAuthStore } from "@/store/auth-store";
import type {
  ObservationOut,
  PaginatedObservationsResponse,
} from "@/types/apqp";

export function ObservationsWorkspace() {
  const searchParams = useSearchParams();
  const currentUser = useAuthStore((s) => s.user);
  const highlightedTicket = searchParams.get("ticket") || "";

  const [obsPage, setObsPage] = useState<PaginatedObservationsResponse | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [onlyMine, setOnlyMine] = useState<boolean>(
    currentUser?.role === "DESIGN_ENGINEER"
  );

  // Modals: Engineer Submit Fix vs NPC Reviewer Verify & Close
  const [fixTarget, setFixTarget] = useState<ObservationOut | null>(null);
  const [actionPlanDraft, setActionPlanDraft] = useState("");
  const [closureRemarksDraft, setClosureRemarksDraft] = useState("");
  const [evidenceUrlDraft, setEvidenceUrlDraft] = useState("");

  const [verifyTarget, setVerifyTarget] = useState<ObservationOut | null>(null);
  const [verifyRemarksDraft, setVerifyRemarksDraft] = useState("");
  const [momNotesDraft, setMomNotesDraft] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const fetchObservations = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: Record<string, string | number | boolean> = {
        page,
        page_size: 15,
      };
      if (statusFilter !== "ALL") params.status = statusFilter;
      if (onlyMine && currentUser?.id) params.assigned_to_id = currentUser.id;

      const { data } = await apiClient.get<PaginatedObservationsResponse>(
        "/observations",
        { params }
      );
      setObsPage(data);
    } catch (err) {
      setFeedback({ type: "error", text: parseApiError(err).message });
    } finally {
      setIsLoading(false);
    }
  }, [page, statusFilter, onlyMine, currentUser?.id]);

  useEffect(() => {
    void fetchObservations();
  }, [fetchObservations]);

  function openFixModal(obs: ObservationOut) {
    setFixTarget(obs);
    setActionPlanDraft(obs.action_plan || "");
    setClosureRemarksDraft(obs.closure_remarks || "");
    setEvidenceUrlDraft(obs.evidence_url || "");
    setFeedback(null);
  }

  async function handleSubmitFix(e: React.FormEvent) {
    e.preventDefault();
    if (!fixTarget || submitting) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await apiClient.patch(`/observations/${fixTarget.id}/submit-fix`, {
        action_plan: actionPlanDraft.trim(),
        closure_remarks: closureRemarksDraft.trim() || null,
        evidence_url: evidenceUrlDraft.trim() || null,
      });
      setFixTarget(null);
      setFeedback({
        type: "success",
        text: `Corrective action & evidence submitted for ${fixTarget.ticket_number}.`,
      });
      await fetchObservations();
    } catch (err) {
      setFeedback({ type: "error", text: parseApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  }

  function openVerifyModal(obs: ObservationOut) {
    setVerifyTarget(obs);
    setVerifyRemarksDraft(obs.closure_remarks || "");
    setMomNotesDraft("");
    setFeedback(null);
  }

  async function handleVerifyClose(e: React.FormEvent) {
    e.preventDefault();
    if (!verifyTarget || submitting) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await apiClient.patch(`/observations/${verifyTarget.id}/verify-close`, {
        closure_remarks: verifyRemarksDraft.trim() || null,
        mom_notes: momNotesDraft.trim() || null,
      });
      setVerifyTarget(null);
      setFeedback({
        type: "success",
        text: `${verifyTarget.ticket_number} verified and closed! Project rating updated.`,
      });
      await fetchObservations();
    } catch (err) {
      setFeedback({ type: "error", text: parseApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  }

  const items = obsPage?.items ?? [];

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 border-l-4 border-l-[#E31E24] bg-white p-5 shadow-xs sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#2B2A29]">
            Quality Observations &amp; Action Tickets
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Track open checksheet defects, submit engineering fixes, and verify closures to unlock Stage-Gates.
          </p>
        </div>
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

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          {(["ALL", "OPEN", "OVERDUE", "CLOSED"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setPage(1);
                setStatusFilter(st);
              }}
              className={`h-8 rounded-lg px-3 text-xs font-semibold transition ${
                statusFilter === st
                  ? "bg-[#0095D9] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200/70"
              }`}
            >
              {st === "ALL" ? "All Tickets" : st}
            </button>
          ))}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            checked={onlyMine}
            onChange={(e) => {
              setPage(1);
              setOnlyMine(e.target.checked);
            }}
            className="rounded border-slate-300 text-[#0095D9]"
          />
          Only tickets assigned to me
        </label>
      </div>

      {/* Tickets Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1040px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-600 uppercase">
                <th className="px-4 py-3">Ticket &amp; Program</th>
                <th className="px-4 py-3">SOP &amp; Issue Description</th>
                <th className="px-4 py-3">Corrective Action &amp; Proof</th>
                <th className="px-4 py-3">Assigned Owner</th>
                <th className="px-4 py-3">Target &amp; Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    Loading action tickets...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    No observation tickets match your current filter.
                  </td>
                </tr>
              ) : (
                items.map((obs) => {
                  const isHighlighted =
                    highlightedTicket && obs.ticket_number === highlightedTicket;
                  const isClosed = obs.status === "CLOSED";
                  const isOverdue = obs.status === "OVERDUE" || obs.is_overdue;

                  return (
                    <tr
                      key={obs.id}
                      className={`align-top transition hover:bg-slate-50/70 ${
                        isHighlighted ? "bg-[#E6F5FC]/60" : "bg-white"
                      }`}
                    >
                      {/* Ticket & Project */}
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs font-extrabold text-[#2B2A29]">
                          {obs.ticket_number}
                        </span>
                        <p className="mt-1">
                          <Link
                            href={`/projects/${obs.project_id}?tab=checklists`}
                            className="font-mono text-[11px] font-bold text-[#0077B3] hover:underline"
                          >
                            {obs.project_code}
                          </Link>
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {obs.customer_name} {obs.model_name} ({obs.plant_location})
                        </p>
                      </td>

                      {/* SOP & Issue */}
                      <td className="max-w-xs px-4 py-3">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                          Gate {obs.gate_number} • {obs.sop_code} #{obs.item_code}
                        </span>
                        <p className="mt-1.5 font-semibold text-slate-800">
                          {obs.issue_description}
                        </p>
                      </td>

                      {/* Action Plan & Evidence */}
                      <td className="max-w-xs px-4 py-3">
                        <p className="text-slate-700">
                          {obs.action_plan || (
                            <span className="italic text-slate-400">
                              Awaiting engineer action plan
                            </span>
                          )}
                        </p>
                        {obs.evidence_url && (
                          <a
                            href={obs.evidence_url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1.5 inline-flex items-center gap-1 font-semibold text-[#0077B3] hover:underline"
                          >
                            View Evidence Proof
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </td>

                      {/* Owner */}
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800">
                          {obs.assigned_to.full_name}
                        </p>
                        <p className="font-mono text-[10px] text-slate-400">
                          {obs.assigned_to.employee_id}
                        </p>
                      </td>

                      {/* Target Date & Status */}
                      <td className="px-4 py-3">
                        <p className="font-mono text-[11px] font-bold text-slate-700">
                          Due: {obs.target_date}
                        </p>
                        <div className="mt-1.5">
                          {isClosed ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                              <CheckCircle2 className="h-3 w-3" />
                              Closed
                            </span>
                          ) : isOverdue ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#E31E24] px-2.5 py-0.5 text-[11px] font-bold text-white">
                              <AlertCircle className="h-3 w-3" />
                              Overdue
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF9C3] px-2.5 py-0.5 text-[11px] font-bold text-[#854D0E]">
                              <Clock className="h-3 w-3" />
                              Open
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Role-Gated Resolution Buttons */}
                      <td className="px-4 py-3 text-right">
                        {!isClosed ? (
                          <div className="inline-flex flex-col items-end gap-1.5">
                            <PermissionGate permission={PERMISSIONS.DMP_WRITE}>
                              <button
                                type="button"
                                onClick={() => openFixModal(obs)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#0095D9] hover:text-[#0077B3]"
                              >
                                <Wrench className="h-3 w-3 text-[#0095D9]" />
                                Submit Fix
                              </button>
                            </PermissionGate>

                            <PermissionGate
                              permission={PERMISSIONS.CHECKLIST_REVIEW}
                            >
                              <button
                                type="button"
                                onClick={() => openVerifyModal(obs)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#16A34A] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#15803D]"
                              >
                                <ShieldCheck className="h-3 w-3" />
                                Verify &amp; Close
                              </button>
                            </PermissionGate>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            Verified by {obs.verified_by?.full_name || "NPC"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {obsPage && obsPage.total_pages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
            <span>
              Page <strong>{obsPage.page}</strong> of{" "}
              <strong>{obsPage.total_pages}</strong> ({obsPage.total} tickets)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={obsPage.page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 font-semibold disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={obsPage.page >= obsPage.total_pages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 font-semibold disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Engineer Submit Fix Modal */}
      {fixTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-extrabold text-[#2B2A29]">
                Submit Corrective Action — {fixTarget.ticket_number}
              </h3>
              <button
                type="button"
                onClick={() => setFixTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitFix} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700">
                  Corrective Action Implemented *
                </label>
                <textarea
                  rows={3}
                  required
                  value={actionPlanDraft}
                  onChange={(e) => setActionPlanDraft(e.target.value)}
                  placeholder="Describe the engineering change or containment completed..."
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 outline-none focus:border-[#0095D9]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700">
                  Evidence URL (CAD / CMM / Moldflow / PPAP Link)
                </label>
                <input
                  type="text"
                  value={evidenceUrlDraft}
                  onChange={(e) => setEvidenceUrlDraft(e.target.value)}
                  placeholder="https://dms.unominda.local/..."
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700">
                  Engineer Remarks
                </label>
                <input
                  type="text"
                  value={closureRemarksDraft}
                  onChange={(e) => setClosureRemarksDraft(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setFixTarget(null)}
                  className="h-9 rounded-lg border border-slate-200 px-4 font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-9 rounded-lg bg-[#0095D9] px-5 font-semibold text-white hover:bg-[#0077B3] disabled:opacity-50"
                >
                  {submitting ? "Submitting..." : "Submit for NPC Verification"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* NPC Reviewer Verify & Close Modal */}
      {verifyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-extrabold text-[#2B2A29]">
                Verify &amp; Close Ticket — {verifyTarget.ticket_number}
              </h3>
              <button
                type="button"
                onClick={() => setVerifyTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleVerifyClose}
              className="mt-4 space-y-3.5 text-xs"
            >
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="font-bold text-slate-800">Submitted Action Plan:</p>
                <p className="mt-1 text-slate-600">
                  {verifyTarget.action_plan || "No action plan recorded yet."}
                </p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700">
                  NPC Verification Remarks
                </label>
                <textarea
                  rows={2}
                  value={verifyRemarksDraft}
                  onChange={(e) => setVerifyRemarksDraft(e.target.value)}
                  placeholder="e.g. Verified DFM report; tooling cost within quoted budget"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 outline-none focus:border-[#0095D9]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700">
                  Update Parent Checksheet MOM Notes (Optional)
                </label>
                <input
                  type="text"
                  value={momNotesDraft}
                  onChange={(e) => setMomNotesDraft(e.target.value)}
                  placeholder={`Closed via ${verifyTarget.ticket_number}`}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setVerifyTarget(null)}
                  className="h-9 rounded-lg border border-slate-200 px-4 font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-9 rounded-lg bg-[#16A34A] px-5 font-semibold text-white hover:bg-[#15803D] disabled:opacity-50"
                >
                  {submitting ? "Closing..." : "Verify & Close Ticket"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}