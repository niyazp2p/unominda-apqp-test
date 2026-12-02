"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { apiClient, parseApiError } from "@/lib/api-client";
import { useAuthStore } from "@/store/auth-store";
import { RoleWelcomeHeader } from "@/components/dashboard/RoleWelcomeHeader";
import { RoleActionBanner } from "@/components/dashboard/RoleActionBanner";
import { PortfolioKpiCards } from "@/components/dashboard/PortfolioKpiCards";
import { GradeDistributionBar } from "@/components/dashboard/GradeDistributionBar";
import { CheckpointLegend } from "@/components/dashboard/CheckpointLegend";
import { MasterMatrixTable } from "@/components/dashboard/MasterMatrixTable";
import type { MasterMatrixResponse, RagStatus } from "@/types/dashboard";

export function MasterMatrixWorkspace() {
  const user = useAuthStore((s) => s.user);

  const defaultPlant = useMemo(() => {
    if (!user) return "ALL";
    if (user.role === "SUPER_ADMIN" || user.plant_location === "ALL") {
      return "ALL";
    }
    return user.plant_location || "BWL";
  }, [user]);

  const [activePlant, setActivePlant] = useState<string>(defaultPlant);
  const [matrixData, setMatrixData] = useState<MasterMatrixResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [selectedRag, setSelectedRag] = useState<RagStatus | "ALL">("ALL");
  const [selectedGrade, setSelectedGrade] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  useEffect(() => {
    setActivePlant(defaultPlant);
  }, [defaultPlant]);

  const fetchMasterMatrix = useCallback(
    async (plantScope: string, bypassCache = false) => {
      if (bypassCache) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setErrorMessage(null);

      try {
        const { data } = await apiClient.get<MasterMatrixResponse>(
          "/dashboard/master-matrix",
          {
            params: {
              plant_location: plantScope,
              refresh: bypassCache,
            },
          }
        );
        setMatrixData(data);
      } catch (err) {
        setErrorMessage(parseApiError(err).message);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    void fetchMasterMatrix(activePlant, false);
  }, [activePlant, fetchMasterMatrix]);

  const filteredRows = useMemo(() => {
    if (!matrixData) return [];
    const q = searchQuery.trim().toLowerCase();

    return matrixData.rows.filter((row) => {
      if (selectedRag !== "ALL" && row.rag_status !== selectedRag) {
        return false;
      }
      if (selectedGrade !== "ALL" && row.project_grade !== selectedGrade) {
        return false;
      }
      if (q) {
        const haystack = [
          row.project_code,
          row.customer_name,
          row.model_name,
          row.umkl_code || "",
          row.responsible_dsn_name,
          row.plant_location,
          ...row.customer_part_numbers,
          ...row.minda_product_names,
        ]
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [matrixData, selectedRag, selectedGrade, searchQuery]);

  const hasActiveFilters =
    selectedRag !== "ALL" ||
    selectedGrade !== "ALL" ||
    searchQuery.trim().length > 0;

  function handleResetFilters() {
    setSelectedRag("ALL");
    setSelectedGrade("ALL");
    setSearchQuery("");
  }

  return (
    <div className="space-y-5">
      <RoleWelcomeHeader
        activePlant={activePlant}
        onPlantChange={(plant) => setActivePlant(plant)}
        onRefresh={() => void fetchMasterMatrix(activePlant, true)}
        isRefreshing={isRefreshing}
        cached={matrixData?.cached ?? false}
        generatedAt={matrixData?.generated_at}
      />

      {errorMessage && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E31E24]/30 bg-[#FDECEC] px-4 py-3 text-xs font-medium text-[#B9151A]">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#E31E24]" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => void fetchMasterMatrix(activePlant, true)}
            className="inline-flex items-center gap-1 rounded-lg bg-[#E31E24] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#B9151A]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      )}

      {isLoading && !matrixData ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-28 animate-pulse rounded-xl border border-slate-200 bg-slate-50"
              />
            ))}
          </div>
          <div className="h-14 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
          <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
        </div>
      ) : (
        matrixData && (
          <>
            <RoleActionBanner
              rows={matrixData.rows}
              activePlant={matrixData.plant_scope}
            />

            <PortfolioKpiCards
              kpis={matrixData.kpis}
              selectedRag={selectedRag}
              onSelectRag={setSelectedRag}
            />

            <GradeDistributionBar
              kpis={matrixData.kpis}
              selectedGrade={selectedGrade}
              onSelectGrade={setSelectedGrade}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              hasActiveFilters={hasActiveFilters}
              onResetFilters={handleResetFilters}
            />

            <CheckpointLegend />

            <MasterMatrixTable rows={filteredRows} />
          </>
        )
      )}
    </div>
  );
}