"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ClipboardCheck,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Clock,
  Ban,
  PlusCircle,
  X,
  ExternalLink,
  ShieldCheck,
  Users,
} from "lucide-react";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { apiClient, parseApiError } from "@/lib/api-client";
import { downloadAuthenticatedReport } from "@/lib/download";
import { PERMISSIONS } from "@/lib/rbac";
import type { AdminUserSummaryOut, PaginatedUsersResponse } from "@/types/admin";
import type {
  ChecklistResponseOut,
  ProjectChecklistDetailResponse,
  ProjectChecklistSummaryOut,
} from "@/types/apqp";

interface ProjectChecklistsTabProps {
  projectId: string;
  initialChecklistId?: string;
  gateFilter?: number | null;
  onProjectMutated?: () => void;
}

export function ProjectChecklistsTab({
  projectId,
  initialChecklistId,
  gateFilter = null,
  onProjectMutated,
}: ProjectChecklistsTabProps) {
  const [summaries, setSummaries] = useState<ProjectChecklistSummaryOut[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialChecklistId || null
  );
  const [detail, setDetail] = useState<ProjectChecklistDetailResponse | null>(
    null
  );
  const [users, setUsers] = useState<AdminUserSummaryOut[]>([]);

  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Inline MOM editing state keyed by response_id
  const [momDrafts, setMomDrafts] = useState<Record<string, string>>({});
  const [busyResponseId, setBusyResponseId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Raise Observation Modal (triggered when marking a question OPEN)
  const [openTicketTarget, setOpenTicketTarget] =
    useState<ChecklistResponseOut | null>(null);
  const [issueDescription, setIssueDescription] = useState("");
  const [actionPlan, setActionPlan] = useState("");
  const [assignedToId, setAssignedToId] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [momForOpen, setMomForOpen] = useState("");

  useEffect(() => {
    if (initialChecklistId) {
      setSelectedId(initialChecklistId);
    }
  }, [initialChecklistId]);

  const loadSummaries = useCallback(async () => {
    setLoadingList(true);
    try {
      const { data } = await apiClient.get<ProjectChecklistSummaryOut[]>(
        `/projects/${projectId}/checklists`,
        {
          params: gateFilter ? { gate_number: gateFilter } : undefined,
        }
      );
      setSummaries(data);
      if (data.length > 0) {
        setSelectedId((prev) =>
          prev && data.some((d) => d.id === prev) ? prev : data[0].id
        );
      } else {
        setSelectedId(null);
        setDetail(null);
      }
    } catch (err) {
      setFeedback({ type: "error", text: parseApiError(err).message });
    } finally {
      setLoadingList(false);
    }
  }, [projectId, gateFilter]);

  const loadDetail = useCallback(async (checklistId: string) => {
    setLoadingDetail(true);
    try {
      const { data } = await apiClient.get<ProjectChecklistDetailResponse>(
        `/checklists/${checklistId}`
      );
      setDetail(data);
      const nextDrafts: Record<string, string> = {};
      for (const r of data.responses) {
        nextDrafts[r.id] = r.mom_notes || "";
      }
      setMomDrafts(nextDrafts);
    } catch (err) {
      setFeedback({ type: "error", text: parseApiError(err).message });
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    void loadSummaries();
    apiClient
      .get<PaginatedUsersResponse>("/admin/users", {
        params: { page: 1, page_size: 100, is_active: true },
      })
      .then((res) => setUsers(res.data.items))
      .catch(() => setUsers([]));
  }, [loadSummaries]);

  useEffect(() => {
    if (selectedId) {
      void loadDetail(selectedId);
    }
  }, [selectedId, loadDetail]);

  async function handleQuickStatus(
    resp: ChecklistResponseOut,
    nextStatus: "CLOSED" | "NA"
  ) {
    if (busyResponseId) return;
    setBusyResponseId(resp.id);
    setFeedback(null);

    try {
      await apiClient.patch(`/checklists/responses/${resp.id}`, {
        status: nextStatus,
        mom_notes: (momDrafts[resp.id] ?? resp.mom_notes ?? "").trim() || null,
      });
      if (selectedId) await loadDetail(selectedId);
      await loadSummaries();
      onProjectMutated?.();
    } catch (err) {
      setFeedback({ type: "error", text: parseApiError(err).message });
    } finally {
      setBusyResponseId(null);
    }
  }

  async function handleSaveMomOnly(resp: ChecklistResponseOut) {
    if (busyResponseId) return;
    setBusyResponseId(resp.id);
    setFeedback(null);

    const normalizedStatus =
      resp.status === "CLOSED" || resp.status === "NA" ? resp.status : "OPEN";

    try {
      await apiClient.patch(`/checklists/responses/${resp.id}`, {
        status: normalizedStatus,
        mom_notes: (momDrafts[resp.id] ?? "").trim() || null,
      });
      setFeedback({
        type: "success",
        text: `MOM notes saved for Item #${resp.item_code}.`,
      });
      if (selectedId) await loadDetail(selectedId);
    } catch (err) {
      setFeedback({ type: "error", text: parseApiError(err).message });
    } finally {
      setBusyResponseId(null);
    }
  }

  function openRaiseTicketModal(resp: ChecklistResponseOut) {
    setOpenTicketTarget(resp);
    setIssueDescription("");
    setActionPlan("");
    setAssignedToId(users[0]?.id || "");
    setTargetDate("");
    setMomForOpen(momDrafts[resp.id] || resp.mom_notes || "");
    setFeedback(null);
  }

  async function handleSubmitOpenObservation(e: React.FormEvent) {
    e.preventDefault();
    if (!openTicketTarget || busyResponseId) return;

    setBusyResponseId(openTicketTarget.id);
    setFeedback(null);

    try {
      await apiClient.patch(`/checklists/responses/${openTicketTarget.id}`, {
        status: "OPEN",
        mom_notes: momForOpen.trim() || null,
        issue_description: issueDescription.trim(),
        action_plan: actionPlan.trim() || null,
        assigned_to_id: assignedToId || null,
        target_date: targetDate || null,
      });
      setOpenTicketTarget(null);
      setFeedback({
        type: "success",
        text: `Observation logged on Item #${openTicketTarget.item_code}.`,
      });
      if (selectedId) await loadDetail(selectedId);
      await loadSummaries();
      onProjectMutated?.();
    } catch (err) {
      setFeedback({ type: "error", text: parseApiError(err).message });
    } finally {
      setBusyResponseId(null);
    }
  }

  async function handleExportChecklist() {
    if (!detail || isExporting) return;
    setIsExporting(true);
    try {
      await downloadAuthenticatedReport(
        `/reports/checklists/${detail.id}.xlsx`,
        `${detail.sop_code}_Checksheet.xlsx`
      );
    } finally {
      setIsExporting(false);
    }
  }

  if (loadingList && summaries.length === 0) {
    return (
      <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
    );
  }

  // Concept 3 Donut Progress Computation
  const applicableTotal = detail
    ? Math.max(0, detail.total_items - detail.na_count)
    : 0;
  const completionPct =
    detail && applicableTotal > 0
      ? Math.round((detail.closed_count / applicableTotal) * 100)
      : detail && detail.total_items > 0
      ? 100
      : 0;

  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (completionPct / 100) * circumference;

  const allApplicableClosed =
    Boolean(detail) &&
    detail!.open_count === 0 &&
    detail!.overdue_count === 0;
  const noOverdueItems = Boolean(detail) && detail!.overdue_count === 0;
  const openItemsResolved = Boolean(detail) && detail!.open_count === 0;

  return (
    <div className="space-y-4">
      {/* Top Horizontal Template Selector Strip (Concept 3) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-extrabold text-[#2B2A29]">
            Checklist Template:
          </span>
          <select
            value={selectedId || ""}
            onChange={(e) => setSelectedId(e.target.value)}
            className="h-9 min-w-[290px] rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-bold text-[#2B2A29] outline-none focus:border-[#0095D9] focus:bg-white"
          >
            {summaries.map((chk) => (
              <option key={chk.id} value={chk.id}>
                G{chk.gate_number} – {chk.sop_code}:{" "}
                {chk.title.replace(/^Checksheet\s*-\s*/i, "")} ({chk.total_items}{" "}
                Q)
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isExporting || !detail}
            onClick={() => void handleExportChecklist()}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:border-[#16A34A]/40 hover:bg-[#DCFCE7]/40 hover:text-[#15803D] disabled:opacity-50"
          >
            <FileSpreadsheet className="h-4 w-4 text-[#16A34A]" />
            {isExporting ? "Exporting..." : "Export .xlsx"}
          </button>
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

      {loadingDetail || !detail ? (
        <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
      ) : (
        <div className="grid gap-5 xl:grid-cols-12">
          {/* LEFT 8 COLS: Checksheet Questions Table (Concept 3) */}
          <section className="space-y-3 xl:col-span-8">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
              {/* Checksheet Sub-Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-4 py-3">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="h-4 w-4 text-[#0095D9]" />
                  <h2 className="text-sm font-extrabold text-[#2B2A29]">
                    G-{detail.gate_number} Checklist: {detail.title}
                  </h2>
                  <span className="rounded-full bg-[#E6F5FC] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0077B3]">
                    {detail.total_items} Questions
                  </span>
                </div>

                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                  <Users className="h-3.5 w-3.5 text-[#0095D9]" />
                  Assigned To: <strong>CFT / Design Team</strong>
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-100/80 text-[11px] font-bold text-slate-600">
                      <th className="w-12 px-3 py-2.5 text-center">#</th>
                      <th className="px-3 py-2.5">Checklist Question</th>
                      <th className="w-28 px-3 py-2.5 text-center">Status</th>
                      <th className="w-60 px-3 py-2.5">
                        Remarks / Observation
                      </th>
                      <th className="w-36 px-3 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {detail.responses.map((resp) => {
                      const isClosed = resp.status === "CLOSED";
                      const isOverdue = resp.status === "OVERDUE";
                      const isNa = resp.status === "NA";
                      const busy = busyResponseId === resp.id;

                      return (
                        <tr key={resp.id} className="bg-white align-top">
                          <td className="px-3 py-3 text-center font-mono font-bold text-slate-700">
                            {resp.item_code}
                          </td>

                          <td className="px-3 py-3">
                            <p className="leading-relaxed font-medium text-slate-800">
                              {resp.question_text}
                            </p>

                            {/* Linked Observation Tickets */}
                            {resp.observations.length > 0 && (
                              <div className="mt-2 space-y-1">
                                {resp.observations.map((obs) => (
                                  <div
                                    key={obs.id}
                                    className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] ${
                                      obs.status === "CLOSED"
                                        ? "border-[#86EFAC] bg-[#DCFCE7]/50 text-[#15803D]"
                                        : obs.status === "OVERDUE"
                                        ? "border-[#FCA5A5] bg-[#FEE2E2]/60 text-[#B91C1C]"
                                        : "border-amber-300 bg-amber-50 text-amber-900"
                                    }`}
                                  >
                                    <div>
                                      <span className="font-mono font-extrabold">
                                        {obs.ticket_number}
                                      </span>{" "}
                                      ({obs.status}) — {obs.issue_description}
                                      <span className="ml-1.5 text-[10px] opacity-80">
                                        [Owner: {obs.assigned_to.full_name} • Due:{" "}
                                        {obs.target_date}]
                                      </span>
                                    </div>

                                    <a
                                      href={`/observations?ticket=${encodeURIComponent(
                                        obs.ticket_number
                                      )}`}
                                      className="inline-flex items-center gap-0.5 font-bold underline"
                                    >
                                      Ticket
                                      <ExternalLink className="h-3 w-3" />
                                    </a>
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>

                          {/* Status Pill */}
                          <td className="px-3 py-3 text-center">
                            {isClosed ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-1 text-[11px] font-bold text-[#15803D]">
                                <CheckCircle2 className="h-3 w-3" />
                                Closed
                              </span>
                            ) : isOverdue ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#FEE2E2] px-2.5 py-1 text-[11px] font-bold text-[#B91C1C]">
                                <AlertCircle className="h-3 w-3" />
                                Overdue
                              </span>
                            ) : isNa ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                                <Ban className="h-3 w-3" />
                                NA
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F5FC] px-2.5 py-1 text-[11px] font-bold text-[#0077B3]">
                                <Clock className="h-3 w-3" />
                                Open
                              </span>
                            )}
                          </td>

                          {/* Inline MOM / Remarks */}
                          <td className="px-3 py-3">
                            <textarea
                              rows={2}
                              value={momDrafts[resp.id] ?? ""}
                              onChange={(e) =>
                                setMomDrafts((prev) => ({
                                  ...prev,
                                  [resp.id]: e.target.value,
                                }))
                              }
                              onBlur={() => {
                                if (
                                  (momDrafts[resp.id] ?? "") !==
                                  (resp.mom_notes ?? "")
                                ) {
                                  void handleSaveMomOnly(resp);
                                }
                              }}
                              placeholder="Enter MOM / observation..."
                              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 p-2 text-[11px] text-slate-800 outline-none focus:border-[#0095D9] focus:bg-white"
                            />
                          </td>

                          {/* Quick Evaluate Buttons */}
                          <td className="px-3 py-3 text-right">
                            <PermissionGate
                              permission={PERMISSIONS.CHECKLIST_REVIEW}
                            >
                              <div className="inline-flex flex-wrap justify-end gap-1">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    void handleQuickStatus(resp, "CLOSED")
                                  }
                                  className="rounded-md bg-[#16A34A] px-2 py-1 text-[10px] font-semibold text-white hover:bg-[#15803D] disabled:opacity-40"
                                >
                                  Close
                                </button>

                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => openRaiseTicketModal(resp)}
                                  className="inline-flex items-center gap-0.5 rounded-md bg-amber-500 px-2 py-1 text-[10px] font-semibold text-white hover:bg-amber-600 disabled:opacity-40"
                                >
                                  <PlusCircle className="h-3 w-3" />
                                  Open
                                </button>

                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    void handleQuickStatus(resp, "NA")
                                  }
                                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                                >
                                  N/A
                                </button>
                              </div>
                            </PermissionGate>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* RIGHT 4 COLS: Concept 3 Progress Donut + Gate Criteria + Approvals Stepper */}
          <aside className="space-y-4 xl:col-span-4">
            {/* Card 1: Checklist Progress Donut (Gate N) */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <h3 className="text-xs font-extrabold text-[#2B2A29]">
                Checklist Progress (Gate {detail.gate_number})
              </h3>

              <div className="mt-3 flex items-center justify-between gap-4">
                <div className="relative h-24 w-24 shrink-0">
                  <svg className="h-24 w-24 -rotate-90" viewBox="0 0 80 80">
                    <circle
                      cx="40"
                      cy="40"
                      r={radius}
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="8"
                    />
                    <circle
                      cx="40"
                      cy="40"
                      r={radius}
                      fill="none"
                      stroke="#16A34A"
                      strokeWidth="8"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="font-mono text-sm font-extrabold text-[#2B2A29]">
                      {completionPct}%
                    </span>
                    <span className="text-[9px] font-semibold text-slate-500">
                      {detail.closed_count}/{applicableTotal}
                    </span>
                  </div>
                </div>

                <div className="flex-1 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" />
                      Closed
                    </span>
                    <span className="font-mono font-extrabold text-[#2B2A29]">
                      {detail.closed_count}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#0095D9]" />
                      Open
                    </span>
                    <span className="font-mono font-extrabold text-[#2B2A29]">
                      {detail.open_count}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#E31E24]" />
                      Overdue
                    </span>
                    <span className="font-mono font-extrabold text-[#B91C1C]">
                      {detail.overdue_count}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
                      NA
                    </span>
                    <span className="font-mono font-extrabold text-slate-600">
                      {detail.na_count}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2: Gate Completion Criteria */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2B2A29]">
                <ShieldCheck className="h-4 w-4 text-[#0095D9]" />
                Gate Completion Criteria
              </div>

              <ul className="mt-3 space-y-2 text-xs">
                <li className="flex items-center gap-2">
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      allApplicableClosed ? "text-[#16A34A]" : "text-slate-300"
                    }`}
                  />
                  <span
                    className={
                      allApplicableClosed
                        ? "font-semibold text-slate-800"
                        : "text-slate-500"
                    }
                  >
                    All applicable checklist items are Closed.
                  </span>
                </li>

                <li className="flex items-center gap-2">
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      noOverdueItems ? "text-[#16A34A]" : "text-[#E31E24]"
                    }`}
                  />
                  <span
                    className={
                      noOverdueItems
                        ? "font-semibold text-slate-800"
                        : "font-semibold text-[#B91C1C]"
                    }
                  >
                    No Overdue items ({detail.overdue_count} overdue).
                  </span>
                </li>

                <li className="flex items-center gap-2">
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      openItemsResolved ? "text-[#16A34A]" : "text-amber-500"
                    }`}
                  />
                  <span
                    className={
                      openItemsResolved
                        ? "font-semibold text-slate-800"
                        : "text-slate-600"
                    }
                  >
                    Open items are resolved and validated ({detail.open_count}{" "}
                    open).
                  </span>
                </li>
              </ul>
            </div>

            {/* Card 3: Approvals (Gate N Checklist) Prepared -> Verified -> Approved */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-extrabold text-[#2B2A29]">
                Approvals (Gate {detail.gate_number} Checklist)
              </p>

              <div className="mt-3 grid grid-cols-3 gap-2 text-[10px]">
                <div className="rounded-lg border border-[#86EFAC] bg-[#DCFCE7]/50 p-2">
                  <p className="font-bold text-[#15803D]">Prepared By</p>
                  <p className="mt-0.5 truncate font-semibold text-slate-800">
                    {detail.prepared_by?.full_name || "Design Eng."}
                  </p>
                  <p className="mt-1 font-mono text-[9px] text-[#15803D]">
                    {detail.review_date || "Active"}
                  </p>
                </div>

                <div
                  className={`rounded-lg border p-2 ${
                    detail.verified_by
                      ? "border-[#86EFAC] bg-[#DCFCE7]/50"
                      : "border-slate-200 bg-slate-50"
                  }`}
                >
                  <p className="font-bold text-slate-700">Verified By</p>
                  <p className="mt-0.5 truncate font-semibold text-slate-800">
                    {detail.verified_by?.full_name || "Dept. Lead"}
                  </p>
                  <p className="mt-1 font-mono text-[9px] text-slate-500">
                    {detail.verified_at
                      ? new Date(detail.verified_at).toLocaleDateString()
                      : "Pending"}
                  </p>
                </div>

                <div
                  className={`rounded-lg border p-2 ${
                    detail.approved_by
                      ? "border-[#86EFAC] bg-[#DCFCE7]/50"
                      : "border-slate-200 bg-slate-50"
                  }`}
                >
                  <p className="font-bold text-slate-700">Approved By</p>
                  <p className="mt-0.5 truncate font-semibold text-slate-800">
                    {detail.approved_by?.full_name || "Project Mgr"}
                  </p>
                  <p className="mt-1 font-mono text-[9px] text-slate-500">
                    {detail.approved_at
                      ? new Date(detail.approved_at).toLocaleDateString()
                      : "Pending"}
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Raise Observation Ticket Modal */}
      {openTicketTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="h-5 w-5 text-amber-500" />
                <div>
                  <h3 className="text-sm font-extrabold text-[#2B2A29]">
                    Log Open Observation — Item #{openTicketTarget.item_code}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Spawns an OBS-YYYY-XXXX action ticket and notifies the assigned owner.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpenTicketTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleSubmitOpenObservation}
              className="mt-4 space-y-3.5 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700">
                  Observation / Non-Conformance Details *
                </label>
                <textarea
                  rows={2}
                  required
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                  placeholder="Describe the gap found during stage-gate review..."
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 outline-none focus:border-[#0095D9]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700">
                  Recommended Action Plan
                </label>
                <input
                  type="text"
                  value={actionPlan}
                  onChange={(e) => setActionPlan(e.target.value)}
                  placeholder="e.g. Submit updated Moldflow report and revised draft angle"
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
                />
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="block font-semibold text-slate-700">
                    Assign To Owner *
                  </label>
                  <select
                    required
                    value={assignedToId}
                    onChange={(e) => setAssignedToId(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-slate-800 outline-none focus:border-[#0095D9]"
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.full_name} ({u.employee_id})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700">
                    Target Closure Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700">
                  MOM Notes
                </label>
                <input
                  type="text"
                  value={momForOpen}
                  onChange={(e) => setMomForOpen(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setOpenTicketTarget(null)}
                  className="h-9 rounded-lg border border-slate-200 px-4 font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={Boolean(busyResponseId)}
                  className="h-9 rounded-lg bg-[#E31E24] px-4 font-semibold text-white hover:bg-[#B9151A] disabled:opacity-50"
                >
                  {busyResponseId ? "Logging Ticket..." : "Raise Observation Ticket"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}