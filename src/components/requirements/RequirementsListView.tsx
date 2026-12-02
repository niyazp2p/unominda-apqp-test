"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Search,
  Eye,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  Archive,
  RotateCcw,
} from "lucide-react";
import { apiClient } from "@/lib/api-client";
import {
  REQUIREMENT_CATEGORY_LABELS,
  REQUIREMENT_PRIORITY_META,
  REQUIREMENT_STATUS_META,
  type PaginatedRequirementsResponse,
  type RequirementCategory,
  type RequirementOut,
  type RequirementPriority,
  type RequirementStatus,
} from "@/types/requirements";

export type RequirementSubTabKey =
  | "overview"
  | "all"
  | "pending"
  | "approved"
  | "rejected"
  | "archived";

interface RequirementsListViewProps {
  projectId: string;
  activeSubTab: Exclude<RequirementSubTabKey, "overview">;
  refreshKey: number;
  onInspectRequirement: (req: RequirementOut) => void;
  onReviewRequirement: (req: RequirementOut) => void;
  onConvertRequirement: (req: RequirementOut) => void;
  onHistoryRequirement: (req: RequirementOut) => void;
  onArchiveToggle: (req: RequirementOut, archive: boolean) => void;
}

const SUBTAB_STATUS_QUERY: Record<
  Exclude<RequirementSubTabKey, "overview">,
  string | undefined
> = {
  all: undefined,
  pending: "PENDING_REVIEW,IN_REVIEW",
  approved: "APPROVED",
  rejected: "REJECTED",
  archived: "ARCHIVED",
};

export function RequirementsListView({
  projectId,
  activeSubTab,
  refreshKey,
  onInspectRequirement,
  onReviewRequirement,
  onConvertRequirement,
  onHistoryRequirement,
  onArchiveToggle,
}: RequirementsListViewProps) {
  const [dataPage, setDataPage] =
    useState<PaginatedRequirementsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("ALL");
  const [category, setCategory] = useState("ALL");

  useEffect(() => {
    setPage(1);
  }, [activeSubTab]);

  const fetchList = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: Record<string, string | number> = {
        page,
        page_size: 15,
      };
      const statusParam = SUBTAB_STATUS_QUERY[activeSubTab];
      if (statusParam) params.status = statusParam;
      if (priority !== "ALL") params.priority = priority;
      if (category !== "ALL") params.category = category;
      if (search.trim()) params.search = search.trim();

      const { data } = await apiClient.get<PaginatedRequirementsResponse>(
        `/projects/${projectId}/requirements`,
        { params }
      );
      setDataPage(data);
    } finally {
      setIsLoading(false);
    }
  }, [projectId, activeSubTab, page, priority, category, search, refreshKey]);

  useEffect(() => {
    void fetchList();
  }, [fetchList]);

  const rows = dataPage?.items ?? [];

  return (
    <div className="space-y-4">
      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search Req. ID, title, or part no..."
            className="h-9 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0095D9]"
          />
        </div>

        <select
          value={priority}
          onChange={(e) => {
            setPage(1);
            setPriority(e.target.value);
          }}
          className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-[#0095D9]"
        >
          <option value="ALL">All Priorities</option>
          <option value="HIGH">High Priority</option>
          <option value="MEDIUM">Medium Priority</option>
          <option value="LOW">Low Priority</option>
        </select>

        <select
          value={category}
          onChange={(e) => {
            setPage(1);
            setCategory(e.target.value);
          }}
          className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-[#0095D9]"
        >
          <option value="ALL">All Categories</option>
          {(Object.keys(REQUIREMENT_CATEGORY_LABELS) as RequirementCategory[]).map(
            (cat) => (
              <option key={cat} value={cat}>
                {REQUIREMENT_CATEGORY_LABELS[cat]}
              </option>
            )
          )}
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-600">
                <th className="px-5 py-3">Req. ID</th>
                <th className="px-4 py-3">Requirement Title &amp; Part</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Requested By / On</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-500">
                    Loading requirements...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-500">
                    No requirements found in this view.
                  </td>
                </tr>
              ) : (
                rows.map((req) => {
                  const prioMeta =
                    REQUIREMENT_PRIORITY_META[
                      req.priority as RequirementPriority
                    ] || REQUIREMENT_PRIORITY_META.MEDIUM;
                  const stMeta =
                    REQUIREMENT_STATUS_META[req.status as RequirementStatus] ||
                    REQUIREMENT_STATUS_META.PENDING_REVIEW;

                  return (
                    <tr key={req.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-mono font-bold text-slate-800">
                        {req.req_code}
                      </td>

                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => onInspectRequirement(req)}
                          className="text-left font-bold text-[#2B2A29] hover:text-[#0095D9]"
                        >
                          {req.title}
                        </button>
                        {req.part_number_ref && (
                          <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                            Part: {req.part_number_ref}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3 text-slate-600">
                        {REQUIREMENT_CATEGORY_LABELS[
                          req.category as RequirementCategory
                        ] || req.category}
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-md border px-2.5 py-0.5 text-[11px] font-bold ${prioMeta.badgeClass}`}
                        >
                          {prioMeta.label}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-slate-600">
                        <p className="font-semibold text-slate-700">
                          {req.requested_by.full_name}
                        </p>
                        <p className="font-mono text-[10px] text-slate-400">
                          {req.requested_on}
                        </p>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex rounded-md border px-2.5 py-0.5 text-[11px] font-bold ${stMeta.badgeClass}`}
                          >
                            {stMeta.label}
                          </span>
                          {req.is_converted && (
                            <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                              Converted
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            title="Inspect & Edit"
                            onClick={() => onInspectRequirement(req)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-[#E6F5FC] hover:text-[#0095D9]"
                          >
                            <Eye className="h-4 w-4" />
                          </button>

                          <div className="group relative">
                            <button
                              type="button"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>

                            <div className="invisible absolute right-0 z-20 mt-1 w-44 rounded-xl border border-slate-200 bg-white py-1 text-left shadow-lg group-focus-within:visible group-hover:visible">
                              <button
                                type="button"
                                onClick={() => onReviewRequirement(req)}
                                className="block w-full px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                              >
                                Review Decision
                              </button>
                              {req.status === "APPROVED" && (
                                <button
                                  type="button"
                                  onClick={() => onConvertRequirement(req)}
                                  className="block w-full px-3.5 py-1.5 text-xs font-semibold text-[#0077B3] hover:bg-[#E6F5FC]/50"
                                >
                                  Convert to DMP Task
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onHistoryRequirement(req)}
                                className="block w-full px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                              >
                                Audit History
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onArchiveToggle(
                                    req,
                                    req.status !== "ARCHIVED"
                                  )
                                }
                                className="flex w-full items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                              >
                                {req.status === "ARCHIVED" ? (
                                  <>
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    Restore to Draft
                                  </>
                                ) : (
                                  <>
                                    <Archive className="h-3.5 w-3.5" />
                                    Archive
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {dataPage && dataPage.total_pages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-2.5 text-xs text-slate-600">
            <span>
              Page <strong>{dataPage.page}</strong> of{" "}
              <strong>{dataPage.total_pages}</strong> ({dataPage.total} total)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={dataPage.page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 font-semibold disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={dataPage.page >= dataPage.total_pages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 font-semibold disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}