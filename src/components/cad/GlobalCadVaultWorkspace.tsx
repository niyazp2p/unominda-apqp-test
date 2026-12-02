"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  HardDrive,
  FolderTree,
  Layers,
  Package,
  RefreshCw,
  ArrowUpRight,
  FileCode2,
} from "lucide-react";
import { ProjectCadVaultTab } from "@/components/cad/ProjectCadVaultTab";
import { apiClient, parseApiError } from "@/lib/api-client";
import { formatBytes } from "@/lib/cloudinary-upload";
import type { PaginatedProjectsResponse, ProjectSummaryOut } from "@/types/apqp";
import type { StorageAnalyticsResponse } from "@/types/cad_storgae";

export function GlobalCadVaultWorkspace() {
  const [analytics, setAnalytics] = useState<StorageAnalyticsResponse | null>(
    null
  );
  const [projects, setProjects] = useState<ProjectSummaryOut[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [plantScope, setPlantScope] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalyticsAndProjects = useCallback(
    async (refresh = false) => {
      setLoading(true);
      setError(null);
      try {
        const [analyticsRes, projectsRes] = await Promise.all([
          apiClient.get<StorageAnalyticsResponse>("/storage/analytics", {
            params: {
              plant_location: plantScope === "ALL" ? undefined : plantScope,
              refresh,
            },
          }),
          apiClient.get<PaginatedProjectsResponse>("/projects", {
            params: { page: 1, page_size: 100 },
          }),
        ]);

        setAnalytics(analyticsRes.data);
        const items = projectsRes.data.items || [];
        setProjects(items);
        setSelectedProjectId((prev) =>
          prev && items.some((p) => p.id === prev) ? prev : items[0]?.id || ""
        );
      } catch (err) {
        setError(parseApiError(err).message);
      } finally {
        setLoading(false);
      }
    },
    [plantScope]
  );

  useEffect(() => {
    void loadAnalyticsAndProjects(false);
  }, [loadAnalyticsAndProjects]);

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 border-l-4 border-l-[#0095D9] bg-white p-5 shadow-xs lg:flex-row lg:items-center">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#2B2A29]">
            CAD &amp; Product Document Vault + Storage Analytics
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Cloudinary-backed Product &rarr; Child Part engineering repository with real-time plant storage telemetry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={plantScope}
            onChange={(e) => setPlantScope(e.target.value)}
            className="h-9 rounded-lg border border-slate-300 bg-white px-3 font-bold text-[#2B2A29] outline-none focus:border-[#0095D9]"
          >
            <option value="ALL">All Plants (ALL)</option>
            <option value="BWL">Bawal (BWL)</option>
            <option value="GUJ">Gujarat (GUJ)</option>
            <option value="SUK">Supa / Khed (SUK)</option>
          </select>

          <button
            type="button"
            onClick={() => void loadAnalyticsAndProjects(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#0095D9]" />
            Refresh Analytics
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#E31E24]/30 bg-[#FDECEC] p-4 text-xs font-medium text-[#B9151A]">
          {error}
        </div>
      )}

      {/* Storage Analytics KPI Cards */}
      {analytics && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold">Cloudinary Storage Used</span>
                <HardDrive className="h-4 w-4 text-[#0095D9]" />
              </div>
              <p className="mt-2 font-mono text-2xl font-extrabold text-[#2B2A29]">
                {formatBytes(analytics.total_used_bytes)}
              </p>
              <div className="mt-2">
                <div className="flex justify-between text-[10px] font-semibold text-slate-500">
                  <span>Quota: {analytics.quota_gb} GB</span>
                  <span>{analytics.quota_used_percentage}%</span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[#0095D9]"
                    style={{
                      width: `${Math.min(100, analytics.quota_used_percentage)}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold">Total CAD Revisions</span>
                <FileCode2 className="h-4 w-4 text-[#16A34A]" />
              </div>
              <p className="mt-2 font-mono text-2xl font-extrabold text-[#2B2A29]">
                {analytics.total_files.toLocaleString()}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                <strong className="text-[#15803D]">
                  {analytics.latest_revision_files}
                </strong>{" "}
                active •{" "}
                <strong>{analytics.archived_revision_files}</strong> older revisions
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold">Product vs. Part Split</span>
                <Package className="h-4 w-4 text-[#0077B3]" />
              </div>
              <div className="mt-2 space-y-1.5 text-xs">
                {analytics.by_category.length === 0 ? (
                  <p className="text-slate-400">No uploads recorded yet</p>
                ) : (
                  analytics.by_category.map((b) => (
                    <div key={b.key} className="flex items-center justify-between">
                      <span className="font-semibold text-slate-700">
                        {b.key === "PRODUCT" ? "Product Assy" : "Child Parts"}
                      </span>
                      <span className="font-mono text-[11px] font-bold text-[#2B2A29]">
                        {b.file_count} ({b.percentage_of_used}%)
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold">Top CAD Formats</span>
                <Layers className="h-4 w-4 text-amber-600" />
              </div>
              <div className="mt-2 space-y-1 text-xs">
                {analytics.by_format.slice(0, 3).map((fmt) => (
                  <div key={fmt.key} className="flex items-center justify-between">
                    <span className="font-mono font-bold text-slate-700">
                      {fmt.key}
                    </span>
                    <span className="font-mono text-[11px] text-slate-600">
                      {fmt.file_count} files • {formatBytes(fmt.total_bytes)}
                    </span>
                  </div>
                ))}
                {analytics.by_format.length === 0 && (
                  <p className="text-slate-400">Awaiting first CAD file</p>
                )}
              </div>
            </div>
          </div>

          {/* Top Programs Storage Table */}
          {analytics.top_projects.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
              <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-extrabold text-[#2B2A29]">
                Program-Wise CAD Vault Allocation
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-white text-[11px] font-bold text-slate-500 uppercase">
                      <th className="px-4 py-2.5">Program</th>
                      <th className="px-4 py-2.5">Plant</th>
                      <th className="px-4 py-2.5 text-center">Products</th>
                      <th className="px-4 py-2.5 text-center">Child Parts</th>
                      <th className="px-4 py-2.5 text-center">CAD Files</th>
                      <th className="px-4 py-2.5 text-right">Storage</th>
                      <th className="px-4 py-2.5 text-right">Explorer</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {analytics.top_projects.map((proj) => (
                      <tr key={proj.project_id} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-bold text-[#2B2A29]">
                          <span className="font-mono text-[#0077B3]">
                            {proj.project_code}
                          </span>{" "}
                          — {proj.customer_name} {proj.model_name}
                        </td>
                        <td className="px-4 py-2.5 font-semibold">
                          {proj.plant_location}
                        </td>
                        <td className="px-4 py-2.5 text-center font-mono">
                          {proj.product_count}
                        </td>
                        <td className="px-4 py-2.5 text-center font-mono">
                          {proj.part_count}
                        </td>
                        <td className="px-4 py-2.5 text-center font-mono font-bold">
                          {proj.file_count}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-bold text-slate-700">
                          {formatBytes(proj.total_bytes)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedProjectId(proj.project_id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#E6F5FC] px-2.5 py-1 text-[11px] font-bold text-[#0077B3] hover:bg-[#0095D9] hover:text-white"
                          >
                            Browse Vault
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Interactive Project Folder Explorer */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#2B2A29]">
            <FolderTree className="h-4 w-4 text-[#0095D9]" />
            <span>Active Program CAD Explorer</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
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

            {selectedProjectId && (
              <Link
                href={`/projects/${selectedProjectId}?tab=cad`}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-[#0077B3] hover:bg-[#E6F5FC]"
              >
                Open in Project
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>

        {loading ? (
          <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
        ) : selectedProjectId ? (
          <ProjectCadVaultTab projectId={selectedProjectId} />
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
            Create an APQP project first to organize its Product &amp; Part CAD folders.
          </div>
        )}
      </div>
    </div>
  );
}