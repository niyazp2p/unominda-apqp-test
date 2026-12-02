"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  FileSpreadsheet,
  Plus,
  Flag,
  GitCommit,
  Star,
  Edit3,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Unlock,
  Send,
  ShieldCheck,
  GitBranch,
  FileText,
  ExternalLink,
  Clock,
  FolderKanban,
  Layers,
  CalendarRange,
} from "lucide-react";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { apiClient, parseApiError } from "@/lib/api-client";
import { downloadAuthenticatedReport } from "@/lib/download";
import { PERMISSIONS } from "@/lib/rbac";
import { useAuthStore } from "@/store/auth-store";
import { ActivityEditDrawer } from "./ActivityEditDrawer";
import {
  AddCustomActivityModal,
  MilestonePinModal,
  RevisionSnapshotModal,
} from "./DmpActionModals";
import type { DMPActivityOut, ProjectDMPResponse } from "@/types/apqp";

const MONTH_NAMES = [
  "",
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

interface TimelineMonth {
  year: number;
  month: number;
  label: string;
  weekKeys: string[];
}

function buildTimelineMonths(dmp: ProjectDMPResponse): TimelineMonth[] {
  const candidateDates: string[] = [];

  for (const ms of [...dmp.customer_milestones, ...dmp.minda_milestones]) {
    if (ms.plan_date) candidateDates.push(ms.plan_date);
    if (ms.actual_date) candidateDates.push(ms.actual_date);
  }

  for (const sec of dmp.gate_sections) {
    for (const act of sec.activities) {
      if (act.plan_start_date) candidateDates.push(act.plan_start_date);
      if (act.plan_end_date) candidateDates.push(act.plan_end_date);
      if (act.actual_start_date) candidateDates.push(act.actual_start_date);
      if (act.actual_end_date) candidateDates.push(act.actual_end_date);
    }
  }

  candidateDates.sort();
  const earliest = candidateDates[0] || "2026-02-01";
  const latest = candidateDates[candidateDates.length - 1] || "2027-01-31";

  const [sYearStr, sMonthStr] = earliest.split("-");
  const [eYearStr, eMonthStr] = latest.split("-");

  let startYear = Number(sYearStr);
  let startMonth = Number(sMonthStr);
  let endYear = Number(eYearStr);
  let endMonth = Number(eMonthStr);

  const months: TimelineMonth[] = [];
  let y = startYear;
  let m = startMonth;

  while (y < endYear || (y === endYear && m <= endMonth) || months.length < 6) {
    const label = `${MONTH_NAMES[m]} ${y}`;
    const weekKeys = [1, 2, 3, 4].map(
      (w) => `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-W${w}`
    );
    months.push({ year: y, month: m, label, weekKeys });

    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
    if (months.length >= 24) break;
  }

  return months;
}

type InnerGateTab =
  | "activities"
  | "details"
  | "dependencies"
  | "documents"
  | "approvals"
  | "remarks";

interface DmpGanttBoardProps {
  projectId: string;
  onProjectMutated?: () => void;
}

export function DmpGanttBoard({
  projectId,
  onProjectMutated,
}: DmpGanttBoardProps) {
  const currentUser = useAuthStore((s) => s.user);
  const roleName = currentUser?.role;

  const [dmpData, setDmpData] = useState<ProjectDMPResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [busyPlanAction, setBusyPlanAction] = useState(false);

  // Concept 1 Navigation States
  const [selectedGateNum, setSelectedGateNum] = useState<number>(1);
  const [innerTab, setInnerTab] = useState<InnerGateTab>("activities");

  // Drawers & Modals
  const [editingActivity, setEditingActivity] = useState<DMPActivityOut | null>(
    null
  );
  const [editingGateStatus, setEditingGateStatus] =
    useState<string>("IN_PROGRESS");
  const [addActOpen, setAddActOpen] = useState(false);
  const [milestoneModalOpen, setMilestoneModalOpen] = useState(false);
  const [revisionModalOpen, setRevisionModalOpen] = useState(false);

  const loadDmp = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const { data } = await apiClient.get<ProjectDMPResponse>(
        `/projects/${projectId}/dmp`
      );
      setDmpData(data);
      setSelectedGateNum((prev) =>
        data.gate_sections.some((g) => g.gate_number === prev)
          ? prev
          : data.current_gate_number || 1
      );
    } catch (err) {
      setErrorMessage(parseApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadDmp();
  }, [loadDmp]);

  const months = useMemo(
    () => (dmpData ? buildTimelineMonths(dmpData) : []),
    [dmpData]
  );

  const allWeekKeys = useMemo(
    () => months.flatMap((m) => m.weekKeys),
    [months]
  );

  async function handleExportDmpExcel() {
    if (!dmpData || isExporting) return;
    setIsExporting(true);
    try {
      await downloadAuthenticatedReport(
        `/reports/projects/${projectId}/dmp.xlsx`,
        `DMP_${dmpData.project_code}_${dmpData.model_name}.xlsx`
      );
    } finally {
      setIsExporting(false);
    }
  }

  async function handleSubmitPlanToSuperAdmin() {
    if (busyPlanAction) return;
    setBusyPlanAction(true);
    setBanner(null);
    try {
      const { data } = await apiClient.post<ProjectDMPResponse>(
        `/projects/${projectId}/dmp/submit-plan`,
        { remarks: "Planned DMP baseline submitted for Super Admin review." }
      );
      setDmpData(data);
      setBanner({
        type: "success",
        text: "Planned DMP submitted to Super Admin for final baseline approval.",
      });
      onProjectMutated?.();
    } catch (err) {
      setBanner({ type: "error", text: parseApiError(err).message });
    } finally {
      setBusyPlanAction(false);
    }
  }

  async function handleApproveBaselinePlan() {
    if (busyPlanAction) return;
    setBusyPlanAction(true);
    setBanner(null);
    try {
      const { data } = await apiClient.post<ProjectDMPResponse>(
        `/projects/${projectId}/dmp/approve-plan`,
        { remarks: "Final Planned DMP approved and baseline protected." }
      );
      setDmpData(data);
      setBanner({
        type: "success",
        text: "Planned DMP approved & locked! Execution is now open for the assigned engineer.",
      });
      onProjectMutated?.();
    } catch (err) {
      setBanner({ type: "error", text: parseApiError(err).message });
    } finally {
      setBusyPlanAction(false);
    }
  }

  function handleDataChanged() {
    void loadDmp();
    onProjectMutated?.();
  }

  if (isLoading && !dmpData) {
    return (
      <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
    );
  }

  if (errorMessage || !dmpData) {
    return (
      <div className="rounded-xl border border-[#E31E24]/30 bg-[#FDECEC] p-4 text-xs font-medium text-[#B9151A]">
        {errorMessage || "Unable to load Design Micro Plan."}
      </div>
    );
  }

  const activeSection =
    dmpData.gate_sections.find((s) => s.gate_number === selectedGateNum) ||
    dmpData.gate_sections[0];

  const latestRev = dmpData.latest_revision;
  const allMilestones = [
    ...dmpData.customer_milestones,
    ...dmpData.minda_milestones,
  ];

  const canEditBaseline =
    roleName === "SUPER_ADMIN" ||
    (roleName === "ADMIN_1" && dmpData.dmp_plan_status !== "APPROVED_BASELINE");

  // SVG Donut calculation for Bottom-Left Gate Progress card
  const gatePct = activeSection ? Math.round(activeSection.completion_percentage) : 0;
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (gatePct / 100) * circumference;

  return (
    <div className="space-y-4">
      {/* Concept 1 Top Program Metadata & Baseline Governance Ribbon */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Left Program Identity */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F5FC] text-[#0077B3]">
              <FolderKanban className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-extrabold text-[#2B2A29]">
                  {dmpData.customer_name} {dmpData.model_name}
                </h2>
                {dmpData.dmp_plan_status === "APPROVED_BASELINE" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10px] font-bold text-[#15803D]">
                    <Lock className="h-3 w-3" />
                    Planned &amp; Protected
                  </span>
                ) : dmpData.dmp_plan_status === "PENDING_PLAN_APPROVAL" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                    <Clock className="h-3 w-3" />
                    Pending Super Admin Approval
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F5FC] px-2.5 py-0.5 text-[10px] font-bold text-[#0077B3]">
                    <Edit3 className="h-3 w-3" />
                    Draft Plan (Admin Setup)
                  </span>
                )}
              </div>
              <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                {dmpData.project_code} | Plant {dmpData.plant_location} • Owner:{" "}
                <strong className="font-sans text-slate-700">
                  {dmpData.responsible_dsn.full_name}
                </strong>
              </p>
            </div>
          </div>

          {/* Center Specs Strip (DMP No, Version, Plant, Overall Progress) */}
          <div className="flex flex-wrap items-center gap-5 text-xs">
            <div>
              <span className="block text-[10px] font-semibold text-slate-400">
                DMP No.
              </span>
              <span className="font-mono font-extrabold text-[#2B2A29]">
                DMP-{dmpData.project_code.replace(/^PRJ-/, "")}
              </span>
            </div>

            <div>
              <span className="block text-[10px] font-semibold text-slate-400">
                Version
              </span>
              <span className="font-mono font-extrabold text-[#2B2A29]">
                V{latestRev?.revision_number || "01"}.0
              </span>
            </div>

            <div>
              <span className="block text-[10px] font-semibold text-slate-400">
                Plant / BU
              </span>
              <span className="font-bold text-[#2B2A29]">
                {dmpData.plant_location} Systems
              </span>
            </div>

            <div className="min-w-[140px]">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                <span>Overall Progress</span>
                <span className="font-mono text-[#0077B3]">
                  {dmpData.overall_progress_pct}%
                </span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#0095D9] transition-all"
                  style={{ width: `${Math.min(100, dmpData.overall_progress_pct)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right Governance & Export Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Req #3: Admin submits planned DMP to Super Admin */}
            {roleName === "ADMIN_1" &&
              dmpData.dmp_plan_status === "DRAFT_PLAN" && (
                <button
                  type="button"
                  disabled={busyPlanAction}
                  onClick={() => void handleSubmitPlanToSuperAdmin()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0095D9] px-3.5 text-xs font-semibold text-white hover:bg-[#0077B3] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {busyPlanAction
                    ? "Submitting..."
                    : "Submit Plan to Super Admin"}
                </button>
              )}

            {/* Req #3 & #6: Super Admin approves & locks baseline */}
            {roleName === "SUPER_ADMIN" &&
              dmpData.dmp_plan_status !== "APPROVED_BASELINE" && (
                <button
                  type="button"
                  disabled={busyPlanAction}
                  onClick={() => void handleApproveBaselinePlan()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#16A34A] px-3.5 text-xs font-semibold text-white hover:bg-[#15803D] disabled:opacity-50"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {busyPlanAction
                    ? "Locking Baseline..."
                    : "Approve & Protect Planned DMP"}
                </button>
              )}

            <button
              type="button"
              disabled={isExporting}
              onClick={() => void handleExportDmpExcel()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-[#16A34A]/40 hover:bg-[#DCFCE7]/40 hover:text-[#15803D]"
            >
              <FileSpreadsheet className="h-4 w-4 text-[#16A34A]" />
              {isExporting ? "Exporting..." : "Download .xlsx"}
            </button>
          </div>
        </div>

        {/* Concept 1 Interactive 4-Gate Stepper Bar (G-1 .. G-4) */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4 sm:grid-cols-4">
          {dmpData.gate_sections.map((sec) => {
            const isSelected = sec.gate_number === selectedGateNum;
            const isCompleted =
              sec.status === "COMPLETED" || sec.status === "CLOSED_WITH_DELAY";
            const isLocked = sec.status === "LOCKED";

            return (
              <button
                key={sec.gate_id}
                type="button"
                onClick={() => setSelectedGateNum(sec.gate_number)}
                className={`flex flex-col items-center rounded-xl border px-3 py-2.5 text-center transition ${
                  isSelected
                    ? "border-[#0095D9] bg-[#E6F5FC]/60 shadow-2xs"
                    : "border-slate-200 bg-slate-50/50 hover:bg-slate-100/70"
                }`}
              >
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-full ${
                    isCompleted
                      ? "bg-[#16A34A] text-white"
                      : isLocked
                      ? "bg-slate-200 text-slate-500"
                      : "bg-[#0095D9] text-white"
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : isLocked ? (
                    <Lock className="h-3.5 w-3.5" />
                  ) : (
                    <Unlock className="h-3.5 w-3.5" />
                  )}
                </div>
                <span className="mt-1.5 font-mono text-xs font-extrabold text-[#2B2A29]">
                  G-{sec.gate_number}
                </span>
                <span className="line-clamp-1 text-[11px] font-medium text-slate-600">
                  {sec.gate_name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {banner && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium ${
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

      {/* Concept 1 Inner Navigation Tabs + Planning Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              { id: "activities", label: `Gate ${selectedGateNum} – Activities` },
              { id: "details", label: "Gate Details" },
              { id: "dependencies", label: "Dependencies" },
              { id: "documents", label: "Documents" },
              { id: "approvals", label: "Approvals" },
              { id: "remarks", label: "Remarks & Observations" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setInnerTab(t.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                innerTab === t.id
                  ? "bg-[#E6F5FC] text-[#0077B3]"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {canEditBaseline && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMilestoneModalOpen(true)}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:border-amber-400 hover:bg-amber-50"
            >
              <Flag className="h-3 w-3 text-amber-500" />
              Pin Milestone
            </button>

            <button
              type="button"
              onClick={() => setAddActOpen(true)}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:border-[#0095D9] hover:text-[#0077B3]"
            >
              <Plus className="h-3 w-3 text-[#0095D9]" />
              Add Activity
            </button>

            <button
              type="button"
              onClick={() => setRevisionModalOpen(true)}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              <GitCommit className="h-3 w-3 text-slate-600" />
              Save Revision
            </button>
          </div>
        )}
      </div>

      {/* Active Gate Header Banner */}
      {activeSection && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-extrabold text-[#2B2A29]">
              G-{activeSection.gate_number}: {activeSection.gate_name}
            </span>
            <span className="text-xs text-slate-500">
              ({activeSection.completed_count}/{activeSection.total_applicable}{" "}
              activities completed)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                activeSection.status === "COMPLETED" ||
                activeSection.status === "CLOSED_WITH_DELAY"
                  ? "bg-[#DCFCE7] text-[#15803D]"
                  : activeSection.status === "LOCKED"
                  ? "bg-slate-100 text-slate-600"
                  : "bg-[#E6F5FC] text-[#0077B3]"
              }`}
            >
              Gate Status: {activeSection.status.replaceAll("_", " ")}
            </span>

            <Link
              href={`/projects/${projectId}?tab=gates`}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-[#0077B3] hover:bg-[#E6F5FC]"
            >
              Gate Sign-Offs →
            </Link>
          </div>
        </div>
      )}

      {/* INNER TAB 1: GATE ACTIVITIES (Dual-Row PLAN vs ACTUAL W1-W4 Gantt) */}
      {innerTab === "activities" && activeSection && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-max min-w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100 text-[11px] font-bold text-slate-700">
                  <th
                    rowSpan={2}
                    className="sticky left-0 z-20 w-11 border-r border-slate-200 bg-slate-100 px-2 py-2 text-center"
                  >
                    #
                  </th>
                  <th
                    rowSpan={2}
                    className="sticky left-11 z-20 w-64 border-r border-slate-200 bg-slate-100 px-3 py-2 text-left"
                  >
                    Activity
                  </th>
                  <th
                    rowSpan={2}
                    className="sticky left-[300px] z-20 w-20 border-r border-slate-200 bg-slate-100 px-2 py-2 text-center"
                  >
                    Track
                  </th>
                  <th
                    rowSpan={2}
                    className="w-24 border-r border-slate-200 bg-slate-100 px-2 py-2 text-center"
                  >
                    Start Date
                  </th>
                  <th
                    rowSpan={2}
                    className="w-24 border-r border-slate-300 bg-slate-100 px-2 py-2 text-center"
                  >
                    End Date
                  </th>

                  {months.map((m) => (
                    <th
                      key={m.label}
                      colSpan={4}
                      className="border-r border-slate-300 bg-slate-100 px-2 py-1.5 text-center font-extrabold text-slate-800"
                    >
                      {m.label}
                    </th>
                  ))}

                  <th
                    rowSpan={2}
                    className="w-48 border-r border-slate-200 bg-slate-100 px-3 py-2 text-left"
                  >
                    Remarks
                  </th>
                  <th
                    rowSpan={2}
                    className="w-28 bg-slate-100 px-3 py-2 text-center"
                  >
                    Status
                  </th>
                </tr>

                <tr className="border-b border-slate-300 bg-slate-50 text-[10px] font-bold text-slate-500">
                  {months.map((m) =>
                    [1, 2, 3, 4].map((w) => (
                      <th
                        key={`${m.label}-W${w}`}
                        className={`w-10 py-1 text-center ${
                          w === 4
                            ? "border-r border-slate-300"
                            : "border-r border-slate-200"
                        }`}
                      >
                        W{w}
                      </th>
                    ))
                  )}
                </tr>
              </thead>

              <tbody>
                {/* Pinned Milestones on Gate 1 */}
                {activeSection.gate_number === 1 &&
                  (
                    [
                      {
                        track: "CUSTOMER_OTS",
                        title: "CUSTOMER SCHEDULE OTS",
                        items: dmpData.customer_milestones,
                      },
                      {
                        track: "MINDA_INTERNAL",
                        title: "MINDA SCHEDULE",
                        items: dmpData.minda_milestones,
                      },
                    ] as const
                  ).map((mTrack) => (
                    <React.Fragment key={mTrack.track}>
                      <tr className="bg-amber-50/40">
                        <td
                          rowSpan={2}
                          className="sticky left-0 z-10 border-r border-b border-slate-200 bg-amber-50/80 px-2 py-2 text-center font-bold text-amber-700"
                        >
                          ★
                        </td>
                        <td
                          rowSpan={2}
                          className="sticky left-11 z-10 border-r border-b border-slate-200 bg-amber-50/80 px-3 py-2 font-extrabold text-slate-800"
                        >
                          {mTrack.title}
                        </td>
                        <td className="sticky left-[300px] z-10 border-r border-b border-dashed border-slate-200 bg-amber-50/80 px-2 py-1 text-center text-[10px] font-bold text-[#0077B3]">
                          PLAN
                        </td>
                        <td
                          rowSpan={2}
                          colSpan={2}
                          className="border-r border-b border-slate-300 px-2 py-1 text-center text-[11px] text-slate-500"
                        >
                          {
                            mTrack.items.filter((m) => m.plan_date || m.actual_date)
                              .length
                          }{" "}
                          milestones
                        </td>

                        {allWeekKeys.map((wk, idx) => {
                          const pinned = mTrack.items.filter(
                            (m) => m.plan_week?.key === wk
                          );
                          return (
                            <td
                              key={wk}
                              className={`border-b border-dashed border-slate-200 px-0.5 py-1 text-center ${
                                (idx + 1) % 4 === 0
                                  ? "border-r border-slate-300"
                                  : "border-r border-slate-200"
                              }`}
                            >
                              {pinned.map((p) => (
                                <span
                                  key={p.id}
                                  title={`${p.milestone_label} (${p.plan_date})`}
                                  className="inline-block rounded bg-amber-200 px-1 py-0.5 text-[9px] font-extrabold text-amber-950"
                                >
                                  {p.milestone_label}
                                </span>
                              ))}
                            </td>
                          );
                        })}

                        <td
                          rowSpan={2}
                          className="border-r border-b border-slate-200 px-3 py-1 text-[11px] text-slate-500"
                        >
                          Key program gates
                        </td>
                        <td
                          rowSpan={2}
                          className="border-b border-slate-200 px-2 py-1 text-center text-[10px] font-bold text-amber-800"
                        >
                          Milestone
                        </td>
                      </tr>

                      <tr className="border-b border-slate-300 bg-amber-50/40">
                        <td className="sticky left-[300px] z-10 border-r border-b border-slate-300 bg-amber-50/80 px-2 py-1 text-center text-[10px] font-bold text-[#15803D]">
                          ACTUAL
                        </td>
                        {allWeekKeys.map((wk, idx) => {
                          const pinned = mTrack.items.filter(
                            (m) => m.actual_week?.key === wk
                          );
                          return (
                            <td
                              key={wk}
                              className={`border-b border-slate-300 px-0.5 py-1 text-center ${
                                (idx + 1) % 4 === 0
                                  ? "border-r border-slate-300"
                                  : "border-r border-slate-200"
                              }`}
                            >
                              {pinned.map((p) => (
                                <span
                                  key={p.id}
                                  title={`${p.milestone_label} (${p.actual_date})`}
                                  className="inline-block rounded bg-[#16A34A] px-1 py-0.5 text-[9px] font-extrabold text-white"
                                >
                                  {p.milestone_label}
                                </span>
                              ))}
                            </td>
                          );
                        })}
                      </tr>
                    </React.Fragment>
                  ))}

                {/* Dual-Row APQP Activities */}
                {activeSection.activities.map((act) => {
                  const isNa = !act.is_applicable || act.status === "NA";
                  const planSet = new Set(act.plan_weeks.map((w) => w.key));
                  const actualSet = new Set(act.actual_weeks.map((w) => w.key));
                  const isDelayed =
                    act.is_delayed ||
                    act.status === "DELAYED" ||
                    act.status === "CLOSED_WITH_DELAY";

                  return (
                    <React.Fragment key={act.id}>
                      {/* PLAN Row */}
                      <tr
                        onClick={() => {
                          setEditingActivity(act);
                          setEditingGateStatus(activeSection.status);
                        }}
                        className="group cursor-pointer bg-white hover:bg-[#E6F5FC]/30"
                      >
                        <td
                          rowSpan={2}
                          className="sticky left-0 z-10 border-r border-b border-slate-200 bg-white px-2 py-2.5 text-center font-mono font-bold text-slate-600 group-hover:bg-[#E6F5FC]/40"
                        >
                          {act.serial_no}
                        </td>
                        <td
                          rowSpan={2}
                          className="sticky left-11 z-10 border-r border-b border-slate-200 bg-white px-3 py-2.5 group-hover:bg-[#E6F5FC]/40"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className={`font-semibold ${
                                isNa
                                  ? "text-slate-400 line-through"
                                  : "text-slate-800"
                              }`}
                            >
                              {act.activity_name}
                            </span>
                            <Edit3 className="mt-0.5 h-3 w-3 shrink-0 text-slate-300 group-hover:text-[#0095D9]" />
                          </div>
                          <div className="mt-1 flex items-center gap-1.5 text-[10px]">
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-bold text-slate-600">
                              {act.department}
                            </span>
                            <span className="font-mono text-slate-400">
                              {act.progress_pct}%
                            </span>
                            {act.is_blocker && (
                              <span className="rounded bg-[#FEE2E2] px-1.5 py-0.5 font-bold text-[#B91C1C]">
                                Blocker
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="sticky left-[300px] z-10 border-r border-b border-dashed border-slate-200 bg-white px-2 py-1 text-center text-[10px] font-bold text-[#0077B3]">
                          PLAN
                        </td>
                        <td className="border-r border-b border-dashed border-slate-200 px-2 py-1 text-center font-mono text-[11px] text-slate-600">
                          {isNa ? "N/A" : act.plan_start_date || "—"}
                        </td>
                        <td className="border-r border-b border-dashed border-slate-300 px-2 py-1 text-center font-mono text-[11px] text-slate-600">
                          {isNa ? "N/A" : act.plan_end_date || "—"}
                        </td>

                        {allWeekKeys.map((wk, idx) => {
                          const inPlan = !isNa && planSet.has(wk);
                          return (
                            <td
                              key={wk}
                              className={`border-b border-dashed border-slate-200 p-0.5 ${
                                (idx + 1) % 4 === 0
                                  ? "border-r border-slate-300"
                                  : "border-r border-slate-200"
                              }`}
                            >
                              {inPlan && (
                                <div className="h-3.5 w-full rounded-full bg-[#38BDF8]" />
                              )}
                            </td>
                          );
                        })}

                        <td
                          rowSpan={2}
                          className="border-r border-b border-slate-200 px-3 py-2 text-[11px] text-slate-600"
                        >
                          {act.remarks || "—"}
                        </td>

                        <td
                          rowSpan={2}
                          className="border-b border-slate-200 px-2 py-2 text-center"
                        >
                          {act.status === "COMPLETED" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10px] font-bold text-[#15803D]">
                              <CheckCircle2 className="h-3 w-3" />
                              Completed
                            </span>
                          ) : act.status === "CLOSED_WITH_DELAY" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                              Closed w/ Delay
                            </span>
                          ) : act.status === "DELAYED" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEE2E2] px-2.5 py-0.5 text-[10px] font-bold text-[#B91C1C]">
                              Delayed
                            </span>
                          ) : act.status === "IN_PROGRESS" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F5FC] px-2.5 py-0.5 text-[10px] font-bold text-[#0077B3]">
                              In Progress
                            </span>
                          ) : isNa ? (
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-500">
                              N/A
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                              Pending
                            </span>
                          )}
                        </td>
                      </tr>

                      {/* ACTUAL Row */}
                      <tr
                        onClick={() => {
                          setEditingActivity(act);
                          setEditingGateStatus(activeSection.status);
                        }}
                        className="cursor-pointer border-b border-slate-200 bg-slate-50/40 hover:bg-[#E6F5FC]/30"
                      >
                        <td className="sticky left-[300px] z-10 border-r border-b border-slate-200 bg-slate-50 px-2 py-1 text-center text-[10px] font-bold text-[#15803D]">
                          ACTUAL
                        </td>
                        <td className="border-r border-b border-slate-200 px-2 py-1 text-center font-mono text-[11px] text-slate-600">
                          {isNa ? "N/A" : act.actual_start_date || "—"}
                        </td>
                        <td className="border-r border-b border-slate-300 px-2 py-1 text-center font-mono text-[11px] text-slate-600">
                          {isNa ? "N/A" : act.actual_end_date || "—"}
                        </td>

                        {allWeekKeys.map((wk, idx) => {
                          const inActual = !isNa && actualSet.has(wk);
                          return (
                            <td
                              key={wk}
                              className={`border-b border-slate-200 p-0.5 ${
                                (idx + 1) % 4 === 0
                                  ? "border-r border-slate-300"
                                  : "border-r border-slate-200"
                              }`}
                            >
                              {inActual && (
                                <div
                                  className={`h-3.5 w-full rounded-full ${
                                    isDelayed ? "bg-[#E31E24]" : "bg-[#16A34A]"
                                  }`}
                                />
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* INNER TAB 2: GATE DETAILS */}
      {innerTab === "details" && activeSection && (
        <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 text-xs sm:grid-cols-3">
          <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
            <p className="font-bold text-slate-500">Gate Code &amp; Title</p>
            <p className="mt-1 font-mono font-extrabold text-[#0077B3]">
              {activeSection.gate_code}
            </p>
            <p className="mt-0.5 font-bold text-[#2B2A29]">
              {activeSection.gate_name}
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
            <p className="font-bold text-slate-500">Schedule Health</p>
            <p className="mt-1 text-sm font-extrabold text-[#2B2A29]">
              {activeSection.completed_count} / {activeSection.total_applicable}{" "}
              Completed
            </p>
            <p className="mt-0.5 text-slate-600">
              Delayed activities: <strong>{activeSection.delayed_count}</strong>
            </p>
          </div>
          <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
            <p className="font-bold text-slate-500">Quality Checksheets</p>
            <p className="mt-1 text-sm font-extrabold text-[#2B2A29]">
              Open: {activeSection.open_points} • Overdue:{" "}
              {activeSection.overdue_points}
            </p>
            <p className="mt-0.5 text-[#15803D]">
              Closed points: <strong>{activeSection.closed_points}</strong>
            </p>
          </div>
        </div>
      )}

      {/* INNER TAB 3: ACTIVITY DEPENDENCIES */}
      {innerTab === "dependencies" && activeSection && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs">
          <div className="flex items-center gap-2 font-extrabold text-[#2B2A29]">
            <GitBranch className="h-4 w-4 text-[#0095D9]" />
            Activity Predecessor Dependencies (Gate {activeSection.gate_number})
          </div>
          <div className="mt-3 divide-y divide-slate-100">
            {activeSection.activities.map((act) => (
              <div
                key={act.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <div>
                  <span className="font-mono font-bold text-slate-500">
                    #{act.serial_no}
                  </span>{" "}
                  <strong className="text-slate-800">{act.activity_name}</strong>
                </div>
                <div className="text-slate-600">
                  {act.depends_on_activity_name ? (
                    <span className="rounded bg-[#E6F5FC] px-2 py-0.5 font-semibold text-[#0077B3]">
                      Depends on: {act.depends_on_activity_name}
                    </span>
                  ) : (
                    <span className="text-slate-400">No predecessor lock</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* INNER TAB 4: DOCUMENTS */}
      {innerTab === "documents" && activeSection && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs">
          <div className="flex items-center gap-2 font-extrabold text-[#2B2A29]">
            <FileText className="h-4 w-4 text-[#0095D9]" />
            Deliverables &amp; Engineering Documents (Gate {activeSection.gate_number})
          </div>
          <div className="mt-3 divide-y divide-slate-100">
            {activeSection.activities.filter((a) => a.document_url).length === 0 ? (
              <p className="py-6 text-center text-slate-400">
                No deliverable URLs attached yet. Click any activity row to attach a DMS/document link.
              </p>
            ) : (
              activeSection.activities
                .filter((a) => a.document_url)
                .map((act) => (
                  <div
                    key={act.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div>
                      <p className="font-bold text-slate-800">{act.activity_name}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {act.document_url}
                      </p>
                    </div>
                    <a
                      href={act.document_url || "#"}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-[#0077B3] hover:bg-[#E6F5FC]"
                    >
                      Open Link
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {/* INNER TAB 5: APPROVALS */}
      {innerTab === "approvals" && activeSection && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-[#2B2A29]">
              Baseline &amp; Gate {activeSection.gate_number} Sign-Off Matrix
            </h3>
            <Link
              href={`/projects/${projectId}?tab=gates`}
              className="rounded-lg bg-[#0095D9] px-3 py-1.5 font-semibold text-white hover:bg-[#0077B3]"
            >
              Open Full Gate Approval Console
            </Link>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-[10px] font-bold text-slate-400 uppercase">
                Baseline Plan Approved By
              </p>
              <p className="mt-1 font-bold text-slate-800">
                {dmpData.dmp_plan_approved_by?.full_name || "Pending Super Admin"}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-[10px] font-bold text-slate-400 uppercase">
                Upline / Admin 1 Verified By
              </p>
              <p className="mt-1 font-bold text-slate-800">
                {activeSection.admin1_approved_by?.full_name || "Pending"}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-[10px] font-bold text-slate-400 uppercase">
                Final Admin 2 Approved By
              </p>
              <p className="mt-1 font-bold text-slate-800">
                {activeSection.admin2_approved_by?.full_name || "Pending"}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* INNER TAB 6: REMARKS & OBSERVATIONS */}
      {innerTab === "remarks" && activeSection && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs">
          <h3 className="font-extrabold text-[#2B2A29]">
            Engineering Remarks &amp; Active Blockers (Gate {activeSection.gate_number})
          </h3>
          <div className="mt-3 divide-y divide-slate-100">
            {activeSection.activities.map((act) => (
              <div key={act.id} className="py-2.5">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-800">
                    #{act.serial_no} {act.activity_name}
                  </span>
                  {act.is_blocker && (
                    <span className="rounded bg-[#FEE2E2] px-2 py-0.5 text-[10px] font-bold text-[#B91C1C]">
                      Blocker: {act.blocker_reason || "Action required"}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-slate-600">
                  {act.remarks || "No remarks logged."}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Concept 1 Bottom Summary Row: Gate Progress Donut + Open/Closed/Overdue Cards + Approvals Stepper */}
      {activeSection && (
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Bottom-Left: Gate Progress Donut Card */}
          <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-3">
            <div className="relative h-16 w-16 shrink-0">
              <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64">
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="7"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  fill="none"
                  stroke="#0095D9"
                  strokeWidth="7"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center font-mono text-xs font-extrabold text-[#2B2A29]">
                {gatePct}%
              </span>
            </div>
            <div>
              <p className="text-xs font-extrabold text-[#2B2A29]">
                Gate Progress
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {activeSection.completed_count} of{" "}
                {activeSection.total_applicable} activities completed
              </p>
            </div>
          </div>

          {/* Bottom-Center: Open / Closed / Overdue Points Cards */}
          <div className="grid grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-4">
            <div className="rounded-lg bg-[#E6F5FC]/70 p-3">
              <p className="text-[11px] font-bold text-[#0077B3]">
                Open Points
              </p>
              <p className="mt-1 font-mono text-xl font-extrabold text-[#2B2A29]">
                {activeSection.open_points}
              </p>
            </div>

            <div className="rounded-lg bg-[#DCFCE7]/70 p-3">
              <p className="text-[11px] font-bold text-[#15803D]">
                Closed Points
              </p>
              <p className="mt-1 font-mono text-xl font-extrabold text-[#2B2A29]">
                {activeSection.closed_points}
              </p>
            </div>

            <div className="rounded-lg bg-[#FEE2E2]/70 p-3">
              <p className="text-[11px] font-bold text-[#B91C1C]">
                Overdue Points
              </p>
              <p className="mt-1 font-mono text-xl font-extrabold text-[#2B2A29]">
                {activeSection.overdue_points}
              </p>
            </div>
          </div>

          {/* Bottom-Right: Approvals (Gate N) Prepared -> Verified -> Approved Stepper */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-5">
            <p className="text-xs font-extrabold text-[#2B2A29]">
              Approvals (Gate {activeSection.gate_number})
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2 text-[11px]">
              <div className="rounded-lg border border-[#86EFAC] bg-[#DCFCE7]/50 p-2.5">
                <p className="font-bold text-[#15803D]">Prepared By</p>
                <p className="mt-0.5 truncate font-semibold text-slate-800">
                  {activeSection.submitted_by?.full_name ||
                    dmpData.responsible_dsn.full_name}
                </p>
                <p className="text-[10px] text-slate-500">Design Engineer</p>
              </div>

              <div
                className={`rounded-lg border p-2.5 ${
                  activeSection.admin1_approved_by
                    ? "border-[#86EFAC] bg-[#DCFCE7]/50"
                    : "border-slate-200 bg-slate-50"
                }`}
              >
                <p className="font-bold text-slate-700">Verified By</p>
                <p className="mt-0.5 truncate font-semibold text-slate-800">
                  {activeSection.admin1_approved_by?.full_name || "Pending"}
                </p>
                <p className="text-[10px] text-slate-500">Upline / Dept Lead</p>
              </div>

              <div
                className={`rounded-lg border p-2.5 ${
                  activeSection.admin2_approved_by
                    ? "border-[#86EFAC] bg-[#DCFCE7]/50"
                    : "border-slate-200 bg-slate-50"
                }`}
              >
                <p className="font-bold text-slate-700">Approved By</p>
                <p className="mt-0.5 truncate font-semibold text-slate-800">
                  {activeSection.admin2_approved_by?.full_name || "Pending"}
                </p>
                <p className="text-[10px] text-slate-500">Project Manager</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Drawers & Modals */}
      <ActivityEditDrawer
        activity={editingActivity}
        gateStatus={editingGateStatus}
        dmpPlanStatus={dmpData.dmp_plan_status}
        responsibleDsnId={dmpData.responsible_dsn.id}
        onClose={() => setEditingActivity(null)}
        onSaved={handleDataChanged}
      />

      <AddCustomActivityModal
        isOpen={addActOpen}
        projectId={projectId}
        onClose={() => setAddActOpen(false)}
        onCreated={handleDataChanged}
      />

      <MilestonePinModal
        isOpen={milestoneModalOpen}
        projectId={projectId}
        existingMilestones={allMilestones}
        onClose={() => setMilestoneModalOpen(false)}
        onSaved={handleDataChanged}
      />

      <RevisionSnapshotModal
        isOpen={revisionModalOpen}
        projectId={projectId}
        onClose={() => setRevisionModalOpen(false)}
        onCreated={handleDataChanged}
      />
    </div>
  );
}