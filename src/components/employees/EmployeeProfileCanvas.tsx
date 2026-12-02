"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Mail,
  Phone,
  MapPin,
  Calendar,
  Briefcase,
  GitBranch,
  BadgeCheck,
  Clock,
  Edit3,
  ArrowRight,
  FolderKanban,
  FileText,
  Award,
  Plus,
  ExternalLink,
} from "lucide-react";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { apiClient, parseApiError } from "@/lib/api-client";
import { GRADE_STYLES } from "@/lib/brand";
import { PERMISSIONS } from "@/lib/rbac";
import type {
  EmployeeDocumentOut,
  EmployeeWorkspaceResponse,
  PerformanceReviewOut,
} from "@/types/employee";

export type EmployeeDetailSubTab =
  | "overview"
  | "assigned"
  | "workload"
  | "history"
  | "projects"
  | "performance";

interface EmployeeProfileCanvasProps {
  workspace: EmployeeWorkspaceResponse;
  activeSubTab: EmployeeDetailSubTab;
  onChangeSubTab: (tab: EmployeeDetailSubTab) => void;
  onOpenEditModal: () => void;
  onRefreshWorkspace: () => void;
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ""}${parts[parts.length - 1][0] || ""}`.toUpperCase();
}

function formatDisplayDate(isoDate?: string | null): string {
  if (!isoDate) return "Not set";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const months = [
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
  return `${parts[2]} ${months[Number(parts[1])] || parts[1]} ${parts[0]}`;
}

export function EmployeeProfileCanvas({
  workspace,
  activeSubTab,
  onChangeSubTab,
  onOpenEditModal,
  onRefreshWorkspace,
}: EmployeeProfileCanvasProps) {
  const [documents, setDocuments] = useState<EmployeeDocumentOut[]>([]);
  const [reviews, setReviews] = useState<PerformanceReviewOut[]>([]);
  const [newDocTitle, setNewDocTitle] = useState("");
  const [newDocType, setNewDocType] = useState("OFFER_LETTER");
  const [newDocUrl, setNewDocUrl] = useState("");
  const [docBusy, setDocBusy] = useState(false);

  const [newCycle, setNewCycle] = useState("FY 2026-27 H1");
  const [newGoalTitle, setNewGoalTitle] = useState("");
  const [revBusy, setRevBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    setActionError(null);
    if (activeSubTab === "performance") {
      Promise.all([
        apiClient
          .get<EmployeeDocumentOut[]>(`/employees/${workspace.id}/documents`)
          .then((r) => setDocuments(r.data))
          .catch(() => setDocuments([])),
        apiClient
          .get<PerformanceReviewOut[]>(`/employees/${workspace.id}/performance`)
          .then((r) => setReviews(r.data))
          .catch(() => setReviews([])),
      ]);
    }
  }, [activeSubTab, workspace.id]);

  async function handleAddDocument(e: React.FormEvent) {
    e.preventDefault();
    if (!newDocTitle.trim() || !newDocUrl.trim() || docBusy) return;
    setDocBusy(true);
    setActionError(null);
    try {
      await apiClient.post(`/employees/${workspace.id}/documents`, {
        doc_type: newDocType,
        title: newDocTitle.trim(),
        file_url: newDocUrl.trim(),
      });
      setNewDocTitle("");
      setNewDocUrl("");
      const { data } = await apiClient.get<EmployeeDocumentOut[]>(
        `/employees/${workspace.id}/documents`
      );
      setDocuments(data);
    } catch (err) {
      setActionError(parseApiError(err).message);
    } finally {
      setDocBusy(false);
    }
  }

  async function handleCreateReviewCycle(e: React.FormEvent) {
    e.preventDefault();
    if (!newCycle.trim() || revBusy) return;
    setRevBusy(true);
    setActionError(null);
    try {
      await apiClient.post("/employees/performance", {
        user_id: workspace.id,
        review_cycle: newCycle.trim(),
        goals_json: newGoalTitle.trim()
          ? [{ goal: newGoalTitle.trim(), weight_pct: 100 }]
          : [],
      });
      setNewGoalTitle("");
      const { data } = await apiClient.get<PerformanceReviewOut[]>(
        `/employees/${workspace.id}/performance`
      );
      setReviews(data);
      onRefreshWorkspace();
    } catch (err) {
      setActionError(parseApiError(err).message);
    } finally {
      setRevBusy(false);
    }
  }

  const { workload, project_allocations, recent_assigned_activities, work_history } =
    workspace;

  // Donut Chart Geometry
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const donutTotal = Math.max(1, workload.total_activities);
  const slices = [
    { key: "in_progress", count: workload.in_progress_count, color: "#0095D9" },
    { key: "completed", count: workload.completed_count, color: "#16A34A" },
    { key: "pending", count: workload.pending_count, color: "#F59E0B" },
    { key: "overdue", count: workload.overdue_count, color: "#E31E24" },
  ];
  let cumulativeDash = 0;

  // Bar Chart Max Scale
  const barMax = Math.max(
    8,
    workload.completed_count,
    workload.in_progress_count,
    workload.pending_count,
    workload.overdue_count
  );
  const barItems = [
    { label: "Completed", count: workload.completed_count, color: "bg-[#16A34A]" },
    { label: "In Progress", count: workload.in_progress_count, color: "bg-[#0095D9]" },
    { label: "Pending", count: workload.pending_count, color: "bg-[#F59E0B]" },
    { label: "Overdue", count: workload.overdue_count, color: "bg-[#E31E24]" },
  ];

  const nestedTabs: Array<{ key: EmployeeDetailSubTab; label: string }> = [
    { key: "overview", label: "Overview" },
    { key: "assigned", label: "Assigned Work" },
    { key: "workload", label: "Workload" },
    { key: "history", label: "Work History" },
    { key: "projects", label: "Projects" },
    { key: "performance", label: "Performance & Docs" },
  ];

  return (
    <div className="space-y-4">
      {/* Hero Profile Header Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="flex items-start gap-4">
            {/* Large Initials Avatar */}
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#0095D9] text-xl font-extrabold text-white shadow-xs">
              {getInitials(workspace.full_name)}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-extrabold text-[#2B2A29]">
                  {workspace.full_name}
                </h2>
                <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">
                  {workspace.employee_id}
                </span>
              </div>

              <p className="mt-0.5 text-xs font-semibold text-slate-600">
                {workspace.designation || workspace.role_name.replace("_", " ")}
                {workspace.department && (
                  <span className="text-slate-400"> • {workspace.department}</span>
                )}
              </p>

              {/* Contact & Plant Row */}
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-[#0095D9]" />
                  {workspace.email}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-[#0095D9]" />
                  {workspace.phone_number || "Not provided"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#0095D9]" />
                  Plant: {workspace.plant_location}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Active Badge + Edit Profile Button */}
          <div className="flex items-center gap-2 self-start">
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                workspace.is_active
                  ? "bg-[#DCFCE7] text-[#15803D]"
                  : "bg-[#FEE2E2] text-[#B91C1C]"
              }`}
            >
              {workspace.is_active ? "Active" : "Suspended"}
            </span>

            <PermissionGate permission={PERMISSIONS.USERS_MANAGE}>
              <button
                type="button"
                onClick={onOpenEditModal}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-[#0095D9] hover:text-[#0077B3]"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit Profile
              </button>
            </PermissionGate>
          </div>
        </div>

        {/* 6 Metadata Tiles */}
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3 lg:grid-cols-6">
          <MetaTile
            icon={Calendar}
            label="Joining Date"
            value={formatDisplayDate(workspace.joining_date)}
          />
          <MetaTile
            icon={Briefcase}
            label="Experience"
            value={
              workspace.experience_years !== null &&
              workspace.experience_years !== undefined
                ? `${workspace.experience_years} Years`
                : "—"
            }
          />
          <MetaTile
            icon={GitBranch}
            label="Reporting To"
            value={workspace.upline_manager_name || "Top-Level"}
          />
          <MetaTile
            icon={BadgeCheck}
            label="Employment Type"
            value={
              workspace.employment_type.charAt(0) +
              workspace.employment_type.slice(1).toLowerCase()
            }
          />
          <MetaTile
            icon={MapPin}
            label="Location"
            value={workspace.work_location || `Plant ${workspace.plant_location}`}
          />
          <MetaTile
            icon={Clock}
            label="Shift"
            value={
              workspace.shift
                ? `${workspace.shift.name} (${workspace.shift.start_time}–${workspace.shift.end_time})`
                : "General Shift"
            }
          />
        </div>

        {/* 6 Nested Profile Sub-Tabs */}
        <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-slate-100 pt-3">
          {nestedTabs.map((t) => {
            const isActive = activeSubTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => onChangeSubTab(t.key)}
                className={`border-b-2 px-3 py-1.5 text-xs font-bold transition ${
                  isActive
                    ? "border-[#0095D9] text-[#0095D9]"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-Tab 1: OVERVIEW (Matches image_30ec28.jpg Middle & Bottom Widgets) */}
      {activeSubTab === "overview" && (
        <div className="space-y-4">
          {/* Middle 3 Analytics Cards */}
          <div className="grid gap-4 xl:grid-cols-3">
            {/* Card 1: Current Workload Donut */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
              <h3 className="text-xs font-extrabold text-[#2B2A29]">
                Current Workload
              </h3>

              <div className="mt-3 flex items-center gap-4">
                <div className="relative h-24 w-24 shrink-0">
                  <svg viewBox="0 0 100 100" className="-rotate-90">
                    <circle
                      cx="50"
                      cy="50"
                      r={radius}
                      fill="none"
                      stroke="#F1F5F9"
                      strokeWidth="12"
                    />
                    {workload.total_activities > 0 &&
                      slices.map((s) => {
                        if (s.count === 0) return null;
                        const dash = (s.count / donutTotal) * circumference;
                        const offset = cumulativeDash;
                        cumulativeDash += dash;
                        return (
                          <circle
                            key={s.key}
                            cx="50"
                            cy="50"
                            r={radius}
                            fill="none"
                            stroke={s.color}
                            strokeWidth="12"
                            strokeDasharray={`${dash} ${circumference}`}
                            strokeDashoffset={-offset}
                          />
                        );
                      })}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-mono text-base font-extrabold text-[#2B2A29]">
                      {workload.workload_pct}%
                    </span>
                    <span className="text-[9px] font-semibold text-slate-400">
                      {workload.total_activities} Activities
                    </span>
                  </div>
                </div>

                <div className="flex-1 space-y-1.5 text-[11px]">
                  <LegendRow
                    dot="bg-[#0095D9]"
                    label="In Progress"
                    value={workload.in_progress_count}
                  />
                  <LegendRow
                    dot="bg-[#16A34A]"
                    label="Completed"
                    value={workload.completed_count}
                  />
                  <LegendRow
                    dot="bg-[#F59E0B]"
                    label="Pending"
                    value={workload.pending_count}
                  />
                  <LegendRow
                    dot="bg-[#E31E24]"
                    label="Overdue"
                    value={workload.overdue_count}
                  />
                </div>
              </div>
            </div>

            {/* Card 2: Project Allocation Bars */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
              <h3 className="text-xs font-extrabold text-[#2B2A29]">
                Project Allocation
              </h3>

              <div className="mt-3 flex items-center gap-4">
                <div className="w-20 shrink-0 border-r border-slate-100 pr-3">
                  <p className="font-mono text-2xl font-extrabold text-[#2B2A29]">
                    {workspace.active_projects_count}
                  </p>
                  <p className="text-[11px] leading-tight text-slate-500">
                    Active Projects
                  </p>
                </div>

                <div className="flex-1 space-y-2 text-[11px]">
                  {project_allocations.length === 0 ? (
                    <p className="text-slate-400">No projects assigned yet.</p>
                  ) : (
                    project_allocations.slice(0, 4).map((pa) => (
                      <div key={pa.project_id} className="flex items-center gap-2">
                        <Link
                          href={`/projects/${pa.project_id}`}
                          className="w-20 shrink-0 truncate font-mono font-bold text-slate-700 hover:text-[#0095D9]"
                        >
                          {pa.project_code}
                        </Link>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#0095D9]"
                            style={{ width: `${Math.min(100, pa.allocation_pct)}%` }}
                          />
                        </div>
                        <span className="w-8 text-right font-mono font-bold text-slate-700">
                          {pa.allocation_pct}%
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Card 3: Activity Status Bar Chart */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
              <h3 className="text-xs font-extrabold text-[#2B2A29]">
                Activity Status
              </h3>

              <div className="mt-3 flex h-28 items-end justify-around gap-3 border-b border-slate-200 px-2 pt-3">
                {barItems.map((b) => {
                  const heightPct = Math.round((b.count / barMax) * 100);
                  return (
                    <div
                      key={b.label}
                      className="flex flex-1 flex-col items-center gap-1"
                    >
                      <span className="font-mono text-[10px] font-bold text-slate-700">
                        {b.count}
                      </span>
                      <div className="flex h-16 w-full max-w-[28px] items-end rounded-t-xs bg-slate-100">
                        <div
                          className={`w-full rounded-t-xs transition-all ${b.color}`}
                          style={{ height: `${Math.max(4, heightPct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-1.5 flex justify-around text-[10px] font-semibold text-slate-500">
                {barItems.map((b) => (
                  <span key={b.label}>{b.label}</span>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom 2 Split Tables: Recent Assigned Activities + Work History */}
          <div className="grid gap-4 xl:grid-cols-2">
            {/* Left Table: Recent Assigned Activities */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <h3 className="text-xs font-extrabold text-[#2B2A29]">
                  Recent Assigned Activities
                </h3>
                <button
                  type="button"
                  onClick={() => onChangeSubTab("assigned")}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0095D9] hover:text-[#0077B3]"
                >
                  View All
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[11px]">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                      <th className="px-3.5 py-2">Activity</th>
                      <th className="px-3 py-2">Project (Gate)</th>
                      <th className="px-3 py-2">Due Date</th>
                      <th className="px-3.5 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recent_assigned_activities.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-4 py-6 text-center text-slate-400"
                        >
                          No assigned activities yet.
                        </td>
                      </tr>
                    ) : (
                      recent_assigned_activities.slice(0, 5).map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/70">
                          <td className="max-w-[170px] truncate px-3.5 py-2 font-semibold text-slate-800">
                            {item.title}
                          </td>
                          <td className="px-3 py-2 font-mono text-slate-600">
                            <Link
                              href={`/projects/${item.project_id}`}
                              className="hover:text-[#0095D9]"
                            >
                              {item.gate_label}
                            </Link>
                          </td>
                          <td className="px-3 py-2 text-slate-600">
                            {formatDisplayDate(item.due_date)}
                          </td>
                          <td className="px-3.5 py-2">
                            <ActivityStatusPill status={item.status} />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right Table: Work History */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <h3 className="text-xs font-extrabold text-[#2B2A29]">
                  Work History
                </h3>
                <button
                  type="button"
                  onClick={() => onChangeSubTab("history")}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0095D9] hover:text-[#0077B3]"
                >
                  View All
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[11px]">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                      <th className="px-3.5 py-2">Date</th>
                      <th className="px-3 py-2">Activity / Update</th>
                      <th className="px-3.5 py-2">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {work_history.length === 0 ? (
                      <tr>
                        <td
                          colSpan={3}
                          className="px-4 py-6 text-center text-slate-400"
                        >
                          No recent work updates recorded.
                        </td>
                      </tr>
                    ) : (
                      work_history.slice(0, 5).map((entry) => (
                        <tr key={entry.id} className="hover:bg-slate-50/70">
                          <td className="whitespace-nowrap px-3.5 py-2 font-mono text-slate-500">
                            {formatDisplayDate(entry.event_date)}
                          </td>
                          <td className="px-3 py-2 font-semibold text-slate-800">
                            {entry.activity_title}
                          </td>
                          <td className="max-w-[180px] truncate px-3.5 py-2 text-slate-500">
                            {entry.remarks}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sub-Tab 2: ASSIGNED WORK */}
      {activeSubTab === "assigned" && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
          <div className="border-b border-slate-100 px-5 py-3.5">
            <h3 className="text-xs font-extrabold text-[#2B2A29]">
              All Assigned DMP Activities, Tickets &amp; Requirement Reviews (
              {recent_assigned_activities.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-600">
                  <th className="px-4 py-2.5">Source</th>
                  <th className="px-4 py-2.5">Deliverable / Ticket</th>
                  <th className="px-4 py-2.5">Project &amp; Gate</th>
                  <th className="px-4 py-2.5">Due Date</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recent_assigned_activities.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-mono text-[10px] font-bold text-slate-500">
                      {item.source_type.replace("_", " ")}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-slate-800">
                      {item.title}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-600">
                      <Link
                        href={`/projects/${item.project_id}`}
                        className="inline-flex items-center gap-1 text-[#0077B3] hover:underline"
                      >
                        {item.gate_label}
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {formatDisplayDate(item.due_date)}
                    </td>
                    <td className="px-4 py-2.5">
                      <ActivityStatusPill status={item.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-Tab 3: WORKLOAD */}
      {activeSubTab === "workload" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-bold text-slate-500">Capacity Utilization</p>
            <p className="mt-1 font-mono text-3xl font-extrabold text-[#0095D9]">
              {workload.workload_pct}%
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              Based on {workload.in_progress_count + workload.pending_count + workload.overdue_count} active items
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-bold text-slate-500">In Progress</p>
            <p className="mt-1 font-mono text-3xl font-extrabold text-[#2B2A29]">
              {workload.in_progress_count}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-bold text-slate-500">Completed</p>
            <p className="mt-1 font-mono text-3xl font-extrabold text-[#16A34A]">
              {workload.completed_count}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-bold text-slate-500">Overdue / SLA Breach</p>
            <p className="mt-1 font-mono text-3xl font-extrabold text-[#E31E24]">
              {workload.overdue_count}
            </p>
          </div>
        </div>
      )}

      {/* Sub-Tab 4: WORK HISTORY */}
      {activeSubTab === "history" && (
        <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-xs font-extrabold text-[#2B2A29]">
            Chronological Work &amp; Audit Timeline
          </h3>
          {work_history.length === 0 ? (
            <p className="text-xs text-slate-400">No history events recorded.</p>
          ) : (
            work_history.map((h) => (
              <div
                key={h.id}
                className="flex items-start justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-xs"
              >
                <div>
                  <p className="font-bold text-slate-800">{h.activity_title}</p>
                  <p className="mt-0.5 text-slate-600">{h.remarks}</p>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-slate-400">
                  {formatDisplayDate(h.event_date)}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {/* Sub-Tab 5: PROJECTS */}
      {activeSubTab === "projects" && (
        <div className="grid gap-3.5 sm:grid-cols-2">
          {project_allocations.length === 0 ? (
            <div className="col-span-2 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
              No projects assigned to this employee.
            </div>
          ) : (
            project_allocations.map((pa) => {
              const gradeClass =
                GRADE_STYLES[pa.project_grade] || "bg-slate-600 text-white";
              return (
                <Link
                  key={pa.project_id}
                  href={`/projects/${pa.project_id}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-[#0095D9]"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <FolderKanban className="h-4 w-4 text-[#0095D9]" />
                      <span className="font-mono text-xs font-extrabold text-[#0077B3]">
                        {pa.project_code}
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                        {pa.role_in_project}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-extrabold text-[#2B2A29]">
                      {pa.customer_name} — {pa.model_name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Plant {pa.plant_location} • Gate {pa.current_gate_number} •{" "}
                      {pa.allocation_pct}% Complete
                    </p>
                  </div>
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-lg text-sm font-extrabold ${gradeClass}`}
                  >
                    {pa.project_grade}
                  </span>
                </Link>
              );
            })
          )}
        </div>
      )}

      {/* Sub-Tab 6: PERFORMANCE & DOCUMENTS */}
      {activeSubTab === "performance" && (
        <div className="space-y-4">
          {actionError && (
            <div className="rounded-lg border border-[#E31E24]/30 bg-[#FDECEC] px-3.5 py-2 text-xs text-[#B9151A]">
              {actionError}
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            {/* Employee Documents */}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#2B2A29]">
                <FileText className="h-4 w-4 text-[#0095D9]" />
                Onboarding &amp; Compliance Documents
              </div>

              <PermissionGate permission={PERMISSIONS.USERS_MANAGE}>
                <form
                  onSubmit={handleAddDocument}
                  className="mt-3 grid gap-2 rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs sm:grid-cols-3"
                >
                  <select
                    value={newDocType}
                    onChange={(e) => setNewDocType(e.target.value)}
                    className="h-8 rounded-md border border-slate-300 bg-white px-2 outline-none"
                  >
                    <option value="OFFER_LETTER">Offer Letter</option>
                    <option value="ID_PROOF">ID Proof</option>
                    <option value="QUALIFICATION">Qualification</option>
                    <option value="NDA">NDA</option>
                    <option value="APPRAISAL">Appraisal</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={newDocTitle}
                    onChange={(e) => setNewDocTitle(e.target.value)}
                    placeholder="Document title"
                    className="h-8 rounded-md border border-slate-300 bg-white px-2.5 outline-none"
                  />
                  <div className="flex gap-1.5">
                    <input
                      type="url"
                      required
                      value={newDocUrl}
                      onChange={(e) => setNewDocUrl(e.target.value)}
                      placeholder="https://dms..."
                      className="h-8 min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2.5 outline-none"
                    />
                    <button
                      type="submit"
                      disabled={docBusy}
                      className="inline-flex h-8 items-center rounded-md bg-[#0095D9] px-2.5 font-semibold text-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </form>
              </PermissionGate>

              <div className="mt-3 space-y-2 text-xs">
                {documents.length === 0 ? (
                  <p className="text-slate-400">No documents linked yet.</p>
                ) : (
                  documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2"
                    >
                      <div>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600">
                          {doc.doc_type}
                        </span>
                        <span className="ml-2 font-semibold text-slate-800">
                          {doc.title}
                        </span>
                      </div>
                      <a
                        href={doc.file_url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-[#0095D9] hover:underline"
                      >
                        Open
                      </a>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Performance Cycles & Goals */}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#2B2A29]">
                <Award className="h-4 w-4 text-[#0095D9]" />
                Performance Cycles &amp; Goals
              </div>

              <PermissionGate permission={PERMISSIONS.USERS_MANAGE}>
                <form
                  onSubmit={handleCreateReviewCycle}
                  className="mt-3 flex flex-wrap gap-2 rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs"
                >
                  <input
                    type="text"
                    required
                    value={newCycle}
                    onChange={(e) => setNewCycle(e.target.value)}
                    placeholder="Cycle (e.g. FY 2026-27 H1)"
                    className="h-8 w-36 rounded-md border border-slate-300 bg-white px-2.5 outline-none"
                  />
                  <input
                    type="text"
                    value={newGoalTitle}
                    onChange={(e) => setNewGoalTitle(e.target.value)}
                    placeholder="Primary APQP KPI goal..."
                    className="h-8 min-w-[160px] flex-1 rounded-md border border-slate-300 bg-white px-2.5 outline-none"
                  />
                  <button
                    type="submit"
                    disabled={revBusy}
                    className="h-8 rounded-md bg-[#0095D9] px-3 font-semibold text-white"
                  >
                    Assign
                  </button>
                </form>
              </PermissionGate>

              <div className="mt-3 space-y-2 text-xs">
                {reviews.length === 0 ? (
                  <p className="text-slate-400">No performance cycles assigned.</p>
                ) : (
                  reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-lg border border-slate-100 bg-slate-50/60 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">
                          {rev.review_cycle}
                        </span>
                        <span className="rounded bg-[#E6F5FC] px-2 py-0.5 text-[10px] font-bold text-[#0077B3]">
                          {rev.status}
                          {rev.rating ? ` • ${rev.rating}/5` : ""}
                        </span>
                      </div>
                      {rev.manager_feedback && (
                        <p className="mt-1 text-slate-600">{rev.manager_feedback}</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MetaTile({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
        <Icon className="h-3.5 w-3.5" />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold text-slate-400">{label}</p>
        <p className="truncate text-xs font-bold text-slate-800">{value}</p>
      </div>
    </div>
  );
}

function LegendRow({
  dot,
  label,
  value,
}: {
  dot: string;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-1.5">
        <span className={`h-2 w-2 rounded-full ${dot}`} />
        <span className="text-slate-600">{label}</span>
      </div>
      <span className="font-mono font-bold text-slate-800">{value}</span>
    </div>
  );
}

function ActivityStatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    "In Progress": "bg-[#E6F5FC] text-[#0077B3]",
    Pending: "bg-[#FEF3C7] text-[#B45309]",
    Completed: "bg-[#DCFCE7] text-[#15803D]",
    Overdue: "bg-[#FEE2E2] text-[#B91C1C]",
  };
  return (
    <span
      className={`inline-flex rounded-md px-2 py-0.5 text-[10px] font-bold ${
        map[status] || "bg-slate-100 text-slate-600"
      }`}
    >
      {status}
    </span>
  );
}