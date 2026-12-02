"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileSpreadsheet,
  Plus,
  Layers,
  CalendarRange,
  GitBranch,
  ListChecks,
} from "lucide-react";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { DmpGanttBoard } from "@/components/dmp/DmpGanttBoard";
import { apiClient } from "@/lib/api-client";
import { PERMISSIONS } from "@/lib/rbac";
import type { PaginatedProjectsResponse, ProjectSummaryOut } from "@/types/apqp";

type DmpHubMode = "all_plans" | "project_planning" | "templates" | "dependencies";

const STANDARD_DMP_TEMPLATE_ROWS = [
  { gate: "G-1", apqp: "2", name: "Customer input & legal requirement capturing", dept: "DESIGN" },
  { gate: "G-1", apqp: "3", name: "Concept finalization", dept: "DESIGN" },
  { gate: "G-1", apqp: "4", name: "Costing BOM with exploded view release", dept: "DESIGN" },
  { gate: "G-1", apqp: "5", name: "Initial control classification finalization", dept: "QUALITY" },
  { gate: "G-1", apqp: "6", name: "Benchmarking (Internal reference, competitor, collaborator)", dept: "ENGINEERING" },
  { gate: "G-1", apqp: "—", name: "Reference drawing release", dept: "DESIGN" },
  { gate: "G-2", apqp: "13", name: "Submission of Design Micro Plan to NPC", dept: "DESIGN" },
  { gate: "G-2", apqp: "14", name: "BOM / Part details release", dept: "DESIGN" },
  { gate: "G-2", apqp: "15", name: "DESIGN REVIEW 1", dept: "QUALITY" },
  { gate: "G-2", apqp: "—", name: "CAD MODELING & QFD", dept: "DESIGN" },
  { gate: "G-2", apqp: "21", name: "DRBFM / DFMEA (Product)", dept: "QUALITY" },
  { gate: "G-3", apqp: "22", name: "DVP&R (Proto / DV / PV) Plan & Execution", dept: "QUALITY" },
  { gate: "G-3", apqp: "26", name: "UPPT Trial & Validation Review", dept: "MANUFACTURING" },
  { gate: "G-4", apqp: "27", name: "HVPT Trial & Process Capability (Cpk >= 1.33)", dept: "QUALITY" },
  { gate: "G-4", apqp: "28", name: "Final PPAP Documentation & Customer Submission", dept: "QUALITY" },
  { gate: "G-4", apqp: "30", name: "SOP Readiness & Handover to Plant Production", dept: "MANUFACTURING" },
];

export function TabularDmpWorkspace() {
  const [projects, setProjects] = useState<ProjectSummaryOut[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [mode, setMode] = useState<DmpHubMode>("project_planning");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get<PaginatedProjectsResponse>("/projects", {
        params: { page: 1, page_size: 100 },
      })
      .then((res) => {
        const items = res.data.items || [];
        setProjects(items);
        if (items.length > 0) setSelectedId(items[0].id);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-5">
      {/* Concept 1 Main Page Header */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 border-l-4 border-l-[#0095D9] bg-white p-5 shadow-xs lg:flex-row lg:items-center">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#2B2A29]">
            Design Micro Plan (DMP)
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Plan, schedule and track gate-wise activities with baseline approvals and dependencies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedId}
            onChange={(e) => {
              setSelectedId(e.target.value);
              setMode("project_planning");
            }}
            className="h-9 min-w-[260px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-[#2B2A29] outline-none focus:border-[#0095D9]"
          >
            {projects.length === 0 ? (
              <option value="">No programs available</option>
            ) : (
              projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.project_code} — {p.customer_name} {p.model_name} ({p.plant_location})
                </option>
              ))
            )}
          </select>

          <PermissionGate permission={PERMISSIONS.PROJECT_CREATE}>
            <Link
              href="/projects?create=1"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0095D9] px-4 text-xs font-semibold text-white hover:bg-[#0077B3]"
            >
              <Plus className="h-4 w-4" />
              Create Micro Plan
            </Link>
          </PermissionGate>
        </div>
      </div>

      {/* Concept 1 Top Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3 text-xs">
        {(
          [
            { id: "all_plans", label: "All Micro Plans", icon: Layers },
            { id: "project_planning", label: "Project-wise Planning", icon: CalendarRange },
            { id: "templates", label: "DMP Templates", icon: ListChecks },
            { id: "dependencies", label: "Activity Dependencies", icon: GitBranch },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-bold transition ${
                active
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

      {loading ? (
        <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
      ) : mode === "all_plans" ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100 text-[11px] font-bold text-slate-700 uppercase">
                <th className="px-4 py-3">Program</th>
                <th className="px-4 py-3">Plant</th>
                <th className="px-4 py-3">Assigned Engineer</th>
                <th className="px-4 py-3">Baseline Plan Status</th>
                <th className="px-4 py-3">Active Gate</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {projects.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-[#2B2A29]">
                    <span className="font-mono text-[#0077B3]">{p.project_code}</span> —{" "}
                    {p.customer_name} {p.model_name}
                  </td>
                  <td className="px-4 py-3 font-semibold">{p.plant_location}</td>
                  <td className="px-4 py-3">{p.responsible_dsn.full_name}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        p.dmp_plan_status === "APPROVED_BASELINE"
                          ? "bg-[#DCFCE7] text-[#15803D]"
                          : p.dmp_plan_status === "PENDING_PLAN_APPROVAL"
                          ? "bg-amber-100 text-amber-900"
                          : "bg-[#E6F5FC] text-[#0077B3]"
                      }`}
                    >
                      {p.dmp_plan_status.replaceAll("_", " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono font-bold">
                    Gate {p.current_gate_number}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(p.id);
                        setMode("project_planning");
                      }}
                      className="rounded-lg bg-[#0095D9] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0077B3]"
                    >
                      Open Micro Plan
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : mode === "templates" ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-extrabold text-[#2B2A29]">
            Standard Uno Minda 4-Gate APQP DMP Template Library
          </div>
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100 text-[11px] font-bold text-slate-600 uppercase">
                <th className="px-4 py-2.5">Gate</th>
                <th className="px-4 py-2.5">APQP S.No</th>
                <th className="px-4 py-2.5">Standard Activity</th>
                <th className="px-4 py-2.5">Default Dept</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {STANDARD_DMP_TEMPLATE_ROWS.map((r, idx) => (
                <tr key={idx}>
                  <td className="px-4 py-2.5 font-mono font-bold text-[#0077B3]">
                    {r.gate}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-500">{r.apqp}</td>
                  <td className="px-4 py-2.5 font-semibold text-slate-800">{r.name}</td>
                  <td className="px-4 py-2.5">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                      {r.dept}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : selectedId ? (
        <DmpGanttBoard projectId={selectedId} />
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
          Create or import an APQP project first to view its DMP table.
        </div>
      )}
    </div>
  );
}