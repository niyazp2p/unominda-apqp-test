"use client";

import React, { useState } from "react";
import {
  Users,
  Plus,
  UserPlus,
  MapPin,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { apiClient, parseApiError } from "@/lib/api-client";
import { PERMISSIONS } from "@/lib/rbac";
import { useAuthStore } from "@/store/auth-store";
import type {
  AdminUserSummaryOut,
  TeamCreateRequest,
  TeamMemberAssignRequest,
  TeamOut,
} from "@/types/admin";

interface CftTeamsTabProps {
  teams: TeamOut[];
  users: AdminUserSummaryOut[];
  onRefreshTeams: () => void;
}

const DISCIPLINES = [
  "DESIGN",
  "QUALITY",
  "TOOLING",
  "PURCHASE",
  "MANUFACTURING",
] as const;

export function CftTeamsTab({
  teams,
  users,
  onRefreshTeams,
}: CftTeamsTabProps) {
  const currentUser = useAuthStore((s) => s.user);
  const canPickAnyPlant =
    currentUser?.role === "SUPER_ADMIN" || currentUser?.plant_location === "ALL";

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [teamName, setTeamName] = useState("");
  const [plantLocation, setPlantLocation] = useState(
    canPickAnyPlant ? "BWL" : currentUser?.plant_location || "BWL"
  );
  const [leadUserId, setLeadUserId] = useState("");
  const [description, setDescription] = useState("");
  const [creatingTeam, setCreatingTeam] = useState(false);

  // Assign Member Modal State
  const [assigningTeam, setAssigningTeam] = useState<TeamOut | null>(null);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [discipline, setDiscipline] = useState<string>("DESIGN");
  const [assigningMember, setAssigningMember] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const activeUsers = users.filter((u) => u.is_active && !u.is_deleted);
  const userNameMap = new Map(users.map((u) => [u.id, u.full_name]));

  async function handleCreateTeam(e: React.FormEvent) {
    e.preventDefault();
    if (!teamName.trim() || creatingTeam) return;

    setCreatingTeam(true);
    setFeedback(null);

    try {
      const payload: TeamCreateRequest = {
        name: teamName.trim(),
        plant_location: plantLocation,
        lead_user_id: leadUserId || null,
        description: description.trim() || null,
      };
      await apiClient.post("/admin/teams", payload);
      setTeamName("");
      setLeadUserId("");
      setDescription("");
      setShowCreateForm(false);
      setFeedback({ type: "success", text: "Cross-Functional Team created." });
      onRefreshTeams();
    } catch (err) {
      setFeedback({ type: "error", text: parseApiError(err).message });
    } finally {
      setCreatingTeam(false);
    }
  }

  async function handleAssignMember(e: React.FormEvent) {
    e.preventDefault();
    if (!assigningTeam || !selectedUserId || assigningMember) return;

    setAssigningMember(true);
    setFeedback(null);

    try {
      const payload: TeamMemberAssignRequest = {
        user_id: selectedUserId,
        discipline,
      };
      await apiClient.post(`/admin/teams/${assigningTeam.id}/members`, payload);
      setFeedback({
        type: "success",
        text: `Member assigned to ${assigningTeam.name} (${discipline}).`,
      });
      setAssigningTeam(null);
      setSelectedUserId("");
      onRefreshTeams();
    } catch (err) {
      setFeedback({ type: "error", text: parseApiError(err).message });
    } finally {
      setAssigningMember(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div>
          <h2 className="text-sm font-extrabold text-[#2B2A29]">
            Cross-Functional Teams (CFT)
          </h2>
          <p className="text-xs text-slate-500">
            Group Design, Quality, Tooling, and Purchase leads for customer APQP programs.
          </p>
        </div>

        <PermissionGate permission={PERMISSIONS.TEAMS_MANAGE}>
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0095D9] px-4 text-xs font-semibold text-white hover:bg-[#0077B3]"
          >
            <Plus className="h-4 w-4" />
            {showCreateForm ? "Close Form" : "Create CFT Team"}
          </button>
        </PermissionGate>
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

      {/* Inline Create Team Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateTeam}
          className="rounded-xl border border-[#0095D9]/30 bg-[#E6F5FC]/30 p-5 text-xs"
        >
          <h3 className="font-bold text-[#2B2A29]">New Cross-Functional Team</h3>
          <div className="mt-3 grid gap-3.5 sm:grid-cols-3">
            <div>
              <label className="block font-semibold text-slate-700">Team Name *</label>
              <input
                type="text"
                required
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="e.g. CFT-MSIL-Y43-BWL"
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Plant *</label>
              <select
                disabled={!canPickAnyPlant}
                value={plantLocation}
                onChange={(e) => setPlantLocation(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9] disabled:bg-slate-100"
              >
                <option value="BWL">BWL</option>
                <option value="GUJ">GUJ</option>
                <option value="SUK">SUK</option>
                <option value="MANESAR">MANESAR</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Team Lead</label>
              <select
                value={leadUserId}
                onChange={(e) => setLeadUserId(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-slate-800 outline-none focus:border-[#0095D9]"
              >
                <option value="">Select Team Lead (Optional)</option>
                {activeUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} ({u.employee_id})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-3">
            <label className="block font-semibold text-slate-700">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Platform scope or customer program notes..."
              className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
            />
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-4 font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creatingTeam}
              className="h-9 rounded-lg bg-[#0095D9] px-5 font-semibold text-white hover:bg-[#0077B3] disabled:opacity-50"
            >
              {creatingTeam ? "Creating..." : "Create Team"}
            </button>
          </div>
        </form>
      )}

      {/* Teams Grid */}
      {teams.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
          No Cross-Functional Teams created yet.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {teams.map((team) => (
            <div
              key={team.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-[#2B2A29]">
                    {team.name}
                  </h3>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[#E6F5FC] px-2 py-0.5 text-[11px] font-bold text-[#0077B3]">
                    <MapPin className="h-3 w-3" />
                    {team.plant_location}
                  </span>
                </div>

                <p className="mt-1.5 text-xs text-slate-500">
                  {team.description || "APQP Cross-Functional Team"}
                </p>

                <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Team Lead:</span>
                    <span className="font-semibold text-slate-800">
                      {team.lead_user_id
                        ? userNameMap.get(team.lead_user_id) || "Assigned Lead"
                        : "Unassigned"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Assigned Members:</span>
                    <span className="inline-flex items-center gap-1 font-mono font-bold text-slate-900">
                      <Users className="h-3.5 w-3.5 text-[#0095D9]" />
                      {team.member_count}
                    </span>
                  </div>
                </div>
              </div>

              <PermissionGate permission={PERMISSIONS.TEAMS_MANAGE}>
                <button
                  type="button"
                  onClick={() => {
                    setAssigningTeam(team);
                    setSelectedUserId(activeUsers[0]?.id || "");
                    setDiscipline("DESIGN");
                  }}
                  className="mt-4 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 transition hover:border-[#0095D9] hover:bg-[#E6F5FC] hover:text-[#0077B3]"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Assign / Update Member
                </button>
              </PermissionGate>
            </div>
          ))}
        </div>
      )}

      {/* Assign Member Modal */}
      {assigningTeam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-extrabold text-[#2B2A29]">
                Assign Member to {assigningTeam.name}
              </h3>
              <button
                type="button"
                onClick={() => setAssigningTeam(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAssignMember} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700">
                  Select Employee *
                </label>
                <select
                  required
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-slate-800 outline-none focus:border-[#0095D9]"
                >
                  {activeUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.full_name} ({u.employee_id} • {u.plant_location})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700">
                  Functional Discipline *
                </label>
                <select
                  value={discipline}
                  onChange={(e) => setDiscipline(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9]"
                >
                  {DISCIPLINES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setAssigningTeam(null)}
                  className="h-9 rounded-lg border border-slate-200 px-4 font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={assigningMember}
                  className="h-9 rounded-lg bg-[#0095D9] px-4 font-semibold text-white hover:bg-[#0077B3] disabled:opacity-50"
                >
                  {assigningMember ? "Assigning..." : "Save Assignment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}