"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  Plus,
  FileSpreadsheet,
  FolderKanban,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { apiClient } from "@/lib/api-client";
import { GRADE_STYLES, UNO_MINDA_BRAND } from "@/lib/brand";
import { PERMISSIONS } from "@/lib/rbac";
import { useAuthStore } from "@/store/auth-store";
import { CreateProjectModal } from "./CreateProjectModal";
import { ImportDmpExcelModal } from "./ImportDmpExcelModal";
import type { PaginatedProjectsResponse } from "@/types/apqp";

export function ProjectsDirectoryWorkspace() {
  const searchParams = useSearchParams();
  const currentUser = useAuthStore((s) => s.user);
  const canSwitchPlant =
    currentUser?.role === "SUPER_ADMIN" || currentUser?.plant_location === "ALL";

  const [projectsPage, setProjectsPage] =
    useState<PaginatedProjectsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [plantFilter, setPlantFilter] = useState("ALL");
  const [gateFilter, setGateFilter] = useState("ALL");
  const [gradeFilter, setGradeFilter] = useState("ALL");

  // Modals
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  useEffect(() => {
    if (searchParams.get("create") === "1") {
      setCreateOpen(true);
    }
  }, [searchParams]);

  const fetchProjects = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: Record<string, string | number> = {
        page,
        page_size: 12,
      };
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (plantFilter !== "ALL") params.plant_location = plantFilter;
      if (gateFilter !== "ALL") params.current_gate_number = Number(gateFilter);
      if (gradeFilter !== "ALL") params.project_grade = gradeFilter;

      const { data } = await apiClient.get<PaginatedProjectsResponse>(
        "/projects",
        { params }
      );
      setProjectsPage(data);
    } catch {
      // Handled gracefully
    } finally {
      setIsLoading(false);
    }
  }, [page, searchQuery, plantFilter, gateFilter, gradeFilter]);

  useEffect(() => {
    void fetchProjects();
  }, [fetchProjects]);

  const projects = projectsPage?.items ?? [];

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 border-l-4 border-l-[#0095D9] bg-white p-5 shadow-xs sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#2B2A29]">
            APQP Programs &amp; Design Micro Plans
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Select a customer program to edit its W1–W4 DMP schedule, review SOP checksheets, or sign off stage-gates.
          </p>
        </div>

        <PermissionGate permission={PERMISSIONS.PROJECT_CREATE}>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:border-[#16A34A]/40 hover:bg-[#DCFCE7]/40 hover:text-[#15803D]"
            >
              <FileSpreadsheet className="h-4 w-4 text-[#16A34A]" />
              Import DMP .xlsx
            </button>

            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0095D9] px-4 text-xs font-semibold text-white transition hover:bg-[#0077B3]"
            >
              <Plus className="h-4 w-4" />
              New Project
            </button>
          </div>
        </PermissionGate>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setPage(1);
              setSearchQuery(e.target.value);
            }}
            placeholder="Search project code, customer, model..."
            className="h-9 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0095D9]"
          />
        </div>

        {canSwitchPlant && (
          <select
            value={plantFilter}
            onChange={(e) => {
              setPage(1);
              setPlantFilter(e.target.value);
            }}
            className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-[#0095D9]"
          >
            {UNO_MINDA_BRAND.plants.map((p) => (
              <option key={p.code} value={p.code}>
                Plant: {p.code}
              </option>
            ))}
          </select>
        )}

        <select
          value={gateFilter}
          onChange={(e) => {
            setPage(1);
            setGateFilter(e.target.value);
          }}
          className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-[#0095D9]"
        >
          <option value="ALL">All Gates (1–4)</option>
          <option value="1">Gate 1: Requirement Review</option>
          <option value="2">Gate 2: Design Review</option>
          <option value="3">Gate 3: Validation Review</option>
          <option value="4">Gate 4: Release Approval</option>
        </select>

        <select
          value={gradeFilter}
          onChange={(e) => {
            setPage(1);
            setGradeFilter(e.target.value);
          }}
          className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-[#0095D9]"
        >
          <option value="ALL">All Grades</option>
          <option value="A">Grade A</option>
          <option value="B">Grade B</option>
          <option value="C">Grade C</option>
          <option value="D">Grade D</option>
        </select>
      </div>

      {/* Program Cards Grid */}
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-48 animate-pulse rounded-xl border border-slate-200 bg-slate-50"
            />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <FolderKanban className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm font-bold text-slate-700">No APQP programs found</p>
          <p className="mt-1 text-xs text-slate-500">
            Create a new project or import an existing Uno Minda DMP Excel sheet to begin.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((proj) => {
            const gradeClass =
              GRADE_STYLES[proj.project_grade] || "bg-slate-600 text-white";

            return (
              <div
                key={proj.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-[#0095D9]/50"
              >
                <div>
                  {/* Top Row: Code + Dev Type + Grade */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          proj.development_type === "BTP"
                            ? "bg-[#DCFCE7] text-[#15803D]"
                            : "bg-[#E6F5FC] text-[#0077B3]"
                        }`}
                      >
                        {proj.development_type}
                      </span>
                      <span className="font-mono text-xs font-bold text-[#0077B3]">
                        {proj.project_code}
                      </span>
                    </div>

                    <span
                      title={`Rating: ${Number(proj.project_rating).toFixed(1)}%`}
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-md text-xs font-extrabold ${gradeClass}`}
                    >
                      {proj.project_grade}
                    </span>
                  </div>

                  {/* Customer & Model */}
                  <h2 className="mt-2 text-base font-extrabold text-[#2B2A29]">
                    {proj.customer_name} — {proj.model_name}
                  </h2>

                  <p className="mt-0.5 line-clamp-1 text-xs text-slate-600">
                    {proj.minda_product_names.length > 0
                      ? proj.minda_product_names.join(", ")
                      : "Product description pending"}
                  </p>

                  {proj.customer_part_numbers.length > 0 && (
                    <p className="mt-1 truncate font-mono text-[11px] text-slate-500">
                      Part: {proj.customer_part_numbers.join(", ")}
                    </p>
                  )}

                  {/* Metadata Chips */}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-bold text-slate-700">
                      Plant: {proj.plant_location}
                    </span>
                    <span className="rounded bg-[#E6F5FC] px-2 py-0.5 font-bold text-[#0077B3]">
                      Gate {proj.current_gate_number}: {proj.current_gate_name}
                    </span>
                    <span className="rounded border border-slate-200 px-2 py-0.5 font-mono font-semibold text-slate-600">
                      {Number(proj.project_rating).toFixed(1)}%
                    </span>
                  </div>
                </div>

                {/* Owner & Direct Tab Shortcuts */}
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      Owner:{" "}
                      <strong className="text-slate-700">
                        {proj.responsible_dsn.full_name}
                      </strong>
                    </span>
                    <span>Cat {proj.category}</span>
                  </div>

                  <div className="mt-3 flex items-center gap-1.5">
                    <Link
                      href={`/projects/${proj.id}?tab=dmp`}
                      className="flex-1 rounded-lg bg-[#0095D9] py-1.5 text-center text-xs font-semibold text-white transition hover:bg-[#0077B3]"
                    >
                      Open DMP
                    </Link>
                    <Link
                      href={`/projects/${proj.id}?tab=checklists`}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#0095D9] hover:text-[#0077B3]"
                    >
                      SOPs
                    </Link>
                    <Link
                      href={`/projects/${proj.id}?tab=gates`}
                      className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#0095D9] hover:text-[#0077B3]"
                    >
                      Gates
                      <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Footer */}
      {projectsPage && projectsPage.total_pages > 1 && (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
          <span>
            Page <strong>{projectsPage.page}</strong> of{" "}
            <strong>{projectsPage.total_pages}</strong> ({projectsPage.total} projects)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={projectsPage.page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-3 font-semibold hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={projectsPage.page >= projectsPage.total_pages}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-3 font-semibold hover:bg-slate-50 disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      <CreateProjectModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
      />
      <ImportDmpExcelModal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
      />
    </div>
  );
}