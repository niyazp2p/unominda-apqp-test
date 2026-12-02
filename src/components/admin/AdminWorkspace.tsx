"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Users,
  Network,
  Shield,
  PlayCircle,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { apiClient, parseApiError } from "@/lib/api-client";
import { useAuthStore } from "@/store/auth-store";
import { UserDirectoryTab } from "./UserDirectoryTab";
import { OnboardUserModal } from "./OnboardUserModal";
import { UserDetailDrawer } from "./UserDetailDrawer";
import { CftTeamsTab } from "./CftTeamsTab";
import { RolesPermissionsTab } from "./RolesPermissionsTab";
import type {
  AdminUserSummaryOut,
  OverdueSweepResponse,
  PaginatedUsersResponse,
  PermissionOut,
  RoleOut,
  TeamOut,
} from "@/types/admin";

type AdminTab = "users" | "teams" | "roles";

export function AdminWorkspace() {
  const currentUser = useAuthStore((s) => s.user);
  const [activeTab, setActiveTab] = useState<AdminTab>("users");

  // Directory Query State
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [plantFilter, setPlantFilter] = useState("ALL");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "SUSPENDED">(
    "ALL"
  );
  const [onlyResetRequests, setOnlyResetRequests] = useState(false);

  // Data State
  const [usersPage, setUsersPage] = useState<PaginatedUsersResponse | null>(null);
  const [roles, setRoles] = useState<RoleOut[]>([]);
  const [permissions, setPermissions] = useState<PermissionOut[]>([]);
  const [teams, setTeams] = useState<TeamOut[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);

  // Modals & Drawers
  const [onboardOpen, setOnboardOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [drawerInitialSection, setDrawerInitialSection] = useState<
    "overview" | "reset"
  >("overview");

  // Overdue SLA Sweep State
  const [runningSweep, setRunningSweep] = useState(false);
  const [sweepBanner, setSweepBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const params: Record<string, string | number | boolean> = {
        page,
        page_size: 15,
      };
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (plantFilter !== "ALL") params.plant_location = plantFilter;
      if (roleFilter !== "ALL") params.role_id = roleFilter;
      if (statusFilter === "ACTIVE") params.is_active = true;
      if (statusFilter === "SUSPENDED") params.is_active = false;
      if (onlyResetRequests) params.reset_requested = true;

      const { data } = await apiClient.get<PaginatedUsersResponse>(
        "/admin/users",
        { params }
      );
      setUsersPage(data);
    } catch {
      // Handled gracefully
    } finally {
      setLoadingUsers(false);
    }
  }, [
    page,
    searchQuery,
    plantFilter,
    roleFilter,
    statusFilter,
    onlyResetRequests,
  ]);

  const fetchRolesAndTeams = useCallback(async () => {
    try {
      const [rolesRes, teamsRes] = await Promise.all([
        apiClient.get<RoleOut[]>("/admin/roles"),
        apiClient.get<TeamOut[]>("/admin/teams"),
      ]);
      setRoles(rolesRes.data);
      setTeams(teamsRes.data);

      // Permissions list requires roles:manage (optional for plant admins)
      apiClient
        .get<PermissionOut[]>("/admin/permissions")
        .then((res) => setPermissions(res.data))
        .catch(() => setPermissions([]));
    } catch {
      // Handled gracefully
    }
  }, []);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    void fetchRolesAndTeams();
  }, [fetchRolesAndTeams]);

  const canRunSweep =
    currentUser?.role === "SUPER_ADMIN" || currentUser?.role === "ADMIN_1";

  async function handleRunOverdueSweep() {
    if (runningSweep) return;
    setRunningSweep(true);
    setSweepBanner(null);
    try {
      const { data } = await apiClient.post<OverdueSweepResponse>(
        "/admin/maintenance/run-overdue-sweep",
        null,
        { params: { dispatch_emails: true } }
      );
      setSweepBanner({
        type: "success",
        text: `${data.message} Triggered by ${data.triggered_by}.`,
      });
    } catch (err) {
      setSweepBanner({
        type: "error",
        text: parseApiError(err).message,
      });
    } finally {
      setRunningSweep(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 border-l-4 border-l-[#2B2A29] bg-white p-5 shadow-xs sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#2B2A29]">
            Team, Hierarchy &amp; Access Control
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Manage Uno Minda employees, reporting lines, password reset requests, and Cross-Functional Teams.
          </p>
        </div>

        {canRunSweep && (
          <button
            type="button"
            disabled={runningSweep}
            onClick={() => void handleRunOverdueSweep()}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-700 transition hover:border-[#0095D9] hover:bg-[#E6F5FC] hover:text-[#0077B3] disabled:opacity-50"
          >
            <PlayCircle className="h-4 w-4 text-[#0095D9]" />
            {runningSweep ? "Running SLA Sweep..." : "Run Overdue SLA Check"}
          </button>
        )}
      </div>

      {sweepBanner && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium ${
            sweepBanner.type === "success"
              ? "border-[#86EFAC] bg-[#DCFCE7] text-[#15803D]"
              : "border-[#E31E24]/30 bg-[#FDECEC] text-[#B9151A]"
          }`}
        >
          {sweepBanner.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{sweepBanner.text}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <TabButton
          active={activeTab === "users"}
          onClick={() => setActiveTab("users")}
          icon={<Users className="h-4 w-4" />}
          label={`Employees & Resets (${usersPage?.total ?? 0})`}
        />
        <TabButton
          active={activeTab === "teams"}
          onClick={() => setActiveTab("teams")}
          icon={<Network className="h-4 w-4" />}
          label={`CFT Teams (${teams.length})`}
        />
        <TabButton
          active={activeTab === "roles"}
          onClick={() => setActiveTab("roles")}
          icon={<Shield className="h-4 w-4" />}
          label={`Roles & Permissions (${roles.length})`}
        />
      </div>

      {/* Tab Content */}
      {activeTab === "users" && (
        <UserDirectoryTab
          usersPage={usersPage}
          roles={roles}
          isLoading={loadingUsers}
          searchQuery={searchQuery}
          onSearchChange={(q) => {
            setPage(1);
            setSearchQuery(q);
          }}
          plantFilter={plantFilter}
          onPlantFilterChange={(p) => {
            setPage(1);
            setPlantFilter(p);
          }}
          roleFilter={roleFilter}
          onRoleFilterChange={(r) => {
            setPage(1);
            setRoleFilter(r);
          }}
          statusFilter={statusFilter}
          onStatusFilterChange={(s) => {
            setPage(1);
            setStatusFilter(s);
          }}
          onlyResetRequests={onlyResetRequests}
          onToggleResetRequests={() => {
            setPage(1);
            setOnlyResetRequests((v) => !v);
          }}
          onPageChange={setPage}
          onOpenOnboardModal={() => setOnboardOpen(true)}
          onSelectUser={(emp: AdminUserSummaryOut, section = "overview") => {
            setDrawerInitialSection(section);
            setSelectedUserId(emp.id);
          }}
        />
      )}

      {activeTab === "teams" && (
        <CftTeamsTab
          teams={teams}
          users={usersPage?.items ?? []}
          onRefreshTeams={() => void fetchRolesAndTeams()}
        />
      )}

      {activeTab === "roles" && (
        <RolesPermissionsTab
          roles={roles}
          permissions={permissions}
          onRefreshRoles={() => void fetchRolesAndTeams()}
        />
      )}

      {/* Modals & Drawers */}
      <OnboardUserModal
        isOpen={onboardOpen}
        onClose={() => setOnboardOpen(false)}
        roles={roles}
        existingUsers={usersPage?.items ?? []}
        onCreated={() => void fetchUsers()}
      />

      <UserDetailDrawer
        userId={selectedUserId}
        initialSection={drawerInitialSection}
        roles={roles}
        allUsers={usersPage?.items ?? []}
        onClose={() => setSelectedUserId(null)}
        onUpdated={() => void fetchUsers()}
      />
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-xs font-semibold transition ${
        active
          ? "bg-[#0095D9] text-white shadow-2xs"
          : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}