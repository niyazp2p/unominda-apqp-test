"use client";

import React from "react";
import { Search, X } from "lucide-react";
import { GRADE_STYLES } from "@/lib/brand";
import type { MasterMatrixKPIsOut } from "@/types/dashboard";

interface GradeDistributionBarProps {
  kpis: MasterMatrixKPIsOut;
  selectedGrade: string;
  onSelectGrade: (grade: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}

export function GradeDistributionBar({
  kpis,
  selectedGrade,
  onSelectGrade,
  searchQuery,
  onSearchChange,
  hasActiveFilters,
  onResetFilters,
}: GradeDistributionBarProps) {
  const grades = [
    { code: "A", label: "Grade A (95%+)", count: kpis.grade_a_count },
    { code: "B", label: "Grade B (80–94%)", count: kpis.grade_b_count },
    { code: "C", label: "Grade C (50–79%)", count: kpis.grade_c_count },
    { code: "D", label: "Grade D (<50%)", count: kpis.grade_d_count },
  ];

  return (
    <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center">
      {/* Left: Grade Filter Pills + Observation Totals */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-slate-600">Project Grades:</span>

        {grades.map((g) => {
          const isSelected = selectedGrade === g.code;
          return (
            <button
              key={g.code}
              type="button"
              onClick={() => onSelectGrade(isSelected ? "ALL" : g.code)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                isSelected
                  ? "border-[#2B2A29] bg-slate-900 text-white"
                  : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span
                className={`inline-flex h-4 w-4 items-center justify-center rounded text-[10px] font-extrabold ${
                  GRADE_STYLES[g.code] || "bg-slate-500 text-white"
                }`}
              >
                {g.code}
              </span>
              <span className="hidden sm:inline">{g.label}:</span>
              <span className="font-mono font-bold">{g.count}</span>
            </button>
          );
        })}

        <span className="ml-1 hidden border-l border-slate-200 pl-3 text-xs text-slate-500 xl:inline">
          Open Points:{" "}
          <strong className="font-mono text-amber-700">
            {kpis.total_open_observations}
          </strong>{" "}
          • Overdue:{" "}
          <strong className="font-mono text-[#B91C1C]">
            {kpis.total_overdue_observations}
          </strong>
        </span>
      </div>

      {/* Right: Quick Search & Clear Filter */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search customer, model, part no, owner..."
            className="h-9 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0095D9] focus:ring-2 focus:ring-[#0095D9]/20"
          />
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </button>
        )}
      </div>
    </div>
  );
}