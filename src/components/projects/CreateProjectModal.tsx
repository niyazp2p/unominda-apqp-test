"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { X, FolderPlus, AlertCircle, CheckCircle2, ArrowRight } from "lucide-react";
import { apiClient, parseApiError } from "@/lib/api-client";
import { useAuthStore } from "@/store/auth-store";
import type { AdminUserSummaryOut, PaginatedUsersResponse, TeamOut } from "@/types/admin";
import type { ProjectCreateRequest, ProjectDetailResponse } from "@/types/apqp";

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function splitCommaOrNewline(raw: string): string[] {
  return raw
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function CreateProjectModal({ isOpen, onClose }: CreateProjectModalProps) {
  const router = useRouter();
  const currentUser = useAuthStore((s) => s.user);
  const canPickAnyPlant =
    currentUser?.role === "SUPER_ADMIN" || currentUser?.plant_location === "ALL";

  const [users, setUsers] = useState<AdminUserSummaryOut[]>([]);
  const [teams, setTeams] = useState<TeamOut[]>([]);

  // Form Fields
  const [projectCode, setProjectCode] = useState("");
  const [developmentType, setDevelopmentType] = useState<"FMS" | "BTP">("BTP");
  const [customerName, setCustomerName] = useState("");
  const [modelName, setModelName] = useState("");
  const [partNumbersRaw, setPartNumbersRaw] = useState("");
  const [custProductsRaw, setCustProductsRaw] = useState("");
  const [mindaProductsRaw, setMindaProductsRaw] = useState("");
  const [umklCode, setUmklCode] = useState("");
  const [plantLocation, setPlantLocation] = useState(
    canPickAnyPlant ? "BWL" : currentUser?.plant_location || "BWL"
  );
  const [category, setCategory] = useState<"A1" | "G3" | "AS">("A1");
  const [mdsStatus, setMdsStatus] = useState<"RELEASED" | "RE_CHECK" | "NOT_RELEASED">(
    "NOT_RELEASED"
  );
  const [mdsDate, setMdsDate] = useState("");
  const [microplanDate, setMicroplanDate] = useState("");
  const [responsibleDsnId, setResponsibleDsnId] = useState("");
  const [teamId, setTeamId] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [createdProject, setCreatedProject] = useState<ProjectDetailResponse | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setCreatedProject(null);
    setErrorMessage(null);
    setResponsibleDsnId(currentUser?.id || "");

    Promise.all([
      apiClient
        .get<PaginatedUsersResponse>("/admin/users", {
          params: { page: 1, page_size: 100, is_active: true },
        })
        .then((res) => setUsers(res.data.items))
        .catch(() => setUsers([])),
      apiClient
        .get<TeamOut[]>("/admin/teams")
        .then((res) => setTeams(res.data))
        .catch(() => setTeams([])),
    ]);
  }, [isOpen, currentUser?.id]);

  if (!isOpen) return null;

  function goToRequirements(projectId: string) {
    onClose();
    router.push(`/projects/${projectId}?tab=requirements`);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (isSubmitting) return;

    const ownerId = responsibleDsnId || currentUser?.id;
    if (!ownerId) {
      setErrorMessage("Please choose a responsible Design Engineer.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const payload: ProjectCreateRequest = {
        project_code: projectCode.trim() || null,
        development_type: developmentType,
        customer_name: customerName.trim(),
        model_name: modelName.trim(),
        customer_part_numbers: splitCommaOrNewline(partNumbersRaw),
        customer_product_names: splitCommaOrNewline(custProductsRaw),
        minda_product_names: splitCommaOrNewline(mindaProductsRaw),
        umkl_code: umklCode.trim() || null,
        plant_location: plantLocation,
        category,
        mds_release_status: mdsStatus,
        mds_release_date: mdsDate || null,
        microplan_release_date: microplanDate || null,
        responsible_dsn_id: ownerId,
        team_id: teamId || null,
      };

      const { data } = await apiClient.post<ProjectDetailResponse>(
        "/projects",
        payload
      );
      setCreatedProject(data);
    } catch (err) {
      setErrorMessage(parseApiError(err).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-slate-200 bg-white shadow-xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <FolderPlus className="h-5 w-5 text-[#0095D9]" />
            <div>
              <h2 className="text-base font-extrabold text-[#2B2A29]">
                Start New APQP Project
              </h2>
              <p className="text-[11px] text-slate-500">
                Initializes 4 Stage-Gates, 25 DMP tasks, milestones, 10 SOP checksheets &amp; Requirements workspace.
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

        {/* Post-Creation Prompt to Open Requirements Management */}
        {createdProject ? (
          <div className="space-y-4 px-6 py-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#DCFCE7] text-[#16A34A]">
              <CheckCircle2 className="h-6 w-6" />
            </div>

            <div>
              <span className="rounded bg-[#E6F5FC] px-2.5 py-0.5 font-mono text-xs font-extrabold text-[#0077B3]">
                {createdProject.project_code} • {createdProject.customer_name}{" "}
                {createdProject.model_name}
              </span>
              <h3 className="mt-2.5 text-lg font-extrabold text-[#2B2A29]">
                Project Created — Next: Capture Requirements
              </h3>
              <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
                Your APQP program workspace is ready. Proceed to the{" "}
                <strong className="text-slate-700">Requirements Management</strong>{" "}
                tab to capture, review, and approve project initiation requirements.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Stay on Directory
              </button>
              <button
                type="button"
                onClick={() => goToRequirements(createdProject.id)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0095D9] px-5 text-xs font-semibold text-white hover:bg-[#0077B3]"
              >
                Go to Requirements Management
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          /* Scrollable Form Body */
          <form
            onSubmit={handleCreate}
            className="flex-1 space-y-4 overflow-y-auto px-6 py-4 text-xs"
          >
            {errorMessage && (
              <div className="flex items-center gap-2 rounded-lg border border-[#E31E24]/30 bg-[#FDECEC] px-3.5 py-2.5 font-medium text-[#B9151A]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Customer, Model, Dev Type */}
            <div className="grid gap-3.5 sm:grid-cols-3">
              <div>
                <label className="block font-semibold text-slate-700">
                  Customer Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. MSIL, MG"
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 uppercase outline-none focus:border-[#0095D9]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700">
                  Vehicle Model *
                </label>
                <input
                  type="text"
                  required
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  placeholder="e.g. Y43, YHB"
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 uppercase outline-none focus:border-[#0095D9]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700">
                  Development Type *
                </label>
                <select
                  value={developmentType}
                  onChange={(e) =>
                    setDevelopmentType(e.target.value as "FMS" | "BTP")
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9]"
                >
                  <option value="BTP">BTP (Build To Print)</option>
                  <option value="FMS">FMS (Full Model Service)</option>
                </select>
              </div>
            </div>

            {/* Project Code, Plant, Category */}
            <div className="grid gap-3.5 sm:grid-cols-3">
              <div>
                <label className="block font-semibold text-slate-700">
                  Project Code{" "}
                  <span className="font-normal text-slate-400">(Auto if blank)</span>
                </label>
                <input
                  type="text"
                  value={projectCode}
                  onChange={(e) => setProjectCode(e.target.value)}
                  placeholder="e.g. PRJ-2026-005"
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono uppercase outline-none focus:border-[#0095D9]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700">
                  Manufacturing Plant *
                </label>
                <select
                  disabled={!canPickAnyPlant}
                  value={plantLocation}
                  onChange={(e) => setPlantLocation(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9] disabled:bg-slate-100"
                >
                  <option value="BWL">BWL (Bawal)</option>
                  <option value="GUJ">GUJ (Gujarat)</option>
                  <option value="SUK">SUK (Sukhrali)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700">Category *</label>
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
            </div>

            {/* Part Numbers & UMKL Code */}
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block font-semibold text-slate-700">
                  Customer Part Number(s)
                </label>
                <input
                  type="text"
                  value={partNumbersRaw}
                  onChange={(e) => setPartNumbersRaw(e.target.value)}
                  placeholder="Comma separated: 83911-55T00, 83921-55T00"
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono outline-none focus:border-[#0095D9]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700">UMKL Code</label>
                <input
                  type="text"
                  value={umklCode}
                  onChange={(e) => setUmklCode(e.target.value)}
                  placeholder="e.g. A42103/4/5/6-000800"
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono outline-none focus:border-[#0095D9]"
                />
              </div>
            </div>

            {/* Customer & Minda Product Names */}
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block font-semibold text-slate-700">
                  Customer Product Name(s)
                </label>
                <input
                  type="text"
                  value={custProductsRaw}
                  onChange={(e) => setCustProductsRaw(e.target.value)}
                  placeholder="e.g. RR END SPOILER KIT"
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700">
                  Minda Product Name(s)
                </label>
                <input
                  type="text"
                  value={mindaProductsRaw}
                  onChange={(e) => setMindaProductsRaw(e.target.value)}
                  placeholder="e.g. Y43 ROOF END SPOILER"
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
                />
              </div>
            </div>

            {/* MDS & Microplan Dates */}
            <div className="grid gap-3.5 sm:grid-cols-3">
              <div>
                <label className="block font-semibold text-slate-700">
                  MDS Release Status
                </label>
                <select
                  value={mdsStatus}
                  onChange={(e) =>
                    setMdsStatus(
                      e.target.value as "RELEASED" | "RE_CHECK" | "NOT_RELEASED"
                    )
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-slate-800 outline-none focus:border-[#0095D9]"
                >
                  <option value="NOT_RELEASED">Not Released</option>
                  <option value="RELEASED">Released</option>
                  <option value="RE_CHECK">Re-Check</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700">
                  MDS Release Date
                </label>
                <input
                  type="date"
                  value={mdsDate}
                  onChange={(e) => setMdsDate(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700">
                  Microplan Release Date
                </label>
                <input
                  type="date"
                  value={microplanDate}
                  onChange={(e) => setMicroplanDate(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
                />
              </div>
            </div>

            {/* Responsible DSN & CFT Team */}
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block font-semibold text-slate-700">
                  Responsible Design Engineer *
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
                      {u.full_name} ({u.employee_id} • {u.plant_location})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700">
                  Assigned CFT Team (Optional)
                </label>
                <select
                  value={teamId}
                  onChange={(e) => setTeamId(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-slate-800 outline-none focus:border-[#0095D9]"
                >
                  <option value="">Unassigned</option>
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.plant_location})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-lg border border-slate-200 px-4 font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="h-9 rounded-lg bg-[#0095D9] px-5 font-semibold text-white hover:bg-[#0077B3] disabled:opacity-50"
              >
                {isSubmitting ? "Creating Project..." : "Create Project"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}