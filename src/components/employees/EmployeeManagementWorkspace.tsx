"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Users,
  UserCircle2,
  BarChart3,
  History,
  Plus,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { OnboardUserModal } from "@/components/admin/OnboardUserModal";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { apiClient, parseApiError } from "@/lib/api-client";
import { UNO_MINDA_BRAND } from "@/lib/brand";
import { PERMISSIONS } from "@/lib/rbac";
import {
  EmployeeProfileCanvas,
  type EmployeeDetailSubTab,
} from "./EmployeeProfileCanvas";
import { EditEmployeeProfileModal } from "./EmployeeModals";
import type { AdminUserSummaryOut, RoleOut } from "@/types/admin";
import type {
  EmployeeWorkspaceResponse,
  PaginatedEmployeesResponse,
  WorkShiftOut,
} from "@/types/employee";

type TopEmployeeTab = "all" | "profiles" | "workload" | "history";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ""}${parts[parts.length - 1][0] || ""}`.toUpperCase();
}

export function EmployeeManagementWorkspace() {
  const [topTab, setTopTab] = useState<TopEmployeeTab>("all");
  const [detailSubTab, setDetailSubTab] =
    useState<EmployeeDetailSubTab>("overview");

  // Left-Pane Directory State
  const [pageData, setPageData] = useState<PaginatedEmployeesResponse | null>(
    null
  );
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [plantFilter, setPlantFilter] = useState("ALL");
  const [showFilters, setShowFilters] = useState(false);
  const [loadingList, setLoadingList] = useState(true);

  // Selected Employee Right-Pane State
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [workspace, setWorkspace] = useState<EmployeeWorkspaceResponse | null>(
    null
  );
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);

  // Supporting Dropdown Data & Modals
  const [roles, setRoles] = useState<RoleOut[]>([]);
  const [shifts, setShifts] = useState<WorkShiftOut[]>([]);
  const [onboardOpen, setOnboardOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadDirectory = useCallback(async () => {
    setLoadingList(true);
    setErrorMessage(null);
    try {
      const { data } = await apiClient.get<PaginatedEmployeesResponse>(
        "/employees",
        {
          params: {
            page,
            page_size: 8,
            search: search.trim() || undefined,
            plant_location: plantFilter !== "ALL" ? plantFilter : undefined,
          },
        }
      );
      setPageData(data);
      if (data.items.length > 0) {
        setSelectedUserId((prev) =>
          prev && data.items.some((i) => i.id === prev) ? prev : data.items[0].id
        );
      } else {
        setSelectedUserId("");
        setWorkspace(null);
      }
    } catch (err) {
      setErrorMessage(parseApiError(err).message);
    } finally {
      setLoadingList(false);
    }
  }, [page, search, plantFilter]);

  const loadWorkspace = useCallback(async (uid: string) => {
    if (!uid) return;
    setLoadingWorkspace(true);
    try {
      const { data } = await apiClient.get<EmployeeWorkspaceResponse>(
        `/employees/${uid}/workspace`
      );
      setWorkspace(data);
    } catch (err) {
      setErrorMessage(parseApiError(err).message);
    } finally {
      setLoadingWorkspace(false);
    }
  }, []);

  useEffect(() => {
    void loadDirectory();
  }, [loadDirectory]);

  useEffect(() => {
    if (selectedUserId) {
      void loadWorkspace(selectedUserId);
    }
  }, [selectedUserId, loadWorkspace]);

  useEffect(() => {
    Promise.all([
      apiClient
        .get<RoleOut[]>("/admin/roles")
        .then((r) => setRoles(r.data))
        .catch(() => setRoles([])),
      apiClient
        .get<WorkShiftOut[]>("/employees/shifts")
        .then((r) => setShifts(r.data))
        .catch(() => setShifts([])),
    ]);
  }, []);

  function handleSelectTopTab(tab: TopEmployeeTab) {
    setTopTab(tab);
    if (tab === "workload") setDetailSubTab("workload");
    else if (tab === "history") setDetailSubTab("history");
    else setDetailSubTab("overview");
  }

  const items = pageData?.items ?? [];
  const startIdx = pageData && pageData.total > 0 ? (pageData.page - 1) * 8 + 1 : 0;
  const endIdx = pageData ? Math.min(pageData.total, pageData.page * 8) : 0;

  // Map EmployeeListItemOut to AdminUserSummaryOut for OnboardUserModal upline dropdown
const managerSummaries: AdminUserSummaryOut[] = items.map((i) => ({
    id: i.id,
    employee_id: i.employee_id,
    email: i.email,
    full_name: i.full_name,
    plant_location: i.plant_location,
    department: i.department,
    role_id: roles.find((r) => r.name === i.role_name)?.id ?? "",
    role_name: i.role_name,
    is_active: i.is_active,
    is_deleted: false,
    reset_requested: false,
    must_change_password: false,
    created_at: "",
  }));

  const topTabs: Array<{
    key: TopEmployeeTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { key: "all", label: "All Employees", icon: Users },
    { key: "profiles", label: "Employee Profiles", icon: UserCircle2 },
    { key: "workload", label: "Workload Tracking", icon: BarChart3 },
    { key: "history", label: "Employee Work History", icon: History },
  ];

  return (
    <div className="space-y-4">
      {/* Top Header Strip */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#2B2A29]">
            Employee Management
          </h1>
          <p className="text-xs text-slate-500">
            Manage employee details, workload, performance and project assignments.
          </p>
        </div>

        <PermissionGate permission={PERMISSIONS.USERS_MANAGE}>
          <button
            type="button"
            onClick={() => setOnboardOpen(true)}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#0095D9] px-4 text-xs font-semibold text-white shadow-2xs hover:bg-[#0077B3]"
          >
            <Plus className="h-4 w-4" />
            Add Employee
          </button>
        </PermissionGate>
      </div>

      {/* 4 Primary Mode Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        {topTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = topTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleSelectTopTab(tab.key)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                isActive
                  ? "bg-white text-[#0095D9] shadow-2xs ring-1 ring-slate-200"
                  : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {errorMessage && (
        <div className="rounded-xl border border-[#E31E24]/30 bg-[#FDECEC] px-4 py-3 text-xs font-medium text-[#B9151A]">
          {errorMessage}
        </div>
      )}

      {/* Main Split-Pane Layout (Left Master List + Right Detail Workspace) */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* LEFT PANE: Employees (N) Master List */}
        <aside className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs lg:col-span-4 xl:col-span-3">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#2B2A29]">
                Employees ({pageData?.total ?? 0})
              </h2>
              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                className={`rounded-lg border p-1.5 transition ${
                  showFilters || plantFilter !== "ALL"
                    ? "border-[#0095D9] bg-[#E6F5FC] text-[#0077B3]"
                    : "border-slate-200 text-slate-500 hover:bg-slate-50"
                }`}
                title="Filter by Plant"
              >
                <Filter className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Search Input */}
            <div className="relative mt-2.5">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
                placeholder="Search employee by name, ID..."
                className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pr-2.5 pl-8 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0095D9] focus:bg-white"
              />
            </div>

            {showFilters && (
              <div className="mt-2">
                <select
                  value={plantFilter}
                  onChange={(e) => {
                    setPage(1);
                    setPlantFilter(e.target.value);
                  }}
                  className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 outline-none"
                >
                  {UNO_MINDA_BRAND.plants.map((p) => (
                    <option key={p.code} value={p.code}>
                      Plant: {p.code}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Employee Cards List */}
            <div className="mt-3 space-y-1.5">
              {loadingList ? (
                <div className="space-y-2 py-2">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="h-12 animate-pulse rounded-lg bg-slate-100"
                    />
                  ))}
                </div>
              ) : items.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">
                  No matching employees.
                </p>
              ) : (
                items.map((emp) => {
                  const isSelected = emp.id === selectedUserId;
                  return (
                    <button
                      key={emp.id}
                      type="button"
                      onClick={() => setSelectedUserId(emp.id)}
                      className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left transition ${
                        isSelected
                          ? "bg-[#E6F5FC] ring-1 ring-[#0095D9]/40"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                            isSelected
                              ? "bg-[#0095D9] text-white"
                              : "bg-slate-200/80 text-slate-700"
                          }`}
                        >
                          {getInitials(emp.full_name)}
                        </span>

                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#2B2A29]">
                            {emp.full_name}
                          </p>
                          <p className="truncate font-mono text-[10px] text-slate-500">
                            {emp.employee_id}
                            {emp.department ? ` | ${emp.department}` : ""}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${
                          emp.is_active ? "bg-[#16A34A]" : "bg-slate-300"
                        }`}
                      />
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Left-Pane Footer Pagination (1–8 of 142) */}
          {pageData && pageData.total > 0 && (
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
              <span>
                {startIdx}–{endIdx} of {pageData.total}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={pageData.page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-md border border-slate-200 p-1 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={pageData.page >= pageData.total_pages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-md border border-slate-200 p-1 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </aside>

        {/* RIGHT PANE: Selected Employee Workspace */}
        <section className="lg:col-span-8 xl:col-span-9">
          {loadingWorkspace && !workspace ? (
            <div className="h-[540px] animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
          ) : workspace ? (
            <EmployeeProfileCanvas
              workspace={workspace}
              activeSubTab={detailSubTab}
              onChangeSubTab={setDetailSubTab}
              onOpenEditModal={() => setEditModalOpen(true)}
              onRefreshWorkspace={() => void loadWorkspace(workspace.id)}
            />
          ) : (
            <div className="flex h-96 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white text-xs text-slate-500">
              Select an employee from the left directory to view profile and workload.
            </div>
          )}
        </section>
      </div>

      {/* Modals */}
      <OnboardUserModal
        isOpen={onboardOpen}
        roles={roles}
        existingUsers={managerSummaries}
        onClose={() => setOnboardOpen(false)}
        onCreated={() => void loadDirectory()}
      />

      <EditEmployeeProfileModal
        isOpen={editModalOpen}
        workspace={workspace}
        shifts={shifts}
        managers={items}
        onClose={() => setEditModalOpen(false)}
        onSaved={() => {
          void loadDirectory();
          if (workspace) void loadWorkspace(workspace.id);
        }}
      />
    </div>
  );
}