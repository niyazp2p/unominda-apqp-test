"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  FileSpreadsheet,
  Upload,
  CheckCircle2,
  AlertCircle,
  Eye,
  ArrowRight,
} from "lucide-react";
import { apiClient, parseApiError } from "@/lib/api-client";
import { useAuthStore } from "@/store/auth-store";
import type { AdminUserSummaryOut, PaginatedUsersResponse } from "@/types/admin";
import type { DMPExcelImportResponse } from "@/types/apqp";

interface ImportDmpExcelModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ImportDmpExcelModal({
  isOpen,
  onClose,
}: ImportDmpExcelModalProps) {
  const router = useRouter();
  const currentUser = useAuthStore((s) => s.user);
  const canPickAnyPlant =
    currentUser?.role === "SUPER_ADMIN" || currentUser?.plant_location === "ALL";

  const [users, setUsers] = useState<AdminUserSummaryOut[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [modelName, setModelName] = useState("");
  const [plantLocation, setPlantLocation] = useState(
    canPickAnyPlant ? "BWL" : currentUser?.plant_location || "BWL"
  );
  const [developmentType, setDevelopmentType] = useState<"FMS" | "BTP">("BTP");
  const [category, setCategory] = useState<"A1" | "G3" | "AS">("A1");
  const [responsibleDsnId, setResponsibleDsnId] = useState("");

  const [previewResult, setPreviewResult] =
    useState<DMPExcelImportResponse | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setResponsibleDsnId(currentUser?.id || "");
    setPreviewResult(null);
    setErrorMessage(null);

    apiClient
      .get<PaginatedUsersResponse>("/admin/users", {
        params: { page: 1, page_size: 100, is_active: true },
      })
      .then((res) => setUsers(res.data.items))
      .catch(() => setUsers([]));
  }, [isOpen, currentUser?.id]);

  if (!isOpen) return null;

  async function submitWorkbook(dryRun: boolean) {
    if (!selectedFile || !customerName.trim() || !modelName.trim() || isBusy) {
      return;
    }

    const ownerId = responsibleDsnId || currentUser?.id;
    if (!ownerId) {
      setErrorMessage("Please select a responsible Design Engineer.");
      return;
    }

    setIsBusy(true);
    setErrorMessage(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("customer_name", customerName.trim());
      formData.append("model_name", modelName.trim());
      formData.append("responsible_dsn_id", ownerId);
      formData.append("plant_location", plantLocation);
      formData.append("development_type", developmentType);
      formData.append("category", category);
      formData.append("dry_run", String(dryRun));

      const { data } = await apiClient.post<DMPExcelImportResponse>(
        "/imports/dmp-excel",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );

      if (dryRun) {
        setPreviewResult(data);
      } else if (data.project_id) {
        onClose();
        router.push(`/projects/${data.project_id}?tab=dmp`);
      }
    } catch (err) {
      setErrorMessage(parseApiError(err).message);
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-[#16A34A]" />
            <div>
              <h2 className="text-base font-extrabold text-[#2B2A29]">
                Import Legacy DMP Excel (.xlsx)
              </h2>
              <p className="text-[11px] text-slate-500">
                Upload an existing Uno Minda Design Micro Plan sheet to preview and convert it into a live project.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4 text-xs">
          {errorMessage && (
            <div className="flex items-center gap-2 rounded-lg border border-[#E31E24]/30 bg-[#FDECEC] px-3.5 py-2.5 font-medium text-[#B9151A]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* File Picker */}
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
            <label className="flex cursor-pointer flex-col items-center justify-center text-center">
              <Upload className="h-6 w-6 text-[#0095D9]" />
              <span className="mt-1.5 font-bold text-slate-800">
                {selectedFile
                  ? selectedFile.name
                  : "Click to choose Uno Minda DMP (.xlsx) file"}
              </span>
              <span className="mt-0.5 text-[11px] text-slate-500">
                Maximum size: 10 MB • Extracts part numbers, milestones, and PLAN/ACTUAL dates
              </span>
              <input
                type="file"
                accept=".xlsx"
                onChange={(e) => {
                  setSelectedFile(e.target.files?.[0] || null);
                  setPreviewResult(null);
                }}
                className="hidden"
              />
            </label>
          </div>

          {/* Program Metadata */}
          <div className="grid gap-3.5 sm:grid-cols-3">
            <div>
              <label className="block font-semibold text-slate-700">Customer *</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. MSIL"
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 uppercase outline-none focus:border-[#0095D9]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Model *</label>
              <input
                type="text"
                required
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
                placeholder="e.g. Y43"
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 uppercase outline-none focus:border-[#0095D9]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Plant *</label>
              <select
                disabled={!canPickAnyPlant}
                value={plantLocation}
                onChange={(e) => setPlantLocation(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9] disabled:bg-slate-100"
              >
                <option value="BWL">BWL</option>
                <option value="GUJ">GUJ</option>
                <option value="SUK">SUK</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-3">
            <div>
              <label className="block font-semibold text-slate-700">Dev Type</label>
              <select
                value={developmentType}
                onChange={(e) =>
                  setDevelopmentType(e.target.value as "FMS" | "BTP")
                }
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9]"
              >
                <option value="BTP">BTP</option>
                <option value="FMS">FMS</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Category</label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as "A1" | "G3" | "AS")
                }
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9]"
              >
                <option value="A1">A1</option>
                <option value="G3">G3</option>
                <option value="AS">AS</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700">
                Design Owner *
              </label>
              <select
                value={responsibleDsnId}
                onChange={(e) => setResponsibleDsnId(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-slate-800 outline-none focus:border-[#0095D9]"
              >
                {currentUser && !users.some((u) => u.id === currentUser.id) && (
                  <option value={currentUser.id}>
                    {currentUser.full_name} ({currentUser.employee_id})
                  </option>
                )}
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} ({u.employee_id})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Dry-Run Preview Summary Card */}
          {previewResult && (
            <div className="space-y-3 rounded-xl border border-[#86EFAC] bg-[#DCFCE7]/40 p-4">
              <div className="flex items-center gap-2 font-bold text-[#15803D]">
                <CheckCircle2 className="h-4 w-4" />
                <span>Workbook Parsed Successfully — Ready to Import</span>
              </div>

              <div className="grid grid-cols-3 gap-2.5 rounded-lg border border-slate-200 bg-white p-3 text-center">
                <div>
                  <p className="text-[11px] text-slate-500">Activities Parsed</p>
                  <p className="font-mono text-base font-extrabold text-slate-900">
                    {previewResult.activities_parsed}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Matched Templates</p>
                  <p className="font-mono text-base font-extrabold text-[#0077B3]">
                    {previewResult.activities_matched_to_template}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Milestones Found</p>
                  <p className="font-mono text-base font-extrabold text-[#15803D]">
                    {previewResult.milestones_matched}
                  </p>
                </div>
              </div>

              {previewResult.extracted_part_numbers.length > 0 && (
                <p className="text-[11px] text-slate-700">
                  <strong>Part Numbers:</strong>{" "}
                  <span className="font-mono">
                    {previewResult.extracted_part_numbers.join(", ")}
                  </span>
                </p>
              )}

              {previewResult.warnings.length > 0 && (
                <ul className="list-disc pl-4 text-[11px] text-amber-800">
                  {previewResult.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 px-6 py-3.5 text-xs">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-slate-200 px-4 font-semibold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={
              !selectedFile || !customerName.trim() || !modelName.trim() || isBusy
            }
            onClick={() => void submitWorkbook(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#0095D9] bg-[#E6F5FC] px-4 font-semibold text-[#0077B3] hover:bg-[#0095D9] hover:text-white disabled:opacity-50"
          >
            <Eye className="h-3.5 w-3.5" />
            {isBusy && !previewResult ? "Scanning Excel..." : "1. Preview Sheet"}
          </button>

          <button
            type="button"
            disabled={
              !selectedFile || !customerName.trim() || !modelName.trim() || isBusy
            }
            onClick={() => void submitWorkbook(false)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#16A34A] px-5 font-semibold text-white hover:bg-[#15803D] disabled:opacity-50"
          >
            <span>2. Confirm &amp; Import Project</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}