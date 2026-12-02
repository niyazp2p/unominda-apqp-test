"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  Layers,
  FolderKanban,
  ExternalLink,
  AlertCircle,
} from "lucide-react";
import { apiClient, parseApiError } from "@/lib/api-client";
import { RequirementsManagementTab } from "./RequirementsManagementTab";
import type { PaginatedProjectsResponse, ProjectSummaryOut } from "@/types/apqp";
import type { RequirementsOverviewResponse } from "@/types/requirements";

interface PortfolioTotals {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  converted: number;
}

export function PortfolioRequirementsWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryProjectId = searchParams.get("projectId") || "";

  const [projects, setProjects] = useState<ProjectSummaryOut[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [portfolioTotals, setPortfolioTotals] = useState<PortfolioTotals>({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    converted: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadPortfolioData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const { data } = await apiClient.get<PaginatedProjectsResponse>(
        "/projects",
        { params: { page: 1, page_size: 100 } }
      );
      const items = data.items || [];
      setProjects(items);

      if (items.length > 0) {
        const chosenId =
          queryProjectId && items.some((p) => p.id === queryProjectId)
            ? queryProjectId
            : items[0].id;
        setSelectedProjectId(chosenId);

        // Aggregate KPI counts across active programs
        const overviews = await Promise.all(
          items.slice(0, 25).map((p) =>
            apiClient
              .get<RequirementsOverviewResponse>(
                `/projects/${p.id}/requirements/overview`,
                { params: { days: 30 } }
              )
              .then((res) => res.data)
              .catch(() => null)
          )
        );

        const totals = overviews.reduce<PortfolioTotals>(
          (acc, ov) => {
            if (!ov) return acc;
            acc.total += ov.kpis.total_requirements?.count ?? 0;
            acc.pending += ov.kpis.pending_review?.count ?? 0;
            acc.approved += ov.kpis.approved?.count ?? 0;
            acc.rejected += ov.kpis.rejected?.count ?? 0;
            acc.converted += ov.kpis.converted_to_projects?.count ?? 0;
            return acc;
          },
          { total: 0, pending: 0, approved: 0, rejected: 0, converted: 0 }
        );
        setPortfolioTotals(totals);
      }
    } catch (err) {
      setErrorMessage(parseApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [queryProjectId]);

  useEffect(() => {
    void loadPortfolioData();
  }, [loadPortfolioData]);

  function handleSelectProject(newId: string) {
    setSelectedProjectId(newId);
    router.replace(`/requirements?projectId=${newId}`);
  }

  const activeProject = projects.find((p) => p.id === selectedProjectId);

  const summaryStrip = [
    {
      label: "All Programs Requirements",
      value: portfolioTotals.total,
      icon: FileText,
      tone: "text-[#0095D9] bg-[#E6F5FC]",
    },
    {
      label: "Awaiting Review",
      value: portfolioTotals.pending,
      icon: Clock,
      tone: "text-amber-700 bg-amber-100",
    },
    {
      label: "Approved Specs",
      value: portfolioTotals.approved,
      icon: CheckCircle2,
      tone: "text-[#15803D] bg-[#DCFCE7]",
    },
    {
      label: "Rejected Specs",
      value: portfolioTotals.rejected,
      icon: XCircle,
      tone: "text-[#B91C1C] bg-[#FEE2E2]",
    },
    {
      label: "Converted to DMP",
      value: portfolioTotals.converted,
      icon: Layers,
      tone: "text-indigo-700 bg-indigo-100",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Top Portfolio Requirements Command Banner */}
      <section className="rounded-xl border border-slate-200 border-l-4 border-l-[#0095D9] bg-white p-5 shadow-xs">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-[#0095D9] uppercase">
              Uno Minda APQP • Initiation Governance
            </p>
            <h1 className="mt-0.5 text-xl font-extrabold tracking-tight text-[#2B2A29]">
              Requirements Management Hub
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Monitor requirement intake across all programs and manage part-level approvals before DMP execution.
            </p>
          </div>

          {/* Program Switcher */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <FolderKanban className="h-4 w-4 text-[#0095D9]" />
              <select
                value={selectedProjectId}
                onChange={(e) => handleSelectProject(e.target.value)}
                className="h-9 min-w-[270px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-[#2B2A29] outline-none focus:border-[#0095D9]"
              >
                {projects.length === 0 ? (
                  <option value="">No programs available</option>
                ) : (
                  projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.project_code} — {p.customer_name} {p.model_name} (
                      {p.plant_location})
                    </option>
                  ))
                )}
              </select>
            </div>

            {activeProject && (
              <Link
                href={`/projects/${activeProject.id}?tab=requirements`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-[#0077B3] hover:bg-[#E6F5FC]"
              >
                Open Project Workspace
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>

        {/* Cross-Program Portfolio KPI Strip */}
        <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-5">
          {summaryStrip.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex items-center gap-3 rounded-lg border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5"
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${item.tone}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">
                    {item.label}
                  </p>
                  <p className="font-mono text-lg font-extrabold text-[#2B2A29]">
                    {item.value}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {errorMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-[#E31E24]/30 bg-[#FDECEC] p-4 text-xs font-medium text-[#B9151A]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Selected Program's Full Requirements Dashboard */}
      {isLoading && !activeProject ? (
        <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
      ) : activeProject ? (
        <RequirementsManagementTab
          projectId={activeProject.id}
          partNumbers={activeProject.customer_part_numbers}
          onProjectMutated={() => void loadPortfolioData()}
        />
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-xs text-slate-500">
          No APQP projects exist yet. Create a project in{" "}
          <Link href="/projects" className="font-bold text-[#0095D9] underline">
            Projects &amp; DMP
          </Link>{" "}
          to start logging requirements.
        </div>
      )}
    </div>
  );
}