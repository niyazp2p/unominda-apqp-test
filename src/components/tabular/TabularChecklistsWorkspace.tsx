"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Layers,
  ClipboardList,
  CheckCircle2,
  ShieldCheck,
  Clock,
  AlertTriangle,
  Ban,
  Plus,
  X,
} from "lucide-react";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { ProjectChecklistsTab } from "@/components/checklists/ProjectChecklistsTab";
import { TabularSopsWorkspace } from "./TabularSopsWorkspace";
import { apiClient, parseApiError } from "@/lib/api-client";
import { PERMISSIONS } from "@/lib/rbac";
import type {
  GlobalChecklistsResponse,
  PaginatedProjectsResponse,
  ProjectSummaryOut,
} from "@/types/apqp";

type ChecklistHubTab = "templates" | "assigned" | "completed" | "validation";

export function TabularChecklistsWorkspace() {
  const [activeTab, setActiveTab] = useState<ChecklistHubTab>("validation");
  const [projects, setProjects] = useState<ProjectSummaryOut[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [selectedGate, setSelectedGate] = useState<number | null>(null);
  const [hubData, setHubData] = useState<GlobalChecklistsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  // + Create Template Modal State
  const [createOpen, setCreateOpen] = useState(false);
  const [newSopCode, setNewSopCode] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newGate, setNewGate] = useState(1);
  const [newCheckpointKey, setNewCheckpointKey] = useState("");
  const [newQuestionsText, setNewQuestionsText] = useState("");
  const [savingTpl, setSavingTpl] = useState(false);
  const [tplError, setTplError] = useState<string | null>(null);

  const loadHub = useCallback(async () => {
    setLoading(true);
    try {
      const [projRes, chkRes] = await Promise.all([
        apiClient.get<PaginatedProjectsResponse>("/projects", {
          params: { page: 1, page_size: 100 },
        }),
        apiClient.get<GlobalChecklistsResponse>("/checklists"),
      ]);
      const projItems = projRes.data.items || [];
      setProjects(projItems);
      if (projItems.length > 0) {
        setSelectedProjectId((prev) => prev || projItems[0].id);
      }
      setHubData(chkRes.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHub();
  }, [loadHub]);

  async function handleCreateTemplate(e: React.FormEvent) {
    e.preventDefault();
    if (savingTpl) return;
    setSavingTpl(true);
    setTplError(null);

    const lines = newQuestionsText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    try {
      await apiClient.post("/checklist-templates", {
        sop_code: newSopCode.trim().toUpperCase(),
        title: newTitle.trim(),
        gate_number: newGate,
        checkpoint_key:
          newCheckpointKey.trim().toUpperCase() ||
          newSopCode.trim().toUpperCase(),
        items: lines.map((q, idx) => ({
          item_code: String(idx + 1),
          question_text: q,
          is_mandatory: true,
        })),
      });
      setCreateOpen(false);
      setNewSopCode("");
      setNewTitle("");
      setNewCheckpointKey("");
      setNewQuestionsText("");
      await loadHub();
    } catch (err) {
      setTplError(parseApiError(err).message);
    } finally {
      setSavingTpl(false);
    }
  }

  const kpis = hubData?.kpis ?? {
    total_templates: 10,
    assigned_checklists: 0,
    completed_checklists: 0,
    open_items: 0,
    overdue_items: 0,
    na_items: 0,
  };

  const allSummaries = hubData?.items ?? [];
  const filteredSummaries = allSummaries.filter((c) => {
    if (selectedProjectId && c.project_id !== selectedProjectId) return false;
    if (selectedGate && c.gate_number !== selectedGate) return false;
    if (activeTab === "completed") {
      return c.open_count === 0 && c.overdue_count === 0 && c.closed_count > 0;
    }
    return true;
  });

  const navTabs: Array<{
    key: ChecklistHubTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { key: "templates", label: "Checklist Templates", icon: Layers },
    { key: "assigned", label: "Assigned Checklists", icon: ClipboardList },
    { key: "completed", label: "Completed Checklists", icon: CheckCircle2 },
    { key: "validation", label: "Checklist Validation", icon: ShieldCheck },
  ];

  const kpiCards = [
    {
      label: "Total Templates",
      value: kpis.total_templates,
      icon: Layers,
      tone: "bg-[#E6F5FC] text-[#0095D9]",
      onClick: () => setActiveTab("templates"),
    },
    {
      label: "Assigned Checklists",
      value: kpis.assigned_checklists,
      icon: ClipboardList,
      tone: "bg-indigo-100 text-indigo-700",
      onClick: () => setActiveTab("assigned"),
    },
    {
      label: "Completed",
      value: kpis.completed_checklists,
      icon: CheckCircle2,
      tone: "bg-[#DCFCE7] text-[#16A34A]",
      onClick: () => setActiveTab("completed"),
    },
    {
      label: "Open",
      value: kpis.open_items,
      icon: Clock,
      tone: "bg-amber-100 text-amber-700",
      onClick: () => setActiveTab("validation"),
    },
    {
      label: "Overdue",
      value: kpis.overdue_items,
      icon: AlertTriangle,
      tone: "bg-[#FEE2E2] text-[#E31E24]",
      onClick: () => setActiveTab("validation"),
    },
    {
      label: "NA",
      value: kpis.na_items,
      icon: Ban,
      tone: "bg-slate-100 text-slate-600",
      onClick: () => setActiveTab("validation"),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Concept 3 Top Header Banner */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 border-l-4 border-l-[#0095D9] bg-white px-5 py-4 shadow-xs sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#2B2A29]">
            Checklists &amp; Templates
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Manage standard SOP checksheets, assign to projects, track completion and validate across gates.
          </p>
        </div>

        <PermissionGate permission={PERMISSIONS.PROJECT_CREATE}>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#0095D9] px-4 text-xs font-semibold text-white hover:bg-[#0077B3]"
          >
            <Plus className="h-4 w-4" />
            Create Template
          </button>
        </PermissionGate>
      </div>

      {/* 4 Top Mode Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2.5 text-xs">
        {navTabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-bold transition ${
                active
                  ? "bg-[#E6F5FC] text-[#0077B3] shadow-2xs"
                  : "bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 6 KPI Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
        {kpiCards.map((c) => {
          const Icon = c.icon;
          return (
            <button
              key={c.label}
              type="button"
              onClick={c.onClick}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-2xs transition hover:border-[#0095D9]/50"
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${c.tone}`}
              >
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-semibold text-slate-500">
                  {c.label}
                </p>
                <p className="mt-0.5 font-mono text-lg font-extrabold text-[#2B2A29]">
                  {c.value}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Mode Content */}
      {activeTab === "templates" ? (
        <TabularSopsWorkspace />
      ) : activeTab === "assigned" || activeTab === "completed" ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs">
            <span className="font-extrabold text-[#2B2A29]">
              {activeTab === "completed"
                ? "Completed Checklists"
                : "Assigned Project Checklists"}{" "}
              ({filteredSummaries.length})
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="h-8 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-800"
              >
                <option value="">All Programs</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.customer_name} {p.model_name} ({p.project_code})
                  </option>
                ))}
              </select>

              <select
                value={selectedGate ?? ""}
                onChange={(e) =>
                  setSelectedGate(
                    e.target.value ? Number(e.target.value) : null
                  )
                }
                className="h-8 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-800"
              >
                <option value="">All Gates</option>
                <option value="1">G-1</option>
                <option value="2">G-2</option>
                <option value="3">G-3</option>
                <option value="4">G-4</option>
              </select>
            </div>
          </div>

          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100 text-[11px] font-bold text-slate-600 uppercase">
                <th className="px-4 py-2.5">Program</th>
                <th className="px-4 py-2.5">SOP Code</th>
                <th className="px-4 py-2.5">Gate</th>
                <th className="px-4 py-2.5">Checksheet Title</th>
                <th className="px-4 py-2.5 text-center">Progress</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSummaries.map((chk) => (
                <tr key={chk.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-[#2B2A29]">
                    <span className="font-mono text-[#0077B3]">
                      {chk.project_code}
                    </span>{" "}
                    — {chk.project_name}
                  </td>
                  <td className="px-4 py-3 font-mono font-bold text-slate-700">
                    {chk.sop_code}
                  </td>
                  <td className="px-4 py-3 font-mono font-bold">
                    G-{chk.gate_number}
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-800">
                    {chk.title}
                  </td>
                  <td className="px-4 py-3 text-center font-mono text-[11px]">
                    <span className="rounded bg-[#DCFCE7] px-1.5 py-0.5 font-bold text-[#15803D]">
                      C:{chk.closed_count}
                    </span>{" "}
                    <span className="rounded bg-[#E6F5FC] px-1.5 py-0.5 font-bold text-[#0077B3]">
                      O:{chk.open_count}
                    </span>{" "}
                    {chk.overdue_count > 0 && (
                      <span className="rounded bg-[#FEE2E2] px-1.5 py-0.5 font-bold text-[#B91C1C]">
                        OD:{chk.overdue_count}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProjectId(chk.project_id);
                        setSelectedGate(chk.gate_number);
                        setActiveTab("validation");
                      }}
                      className="rounded-lg bg-[#0095D9] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#0077B3]"
                    >
                      Validate
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          {/* Concept 3 Project & Gate Filter Bar */}
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-xs">
            <div className="min-w-[240px]">
              <span className="mb-1 block text-[10px] font-bold text-slate-400 uppercase">
                Project
              </span>
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-bold text-slate-800 outline-none focus:border-[#0095D9] focus:bg-white"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.customer_name} {p.model_name} ({p.project_code})
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-[220px]">
              <span className="mb-1 block text-[10px] font-bold text-slate-400 uppercase">
                Gate
              </span>
              <select
                value={selectedGate ?? ""}
                onChange={(e) =>
                  setSelectedGate(
                    e.target.value ? Number(e.target.value) : null
                  )
                }
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-bold text-slate-800 outline-none focus:border-[#0095D9] focus:bg-white"
              >
                <option value="">All Gates (G-1 to G-4)</option>
                <option value="1">G-1: Requirement Review</option>
                <option value="2">G-2: Design Review</option>
                <option value="3">G-3: Validation Review</option>
                <option value="4">G-4: Release Approval</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
          ) : selectedProjectId ? (
            <ProjectChecklistsTab
              projectId={selectedProjectId}
              gateFilter={selectedGate}
              onProjectMutated={() => void loadHub()}
            />
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
              Create an APQP project first to validate its Quality Checksheets.
            </div>
          )}
        </>
      )}

      {/* + Create Template Modal (Concept 3) */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-extrabold text-[#2B2A29]">
                Create Standard SOP Checklist Template
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {tplError && (
              <div className="mt-3 rounded-lg border border-[#E31E24]/30 bg-[#FDECEC] px-3 py-2 text-xs text-[#B9151A]">
                {tplError}
              </div>
            )}

            <form
              onSubmit={handleCreateTemplate}
              className="mt-4 space-y-3 text-xs"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-semibold text-slate-700">
                    SOP Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={newSopCode}
                    onChange={(e) => setNewSopCode(e.target.value)}
                    placeholder="e.g. SOP_0703_F66"
                    className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono outline-none focus:border-[#0095D9]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700">
                    Stage-Gate *
                  </label>
                  <select
                    value={newGate}
                    onChange={(e) => setNewGate(Number(e.target.value))}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9]"
                  >
                    <option value={1}>Gate 1: Requirement Review</option>
                    <option value={2}>Gate 2: Design Review</option>
                    <option value={3}>Gate 3: Validation Review</option>
                    <option value={4}>Gate 4: Release Approval</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700">
                  Checksheet Title *
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Checksheet - Tooling & Moldflow Sign-Off"
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700">
                  Matrix Checkpoint Key
                </label>
                <input
                  type="text"
                  value={newCheckpointKey}
                  onChange={(e) => setNewCheckpointKey(e.target.value)}
                  placeholder="e.g. TOOLING_MOLDFLOW_REVIEW"
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono outline-none focus:border-[#0095D9]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700">
                  Audit Questions (One question per line) *
                </label>
                <textarea
                  rows={4}
                  required
                  value={newQuestionsText}
                  onChange={(e) => setNewQuestionsText(e.target.value)}
                  placeholder={
                    "Has gate location and weld-line simulation been approved?\nAre ejection pins and cooling channels verified?"
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 outline-none focus:border-[#0095D9]"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="h-9 rounded-lg border border-slate-200 px-4 font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingTpl}
                  className="h-9 rounded-lg bg-[#0095D9] px-4 font-semibold text-white hover:bg-[#0077B3] disabled:opacity-50"
                >
                  {savingTpl ? "Creating..." : "Save Template"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}