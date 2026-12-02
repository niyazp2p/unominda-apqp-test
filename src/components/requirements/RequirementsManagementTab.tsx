"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  LayoutGrid,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  Archive,
  Plus,
} from "lucide-react";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { apiClient, parseApiError } from "@/lib/api-client";
import { PERMISSIONS } from "@/lib/rbac";
import {
  ConvertRequirementModal,
  NewRequirementModal,
  RequirementDetailDrawer,
  RequirementHistoryDrawer,
  RequirementReviewModal,
} from "./RequirementModals";
import {
  RequirementsListView,
  type RequirementSubTabKey,
} from "./RequirementsListView";
import { RequirementsOverviewView } from "./RequirementsOverviewView";
import type {
  RequirementOut,
  RequirementsOverviewResponse,
} from "@/types/requirements";

interface RequirementsManagementTabProps {
  projectId: string;
  partNumbers: string[];
  onProjectMutated?: () => void;
}

const SUB_TABS: Array<{
  key: RequirementSubTabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: "overview", label: "Overview", icon: LayoutGrid },
  { key: "all", label: "All Requirements", icon: FileText },
  { key: "pending", label: "Pending Review", icon: Clock },
  { key: "approved", label: "Approved", icon: CheckCircle2 },
  { key: "rejected", label: "Rejected", icon: XCircle },
  { key: "archived", label: "Archived", icon: Archive },
];

export function RequirementsManagementTab({
  projectId,
  partNumbers,
  onProjectMutated,
}: RequirementsManagementTabProps) {
  const [activeSubTab, setActiveSubTab] =
    useState<RequirementSubTabKey>("overview");
  const [trendDays, setTrendDays] = useState<number>(30);
  const [overview, setOverview] =
    useState<RequirementsOverviewResponse | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Nested Drawers & Modals
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [inspectTarget, setInspectTarget] = useState<RequirementOut | null>(
    null
  );
  const [reviewTarget, setReviewTarget] = useState<RequirementOut | null>(null);
  const [convertTarget, setConvertTarget] = useState<RequirementOut | null>(
    null
  );
  const [historyTarget, setHistoryTarget] = useState<RequirementOut | null>(
    null
  );

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    setErrorMessage(null);
    try {
      const { data } = await apiClient.get<RequirementsOverviewResponse>(
        `/projects/${projectId}/requirements/overview`,
        { params: { days: trendDays } }
      );
      setOverview(data);
    } catch (err) {
      setErrorMessage(parseApiError(err).message);
    } finally {
      setLoadingOverview(false);
    }
  }, [projectId, trendDays]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview, refreshKey]);

  function handleMutated() {
    setRefreshKey((k) => k + 1);
    onProjectMutated?.();
  }

  async function handleArchiveToggle(req: RequirementOut, archive: boolean) {
    try {
      await apiClient.post(`/requirements/${req.id}/archive`, { archive });
      handleMutated();
    } catch (err) {
      setErrorMessage(parseApiError(err).message);
    }
  }

  return (
    <div className="space-y-4">
      {/* Top Header Strip */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-[#2B2A29]">
            Requirements Management
          </h2>
          <p className="text-xs text-slate-500">
            Capture, review and manage business &amp; engineering requirements for project initiation.
          </p>
        </div>

        <PermissionGate permission={PERMISSIONS.DMP_WRITE}>
          <button
            type="button"
            onClick={() => setNewModalOpen(true)}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#0095D9] px-4 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#0077B3]"
          >
            <Plus className="h-4 w-4" />
            New Requirement
          </button>
        </PermissionGate>
      </div>

      {/* Sub-Tabs Navigation Strip */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-2">
        {SUB_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveSubTab(tab.key)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                isActive
                  ? "bg-white text-[#0095D9] shadow-2xs ring-1 ring-slate-200"
                  : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {errorMessage && (
        <div className="rounded-xl border border-[#E31E24]/30 bg-[#FDECEC] px-4 py-3 text-xs font-medium text-[#B9151A]">
          {errorMessage}
        </div>
      )}

      {/* Sub-Screen Body */}
      {activeSubTab === "overview" ? (
        loadingOverview && !overview ? (
          <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
        ) : overview ? (
          <RequirementsOverviewView
            overview={overview}
            trendDays={trendDays}
            onChangeTrendDays={setTrendDays}
            onViewAllClick={() => setActiveSubTab("all")}
            onInspectRequirement={setInspectTarget}
            onReviewRequirement={setReviewTarget}
            onConvertRequirement={setConvertTarget}
            onHistoryRequirement={setHistoryTarget}
          />
        ) : null
      ) : (
        <RequirementsListView
          projectId={projectId}
          activeSubTab={activeSubTab}
          refreshKey={refreshKey}
          onInspectRequirement={setInspectTarget}
          onReviewRequirement={setReviewTarget}
          onConvertRequirement={setConvertTarget}
          onHistoryRequirement={setHistoryTarget}
          onArchiveToggle={handleArchiveToggle}
        />
      )}

      {/* Nested Drawers & Modals */}
      <NewRequirementModal
        isOpen={newModalOpen}
        projectId={projectId}
        partNumbers={partNumbers}
        onClose={() => setNewModalOpen(false)}
        onCreated={handleMutated}
      />

      <RequirementDetailDrawer
        requirement={inspectTarget}
        onClose={() => setInspectTarget(null)}
        onUpdated={handleMutated}
        onOpenReview={setReviewTarget}
        onOpenConvert={setConvertTarget}
        onOpenHistory={setHistoryTarget}
      />

      <RequirementReviewModal
        requirement={reviewTarget}
        onClose={() => setReviewTarget(null)}
        onReviewed={handleMutated}
      />

      <ConvertRequirementModal
        requirement={convertTarget}
        onClose={() => setConvertTarget(null)}
        onConverted={handleMutated}
      />

      <RequirementHistoryDrawer
        requirement={historyTarget}
        onClose={() => setHistoryTarget(null)}
      />
    </div>
  );
}