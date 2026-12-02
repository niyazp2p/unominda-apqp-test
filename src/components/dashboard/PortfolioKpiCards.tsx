"use client";

import React from "react";
import { FolderKanban, CheckCircle2, Clock3, AlertTriangle } from "lucide-react";
import type { MasterMatrixKPIsOut, RagStatus } from "@/types/dashboard";

interface PortfolioKpiCardsProps {
  kpis: MasterMatrixKPIsOut;
  selectedRag: RagStatus | "ALL";
  onSelectRag: (rag: RagStatus | "ALL") => void;
}

export function PortfolioKpiCards({
  kpis,
  selectedRag,
  onSelectRag,
}: PortfolioKpiCardsProps) {
  const avgRating = Number(kpis.average_project_rating || 0).toFixed(1);

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* Total Programs */}
      <button
        type="button"
        onClick={() => onSelectRag("ALL")}
        className={`rounded-xl border bg-white p-4 text-left transition ${
          selectedRag === "ALL"
            ? "border-[#0095D9] ring-2 ring-[#0095D9]/15"
            : "border-slate-200 hover:border-slate-300"
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">
            Total Active Programs
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6F5FC] text-[#0095D9]">
            <FolderKanban className="h-4 w-4" />
          </span>
        </div>
        <p className="mt-2 text-2xl font-extrabold text-[#2B2A29]">
          {kpis.total_projects}
        </p>
        <p className="mt-1 text-[11px] text-slate-500">
          Average score:{" "}
          <span className="font-mono font-bold text-[#0077B3]">{avgRating}%</span>
        </p>
      </button>

      {/* Complete (Green) */}
      <button
        type="button"
        onClick={() =>
          onSelectRag(selectedRag === "GREEN" ? "ALL" : "GREEN")
        }
        className={`rounded-xl border bg-white p-4 text-left transition ${
          selectedRag === "GREEN"
            ? "border-[#16A34A] ring-2 ring-[#16A34A]/20"
            : "border-slate-200 hover:border-slate-300"
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <span className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" />
            Complete (Released)
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#16A34A]">
            <CheckCircle2 className="h-4 w-4" />
          </span>
        </div>
        <p className="mt-2 text-2xl font-extrabold text-[#15803D]">
          {kpis.rag_complete_green}
        </p>
        <p className="mt-1 text-[11px] text-slate-500">
          All 4 gates approved &amp; closed
        </p>
      </button>

      {/* In Progress (Yellow) */}
      <button
        type="button"
        onClick={() =>
          onSelectRag(selectedRag === "YELLOW" ? "ALL" : "YELLOW")
        }
        className={`rounded-xl border bg-white p-4 text-left transition ${
          selectedRag === "YELLOW"
            ? "border-[#EAB308] ring-2 ring-[#EAB308]/25"
            : "border-slate-200 hover:border-slate-300"
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <span className="h-2.5 w-2.5 rounded-full bg-[#EAB308]" />
            In Progress (On Track)
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEF9C3] text-[#A16207]">
            <Clock3 className="h-4 w-4" />
          </span>
        </div>
        <p className="mt-2 text-2xl font-extrabold text-[#A16207]">
          {kpis.rag_in_progress_yellow}
        </p>
        <p className="mt-1 text-[11px] text-slate-500">
          Running within planned dates
        </p>
      </button>

      {/* Open Issue / Delayed (Red) */}
      <button
        type="button"
        onClick={() => onSelectRag(selectedRag === "RED" ? "ALL" : "RED")}
        className={`rounded-xl border bg-white p-4 text-left transition ${
          selectedRag === "RED"
            ? "border-[#E31E24] ring-2 ring-[#E31E24]/20"
            : "border-slate-200 hover:border-slate-300"
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <span className="h-2.5 w-2.5 rounded-full bg-[#E31E24]" />
            Open Issue / Delayed
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEE2E2] text-[#E31E24]">
            <AlertTriangle className="h-4 w-4" />
          </span>
        </div>
        <p className="mt-2 text-2xl font-extrabold text-[#B91C1C]">
          {kpis.rag_open_issue_red}
        </p>
        <p className="mt-1 text-[11px] text-slate-500">
          Needs action •{" "}
          <span className="font-semibold text-[#B91C1C]">
            {kpis.total_overdue_observations} overdue
          </span>
        </p>
      </button>
    </div>
  );
}