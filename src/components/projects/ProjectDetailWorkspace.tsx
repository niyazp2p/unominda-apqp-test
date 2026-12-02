"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  FileText,
  CalendarRange,
  ClipboardCheck,
  ShieldCheck,
  AlertCircle,
  FolderTree,
} from "lucide-react";
import { apiClient, parseApiError } from "@/lib/api-client";
import { GRADE_STYLES } from "@/lib/brand";
import { RequirementsManagementTab } from "@/components/requirements/RequirementsManagementTab";
import { DmpGanttBoard } from "@/components/dmp/DmpGanttBoard";
import { ProjectChecklistsTab } from "@/components/checklists/ProjectChecklistsTab";
import { GateControlTab } from "@/components/gates/GateControlTab";
import { ProjectCadVaultTab } from "@/components/cad/ProjectCadVaultTab";
import type { ProjectDetailResponse } from "@/types/apqp";

type WorkspaceTab = "requirements" | "dmp" | "checklists" | "gates" | "cad";

export function ProjectDetailWorkspace({ projectId }: { projectId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawTab = searchParams.get("tab");
  const activeTab: WorkspaceTab =
    rawTab === "dmp" ||
    rawTab === "checklists" ||
    rawTab === "gates" ||
    rawTab === "cad"
      ? rawTab
      : "requirements";

  const [project, setProject] = useState<ProjectDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadProject = useCallback(async () => {
    try {
      const { data } = await apiClient.get<ProjectDetailResponse>(
        `/projects/${projectId}`
      );
      setProject(data);
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(parseApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadProject();
  }, [loadProject]);

  function switchTab(tab: WorkspaceTab) {
    router.replace(`/projects/${projectId}?tab=${tab}`);
  }

  if (isLoading && !project) {
    return (
      <div className="space-y-4">
        <div className="h-32 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
        <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
      </div>
    );
  }

  if (errorMessage || !project) {
    return (
      <div className="space-y-4">
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0077B3] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Projects
        </Link>
        <div className="flex items-center gap-2 rounded-xl border border-[#E31E24]/30 bg-[#FDECEC] p-4 text-xs font-medium text-[#B9151A]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMessage || "Project not found."}</span>
        </div>
      </div>
    );
  }

  const gradeClass =
    GRADE_STYLES[project.project_grade] || "bg-slate-600 text-white";

  return (
    <div className="space-y-5">
      {/* Back Breadcrumb */}
      <div>
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0077B3]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Programs Directory
        </Link>
      </div>

      {/* Unified Project Command Header */}
      <section className="rounded-xl border border-slate-200 border-l-4 border-l-[#0095D9] bg-white p-5 shadow-xs">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                  project.development_type === "BTP"
                    ? "bg-[#DCFCE7] text-[#15803D]"
                    : "bg-[#E6F5FC] text-[#0077B3]"
                }`}
              >
                {project.development_type}
              </span>
              <span className="font-mono text-xs font-extrabold text-[#0077B3]">
                {project.project_code}
              </span>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                Plant: {project.plant_location}
              </span>
              <span className="rounded bg-[#E6F5FC] px-2 py-0.5 text-[11px] font-bold text-[#0077B3]">
                Current: Gate {project.current_gate_number} (
                {project.current_gate_name})
              </span>
            </div>

            <h1 className="mt-1.5 text-xl font-extrabold tracking-tight text-[#2B2A29] sm:text-2xl">
              {project.customer_name} — {project.model_name}
              {project.minda_product_names.length > 0 && (
                <span className="ml-2 text-base font-semibold text-slate-500">
                  ({project.minda_product_names.join(", ")})
                </span>
              )}
            </h1>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <span>
                Owner:{" "}
                <strong className="text-slate-700">
                  {project.responsible_dsn.full_name}
                </strong>
              </span>
              {project.customer_part_numbers.length > 0 && (
                <span>
                  Part No:{" "}
                  <strong className="font-mono text-slate-700">
                    {project.customer_part_numbers.join(", ")}
                  </strong>
                </span>
              )}
              {project.umkl_code && (
                <span>
                  UMKL:{" "}
                  <strong className="font-mono text-slate-700">
                    {project.umkl_code}
                  </strong>
                </span>
              )}
            </div>
          </div>

          {/* Right: Live Rating & Grade Badge */}
          <div className="flex items-center gap-3 self-start rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 lg:self-center">
            <div className="text-right">
              <p className="text-[10px] font-bold text-slate-400 uppercase">
                Project Rating
              </p>
              <p className="font-mono text-lg font-extrabold text-[#2B2A29]">
                {Number(project.project_rating).toFixed(1)}%
              </p>
            </div>
            <span
              className={`inline-flex h-11 w-11 items-center justify-center rounded-xl text-lg font-extrabold shadow-xs ${gradeClass}`}
            >
              {project.project_grade}
            </span>
          </div>
        </div>

        {/* Workspace Sub-Navigation Tabs */}
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => switchTab("requirements")}
            className={`inline-flex h-9 items-center gap-2 rounded-lg px-4 text-xs font-semibold transition ${
              activeTab === "requirements"
                ? "bg-[#0095D9] text-white shadow-2xs"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200/70"
            }`}
          >
            <FileText className="h-4 w-4" />
            Requirements Management
          </button>

          <button
            type="button"
            onClick={() => switchTab("dmp")}
            className={`inline-flex h-9 items-center gap-2 rounded-lg px-4 text-xs font-semibold transition ${
              activeTab === "dmp"
                ? "bg-[#0095D9] text-white shadow-2xs"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200/70"
            }`}
          >
            <CalendarRange className="h-4 w-4" />
            Design Micro Plan (W1–W4 Gantt)
          </button>

          <button
            type="button"
            onClick={() => switchTab("cad")}
            className={`inline-flex h-9 items-center gap-2 rounded-lg px-4 text-xs font-semibold transition ${
              activeTab === "cad"
                ? "bg-[#0095D9] text-white shadow-2xs"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200/70"
            }`}
          >
            <FolderTree className="h-4 w-4" />
            CAD &amp; Product Vault
          </button>

          <button
            type="button"
            onClick={() => switchTab("checklists")}
            className={`inline-flex h-9 items-center gap-2 rounded-lg px-4 text-xs font-semibold transition ${
              activeTab === "checklists"
                ? "bg-[#0095D9] text-white shadow-2xs"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200/70"
            }`}
          >
            <ClipboardCheck className="h-4 w-4" />
            SOP Quality Checksheets
          </button>

          <button
            type="button"
            onClick={() => switchTab("gates")}
            className={`inline-flex h-9 items-center gap-2 rounded-lg px-4 text-xs font-semibold transition ${
              activeTab === "gates"
                ? "bg-[#0095D9] text-white shadow-2xs"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200/70"
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            4-Gate Sign-Offs &amp; Certificates
          </button>
        </div>
      </section>

      {/* Active Tab Content */}
      {activeTab === "requirements" && (
        <RequirementsManagementTab
          projectId={project.id}
          partNumbers={project.customer_part_numbers}
          onProjectMutated={() => void loadProject()}
        />
      )}

      {activeTab === "dmp" && (
        <DmpGanttBoard
          projectId={project.id}
          onProjectMutated={() => void loadProject()}
        />
      )}

      {activeTab === "cad" && <ProjectCadVaultTab projectId={project.id} />}

      {activeTab === "checklists" && (
        <ProjectChecklistsTab
          projectId={project.id}
          onProjectMutated={() => void loadProject()}
        />
      )}

      {activeTab === "gates" && (
        <GateControlTab
          projectId={project.id}
          projectCode={project.project_code}
          gates={project.gates}
          currentGateNumber={project.current_gate_number}
          onProjectMutated={() => void loadProject()}
        />
      )}
    </div>
  );
}