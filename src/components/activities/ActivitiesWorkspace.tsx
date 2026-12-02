"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ListTodo,
  UserCheck,
  CheckSquare,
  CalendarRange,
  Clock,
  AlertTriangle,
  Flag,
  CheckCircle2,
  Layers,
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Plus,
} from "lucide-react";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { ActivityEditDrawer } from "@/components/dmp/ActivityEditDrawer";
import { apiClient, parseApiError } from "@/lib/api-client";
import { downloadAuthenticatedReport } from "@/lib/download";
import { PERMISSIONS } from "@/lib/rbac";
import { useAuthStore } from "@/store/auth-store";
import type {
  DMPActivityOut,
  PaginatedActivitiesResponse,
  PaginatedProjectsResponse,
  ProjectSummaryOut,
} from "@/types/apqp";

type ActivityTabKey =
  | "all"
  | "assigned"
  | "mine"
  | "scheduler"
  | "pending"
  | "overdue"
  | "blockers";

const MONTH_NAMES = [
  "",
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function getInitials(name?: string | null): string {
  if (!name) return "—";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ""}${parts[parts.length - 1][0] || ""}`.toUpperCase();
}

function getDeptBadgeStyle(dept: string): string {
  const d = dept.toUpperCase();
  if (d === "QUALITY") return "bg-purple-100 text-purple-800";
  if (d === "ENGINEERING") return "bg-emerald-100 text-emerald-800";
  if (d === "TOOLING") return "bg-amber-100 text-amber-900";
  if (d === "MANUFACTURING") return "bg-rose-100 text-rose-800";
  return "bg-[#E6F5FC] text-[#0077B3]";
}

export function ActivitiesWorkspace() {
  const currentUser = useAuthStore((s) => s.user);

  const [activeTab, setActiveTab] = useState<ActivityTabKey>("all");
  const [projects, setProjects] = useState<ProjectSummaryOut[]>([]);
  const [dataPage, setDataPage] = useState<PaginatedActivitiesResponse | null>(
    null
  );
  const [myTasksDigest, setMyTasksDigest] = useState<DMPActivityOut[]>([]);
  const [overdueDigest, setOverdueDigest] = useState<DMPActivityOut[]>([]);
  const [blockersDigest, setBlockersDigest] = useState<DMPActivityOut[]>([]);

  // Filters & Pagination
  const [page, setPage] = useState(1);
  const [projectId, setProjectId] = useState<string>("");
  const [gateFilter, setGateFilter] = useState<string>("ALL");
  const [deptFilter, setDeptFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Timeline Month Navigator (for right-side W1-W4 Gantt panel)
  const [viewYear, setViewYear] = useState<number>(2026);
  const [viewMonth, setViewMonth] = useState<number>(11);

  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Quick Edit Drawer
  const [editingActivity, setEditingActivity] = useState<DMPActivityOut | null>(
    null
  );

  // Load Projects for filter dropdown
  useEffect(() => {
    apiClient
      .get<PaginatedProjectsResponse>("/projects", {
        params: { page: 1, page_size: 100 },
      })
      .then((res) => setProjects(res.data.items || []))
      .catch(() => setProjects([]));
  }, []);

  const loadActivities = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);

    const apiTab = activeTab === "scheduler" ? "all" : activeTab;

    try {
      const params: Record<string, string | number> = {
        page,
        page_size: 10,
        tab: apiTab,
      };
      if (projectId) params.project_id = projectId;
      if (gateFilter !== "ALL") params.gate_number = Number(gateFilter);
      if (deptFilter !== "ALL") params.department = deptFilter;
      if (statusFilter !== "ALL") params.status = statusFilter;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const [mainRes, mineRes, overdueRes, blockersRes] = await Promise.all([
        apiClient.get<PaginatedActivitiesResponse>("/activities", { params }),
        apiClient.get<PaginatedActivitiesResponse>("/activities", {
          params: { page: 1, page_size: 3, tab: "mine" },
        }),
        apiClient.get<PaginatedActivitiesResponse>("/activities", {
          params: { page: 1, page_size: 3, tab: "overdue" },
        }),
        apiClient.get<PaginatedActivitiesResponse>("/activities", {
          params: { page: 1, page_size: 3, tab: "blockers" },
        }),
      ]);

      setDataPage(mainRes.data);
      setMyTasksDigest(mineRes.data.items || []);
      setOverdueDigest(overdueRes.data.items || []);
      setBlockersDigest(blockersRes.data.items || []);

      // Snap calendar header to first activity's planned month if available
      const firstWithDate = mainRes.data.items.find((a) => a.plan_start_date);
      if (firstWithDate?.plan_start_date) {
        const [yStr, mStr] = firstWithDate.plan_start_date.split("-");
        setViewYear(Number(yStr));
        setViewMonth(Number(mStr));
      }
    } catch (err) {
      setErrorMessage(parseApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [page, activeTab, projectId, gateFilter, deptFilter, statusFilter, searchQuery]);

  useEffect(() => {
    void loadActivities();
  }, [loadActivities]);

  function stepMonth(delta: number) {
    let nextM = viewMonth + delta;
    let nextY = viewYear;
    if (nextM > 12) {
      nextM = 1;
      nextY += 1;
    } else if (nextM < 1) {
      nextM = 12;
      nextY -= 1;
    }
    setViewYear(nextY);
    setViewMonth(nextM);
  }

  async function handleExport() {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const targetProjId = projectId || projects[0]?.id;
      if (targetProjId) {
        await downloadAuthenticatedReport(
          `/reports/projects/${targetProjId}/dmp.xlsx`,
          `Activities_Schedule_${viewYear}_${viewMonth}.xlsx`
        );
      } else {
        await downloadAuthenticatedReport(
          "/reports/master-matrix.xlsx",
          "UnoMinda_APQP_Activities.xlsx"
        );
      }
    } finally {
      setIsExporting(false);
    }
  }

  const visibleWeekKeys = useMemo(
    () =>
      [1, 2, 3, 4].map(
        (w) =>
          `${String(viewYear).padStart(4, "0")}-${String(viewMonth).padStart(
            2,
            "0"
          )}-W${w}`
      ),
    [viewYear, viewMonth]
  );

  const kpis = dataPage?.kpis ?? {
    total_activities: 0,
    completed_count: 0,
    completed_pct: 0,
    in_progress_count: 0,
    in_progress_pct: 0,
    pending_count: 0,
    pending_pct: 0,
    overdue_count: 0,
    overdue_pct: 0,
    blockers_count: 0,
    blockers_pct: 0,
  };

  const items = dataPage?.items ?? [];

  const editingProject = editingActivity
    ? projects.find((p) => p.id === editingActivity.project_id)
    : undefined;

  const navTabs: Array<{
    key: ActivityTabKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { key: "all", label: "All Activities", icon: ListTodo },
    { key: "assigned", label: "Assigned Activities", icon: UserCheck },
    { key: "mine", label: "My Tasks", icon: CheckSquare },
    { key: "scheduler", label: "Activity Scheduler", icon: CalendarRange },
    { key: "pending", label: "Pending Activities", icon: Clock },
    { key: "overdue", label: "Overdue Activities", icon: AlertTriangle },
    { key: "blockers", label: "Blockers", icon: Flag },
  ];

  const kpiCards = [
    {
      label: "Total Activities",
      count: kpis.total_activities,
      pctText: "",
      icon: Layers,
      iconTone: "bg-[#E6F5FC] text-[#0095D9]",
      pctTone: "text-[#0077B3]",
      targetTab: "all" as ActivityTabKey,
    },
    {
      label: "Completed",
      count: kpis.completed_count,
      pctText: `${kpis.completed_pct}%`,
      icon: CheckCircle2,
      iconTone: "bg-[#DCFCE7] text-[#16A34A]",
      pctTone: "text-[#15803D]",
      targetTab: "all" as ActivityTabKey,
    },
    {
      label: "In Progress",
      count: kpis.in_progress_count,
      pctText: `${kpis.in_progress_pct}%`,
      icon: ListTodo,
      iconTone: "bg-[#E6F5FC] text-[#0077B3]",
      pctTone: "text-[#0077B3]",
      targetTab: "all" as ActivityTabKey,
    },
    {
      label: "Pending",
      count: kpis.pending_count,
      pctText: `${kpis.pending_pct}%`,
      icon: Clock,
      iconTone: "bg-amber-100 text-amber-700",
      pctTone: "text-amber-700",
      targetTab: "pending" as ActivityTabKey,
    },
    {
      label: "Overdue",
      count: kpis.overdue_count,
      pctText: `${kpis.overdue_pct}%`,
      icon: AlertTriangle,
      iconTone: "bg-[#FEE2E2] text-[#E31E24]",
      pctTone: "text-[#B91C1C]",
      targetTab: "overdue" as ActivityTabKey,
    },
    {
      label: "Blockers",
      count: kpis.blockers_count,
      pctText: `${kpis.blockers_pct}%`,
      icon: Flag,
      iconTone: "bg-indigo-100 text-indigo-700",
      pctTone: "text-indigo-700",
      targetTab: "blockers" as ActivityTabKey,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Concept 2 Header Banner */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 border-l-4 border-l-[#0095D9] bg-white px-5 py-4 shadow-xs sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#2B2A29]">
            Activities &amp; Tasks
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Plan, assign, track and manage project activities across gates, departments and teams.
          </p>
        </div>

        <PermissionGate permission={PERMISSIONS.DMP_WRITE}>
          <Link
            href={
              projectId
                ? `/projects/${projectId}?tab=dmp`
                : projects[0]
                ? `/projects/${projects[0].id}?tab=dmp`
                : "/projects"
            }
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#0095D9] px-4 text-xs font-semibold text-white hover:bg-[#0077B3]"
          >
            <Plus className="h-4 w-4" />
            Create Activity
          </Link>
        </PermissionGate>
      </div>

      {/* 7 Top Navigation Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-2.5 text-xs">
        {navTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setPage(1);
                setActiveTab(tab.key);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 font-bold transition ${
                isActive
                  ? "bg-[#E6F5FC] text-[#0077B3] shadow-2xs"
                  : "bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 6 KPI Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => {
                setPage(1);
                setActiveTab(card.targetTab);
              }}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-2xs transition hover:border-[#0095D9]/50"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${card.iconTone}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">
                    {card.label}
                  </p>
                  <p className="mt-0.5 font-mono text-lg font-extrabold text-[#2B2A29]">
                    {card.count.toLocaleString()}
                  </p>
                </div>
              </div>
              {card.pctText && (
                <span className={`font-mono text-xs font-extrabold ${card.pctTone}`}>
                  {card.pctText}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 text-xs">
        <div className="min-w-[200px]">
          <span className="mb-1 block text-[10px] font-bold text-slate-400 uppercase">
            Project
          </span>
          <select
            value={projectId}
            onChange={(e) => {
              setPage(1);
              setProjectId(e.target.value);
            }}
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9] focus:bg-white"
          >
            <option value="">All Programs</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.customer_name} {p.model_name} ({p.project_code})
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-[110px]">
          <span className="mb-1 block text-[10px] font-bold text-slate-400 uppercase">
            Gate
          </span>
          <select
            value={gateFilter}
            onChange={(e) => {
              setPage(1);
              setGateFilter(e.target.value);
            }}
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9] focus:bg-white"
          >
            <option value="ALL">All Gates</option>
            <option value="1">G-1</option>
            <option value="2">G-2</option>
            <option value="3">G-3</option>
            <option value="4">G-4</option>
          </select>
        </div>

        <div className="min-w-[140px]">
          <span className="mb-1 block text-[10px] font-bold text-slate-400 uppercase">
            Department
          </span>
          <select
            value={deptFilter}
            onChange={(e) => {
              setPage(1);
              setDeptFilter(e.target.value);
            }}
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9] focus:bg-white"
          >
            <option value="ALL">All Departments</option>
            <option value="DESIGN">Design</option>
            <option value="QUALITY">Quality</option>
            <option value="ENGINEERING">Engineering</option>
            <option value="TOOLING">Tooling</option>
            <option value="MANUFACTURING">Manufacturing</option>
          </select>
        </div>

        <div className="min-w-[130px]">
          <span className="mb-1 block text-[10px] font-bold text-slate-400 uppercase">
            Status
          </span>
          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9] focus:bg-white"
          >
            <option value="ALL">All Status</option>
            <option value="COMPLETED">Completed</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="NOT_STARTED">Pending</option>
            <option value="DELAYED">Overdue</option>
          </select>
        </div>

        <div className="min-w-[200px] flex-1">
          <span className="mb-1 block text-[10px] font-bold text-slate-400 uppercase">
            Search
          </span>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setPage(1);
                setSearchQuery(e.target.value);
              }}
              placeholder="Search activity by name or code..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pr-3 pl-8 text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0095D9] focus:bg-white"
            />
          </div>
        </div>

        <div className="self-end">
          <button
            type="button"
            disabled={isExporting}
            onClick={() => void handleExport()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5 text-[#0095D9]" />
            {isExporting ? "Exporting..." : "Export"}
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="rounded-xl border border-[#E31E24]/30 bg-[#FDECEC] px-4 py-3 text-xs font-medium text-[#B9151A]">
          {errorMessage}
        </div>
      )}

      {/* Concept 2 Split Main Grid: Left Activity Table + Right W1-W4 Timeline */}
      <div className="grid gap-4 xl:grid-cols-12">
        {/* Left 8 Cols: Activity Table with Progress % Bars */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs xl:col-span-8">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-600">
                  <th className="w-10 px-3 py-3 text-center">#</th>
                  <th className="px-3 py-3">Activity Name</th>
                  <th className="px-3 py-3">Department</th>
                  <th className="px-3 py-3 text-center">Owner</th>
                  <th className="px-3 py-3">Start Date</th>
                  <th className="px-3 py-3">End Date</th>
                  <th className="w-28 px-3 py-3">Progress</th>
                  <th className="px-3 py-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                      Loading activities...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                      No activities match the current filter.
                    </td>
                  </tr>
                ) : (
                  items.map((act) => {
                    const isCompleted =
                      act.status === "COMPLETED" ||
                      act.status === "CLOSED_WITH_DELAY";
                    const isDelayed =
                      act.is_delayed || act.status === "DELAYED";

                    return (
                      <tr
                        key={act.id}
                        onClick={() => setEditingActivity(act)}
                        className="cursor-pointer transition hover:bg-[#E6F5FC]/30"
                      >
                        <td className="px-3 py-3 text-center font-mono font-bold text-slate-500">
                          {act.serial_no}
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-bold text-[#2B2A29]">
                            {act.activity_name}
                          </p>
                          <p className="font-mono text-[10px] text-slate-400">
                            {act.project_code} • G-{act.gate_number}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${getDeptBadgeStyle(
                              act.department
                            )}`}
                          >
                            {act.department.charAt(0) +
                              act.department.slice(1).toLowerCase()}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span
                            title={act.owner?.full_name || "Unassigned"}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#E6F5FC] font-mono text-[10px] font-extrabold text-[#0077B3]"
                          >
                            {getInitials(act.owner?.full_name)}
                          </span>
                        </td>
                        <td className="px-3 py-3 font-mono text-[11px] text-slate-600">
                          {act.plan_start_date || "—"}
                        </td>
                        <td className="px-3 py-3 font-mono text-[11px] text-slate-600">
                          {act.plan_end_date || "—"}
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center justify-between text-[10px] font-bold text-slate-600">
                            <span>{act.progress_pct}%</span>
                          </div>
                          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${
                                isCompleted
                                  ? "bg-[#16A34A]"
                                  : isDelayed
                                  ? "bg-[#E31E24]"
                                  : "bg-[#0095D9]"
                              }`}
                              style={{ width: `${act.progress_pct}%` }}
                            />
                          </div>
                        </td>
                        <td className="px-3 py-3 text-center">
                          {isCompleted ? (
                            <span className="rounded-md bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                              Completed
                            </span>
                          ) : isDelayed ? (
                            <span className="rounded-md bg-[#FEE2E2] px-2 py-0.5 text-[10px] font-bold text-[#B91C1C]">
                              Overdue
                            </span>
                          ) : act.status === "IN_PROGRESS" ? (
                            <span className="rounded-md bg-[#E6F5FC] px-2 py-0.5 text-[10px] font-bold text-[#0077B3]">
                              In Progress
                            </span>
                          ) : (
                            <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                              Pending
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
        </div>

        {/* Right 4 Cols: Synchronized W1-W4 Timeline Panel */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs xl:col-span-4">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-2.5">
            <button
              type="button"
              onClick={() => stepMonth(-1)}
              className="rounded-md p-1 text-slate-500 hover:bg-slate-200/70"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs font-extrabold text-[#2B2A29]">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={() => stepMonth(1)}
              className="rounded-md p-1 text-slate-500 hover:bg-slate-200/70"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <table className="w-full border-collapse text-center text-[10px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 font-bold text-slate-500">
                <th className="border-r border-slate-200 py-1.5">
                  W1
                  <span className="block text-[9px] font-normal">(1–7)</span>
                </th>
                <th className="border-r border-slate-200 py-1.5">
                  W2
                  <span className="block text-[9px] font-normal">(8–14)</span>
                </th>
                <th className="border-r border-slate-200 py-1.5">
                  W3
                  <span className="block text-[9px] font-normal">(15–21)</span>
                </th>
                <th className="py-1.5">
                  W4
                  <span className="block text-[9px] font-normal">(22–31)</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((act) => {
                const planKeys = new Set(act.plan_weeks.map((w) => w.key));
                const isCompleted =
                  act.status === "COMPLETED" ||
                  act.status === "CLOSED_WITH_DELAY";
                const isDelayed = act.is_delayed || act.status === "DELAYED";

                return (
                  <tr
                    key={`tl-${act.id}`}
                    onClick={() => setEditingActivity(act)}
                    className="h-[53px] cursor-pointer hover:bg-slate-50"
                  >
                    {visibleWeekKeys.map((wk, idx) => {
                      const active = planKeys.has(wk);
                      return (
                        <td
                          key={wk}
                          className={`px-1 ${
                            idx < 3 ? "border-r border-slate-100" : ""
                          }`}
                        >
                          {active && (
                            <div
                              className={`flex h-4 items-center justify-center rounded-full text-[9px] font-bold text-white ${
                                isCompleted
                                  ? "bg-[#16A34A]"
                                  : isDelayed
                                  ? "bg-[#E31E24]"
                                  : act.status === "IN_PROGRESS"
                                  ? "bg-[#0095D9]"
                                  : "bg-slate-300"
                              }`}
                            >
                              {isCompleted && "✓"}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination Footer */}
      {dataPage && dataPage.total_pages > 1 && (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
          <span>
            Page <strong>{dataPage.page}</strong> of{" "}
            <strong>{dataPage.total_pages}</strong> ({dataPage.total} activities)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={dataPage.page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-3 font-semibold disabled:opacity-40"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={dataPage.page >= dataPage.total_pages}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-3 font-semibold disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Concept 2 Bottom 3-Card Digest: My Tasks | Overdue Activities | Blockers */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Card 1: My Tasks */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#2B2A29]">
              <UserCheck className="h-4 w-4 text-[#0095D9]" />
              My Tasks ({myTasksDigest.length})
            </span>
            <button
              type="button"
              onClick={() => setActiveTab("mine")}
              className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#0077B3] hover:underline"
            >
              View All <ArrowRight className="h-3 w-3" />
            </button>
          </div>
          <div className="mt-3 space-y-2 text-xs">
            {myTasksDigest.length === 0 ? (
              <p className="py-3 text-center text-slate-400">
                No tasks assigned to {currentUser?.full_name || "you"}.
              </p>
            ) : (
              myTasksDigest.map((t) => (
                <div
                  key={t.id}
                  onClick={() => setEditingActivity(t)}
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 hover:border-[#0095D9]/40"
                >
                  <span className="truncate font-semibold text-slate-800">
                    {t.activity_name} – {t.project_code} (G-{t.gate_number})
                  </span>
                  <span className="shrink-0 rounded bg-[#E6F5FC] px-2 py-0.5 text-[10px] font-bold text-[#0077B3]">
                    {t.status.replaceAll("_", " ")}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Card 2: Overdue Activities */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#2B2A29]">
              <Clock className="h-4 w-4 text-[#E31E24]" />
              Overdue Activities ({kpis.overdue_count})
            </span>
            <button
              type="button"
              onClick={() => setActiveTab("overdue")}
              className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#0077B3] hover:underline"
            >
              View All <ArrowRight className="h-3 w-3" />
            </button>
          </div>
          <div className="mt-3 space-y-2 text-xs">
            {overdueDigest.length === 0 ? (
              <p className="py-3 text-center text-slate-400">
                Zero overdue activities across your plant.
              </p>
            ) : (
              overdueDigest.map((t) => (
                <div
                  key={t.id}
                  onClick={() => setEditingActivity(t)}
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 hover:border-[#E31E24]/40"
                >
                  <span className="truncate font-semibold text-slate-800">
                    {t.activity_name} – {t.project_code} (G-{t.gate_number})
                  </span>
                  <span className="shrink-0 rounded bg-[#FEE2E2] px-2 py-0.5 font-mono text-[10px] font-bold text-[#B91C1C]">
                    +{t.slip_days ?? 1}d
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Card 3: Blockers */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#2B2A29]">
              <Flag className="h-4 w-4 text-indigo-600" />
              Blockers ({kpis.blockers_count})
            </span>
            <button
              type="button"
              onClick={() => setActiveTab("blockers")}
              className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#0077B3] hover:underline"
            >
              View All <ArrowRight className="h-3 w-3" />
            </button>
          </div>
          <div className="mt-3 space-y-2 text-xs">
            {blockersDigest.length === 0 ? (
              <p className="py-3 text-center text-slate-400">
                No active blockers flagged.
              </p>
            ) : (
              blockersDigest.map((t) => (
                <div
                  key={t.id}
                  onClick={() => setEditingActivity(t)}
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 hover:border-indigo-300"
                >
                  <span className="truncate font-semibold text-slate-800">
                    {t.blocker_reason || t.activity_name} – {t.project_code}
                  </span>
                  <span className="shrink-0 rounded bg-[#FEE2E2] px-2 py-0.5 text-[10px] font-bold text-[#B91C1C]">
                    High
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Inline Activity Execution & Blocker Drawer */}
      <ActivityEditDrawer
        activity={editingActivity}
        gateStatus="IN_PROGRESS"
        dmpPlanStatus={editingProject?.dmp_plan_status || "APPROVED_BASELINE"}
        responsibleDsnId={
          editingProject?.responsible_dsn.id || editingActivity?.owner?.id || ""
        }
        onClose={() => setEditingActivity(null)}
        onSaved={() => void loadActivities()}
      />
    </div>
  );
}