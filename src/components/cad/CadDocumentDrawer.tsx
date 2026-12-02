"use client";

import React, { useState } from "react";
import {
  X,
  Download,
  ShieldCheck,
  FileCode2,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Layers,
  Package,
} from "lucide-react";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { apiClient, parseApiError } from "@/lib/api-client";
import { formatBytes } from "@/lib/cloudinary-upload";
import { PERMISSIONS } from "@/lib/rbac";
import type {
  CadDocStatus,
  CadDocumentOut,
  CadSignedDownloadResponse,
} from "@/types/cad_storgae";

export function CadDocumentDrawer({
  document,
  onClose,
  onMutated,
}: {
  document: CadDocumentOut | null;
  onClose: () => void;
  onMutated: () => void;
}) {
  const [statusDraft, setStatusDraft] = useState<CadDocStatus>(
    (document?.status as CadDocStatus) || "DRAFT"
  );
  const [remarksDraft, setRemarksDraft] = useState(document?.remarks || "");
  const [busyDownload, setBusyDownload] = useState(false);
  const [busySave, setBusySave] = useState(false);
  const [busyDelete, setBusyDelete] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  React.useEffect(() => {
    if (!document) return;
    setStatusDraft((document.status as CadDocStatus) || "DRAFT");
    setRemarksDraft(document.remarks || "");
    setFeedback(null);
  }, [document]);

  if (!document) return null;

  async function handleSignedDownload() {
    if (!document || busyDownload) return;
    setBusyDownload(true);
    setFeedback(null);
    try {
      const { data } = await apiClient.get<CadSignedDownloadResponse>(
        `/cad/documents/${document.id}/download-url`
      );
      window.open(data.download_url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setFeedback({ type: "error", text: parseApiError(err).message });
    } finally {
      setBusyDownload(false);
    }
  }

  async function handleStatusSave(e: React.FormEvent) {
    e.preventDefault();
    if (!document || busySave) return;
    setBusySave(true);
    setFeedback(null);
    try {
      await apiClient.patch(`/cad/documents/${document.id}/status`, {
        status: statusDraft,
        remarks: remarksDraft.trim() || null,
      });
      setFeedback({
        type: "success",
        text: `CAD revision updated to ${statusDraft.replaceAll("_", " ")}.`,
      });
      onMutated();
    } catch (err) {
      setFeedback({ type: "error", text: parseApiError(err).message });
    } finally {
      setBusySave(false);
    }
  }

  async function handleDelete() {
    if (!document || busyDelete) return;
    const confirmed = window.confirm(
      `Archive and remove ${document.doc_code} (${document.file_name}) from the CAD vault?`
    );
    if (!confirmed) return;

    setBusyDelete(true);
    try {
      await apiClient.delete(`/cad/documents/${document.id}`);
      onMutated();
      onClose();
    } catch (err) {
      setFeedback({ type: "error", text: parseApiError(err).message });
    } finally {
      setBusyDelete(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E6F5FC] text-[#0077B3]">
              <FileCode2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-extrabold text-[#0077B3]">
                  {document.doc_code}
                </span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                  {document.revision_label}
                </span>
                <span className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                  {document.cad_format}
                </span>
              </div>
              <h3 className="mt-1 break-all text-sm font-extrabold text-[#2B2A29]">
                {document.file_name}
              </h3>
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
          {feedback && (
            <div
              className={`flex items-center gap-2 rounded-lg border px-3.5 py-2.5 font-medium ${
                feedback.type === "success"
                  ? "border-[#86EFAC] bg-[#DCFCE7] text-[#15803D]"
                  : "border-[#E31E24]/30 bg-[#FDECEC] text-[#B9151A]"
              }`}
            >
              {feedback.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* Primary Download Action */}
          <button
            type="button"
            disabled={busyDownload}
            onClick={() => void handleSignedDownload()}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0095D9] font-bold text-white shadow-xs transition hover:bg-[#0077B3] disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {busyDownload
              ? "Generating Signed URL..."
              : `Download ${document.cad_format} (${formatBytes(document.file_size_bytes)})`}
          </button>

          {/* Product -> Part Hierarchy Card */}
          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
              Product &amp; Part Vault Hierarchy
            </p>
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-[#0095D9]" />
              <div>
                <span className="text-[11px] text-slate-500">Product: </span>
                <strong className="text-slate-800">
                  {document.product_code} — {document.product_name}
                </strong>
              </div>
            </div>

            {document.category === "PART" && document.part_number && (
              <div className="flex items-center gap-2 pl-4">
                <Layers className="h-4 w-4 text-[#16A34A]" />
                <div>
                  <span className="text-[11px] text-slate-500">Child Part: </span>
                  <strong className="font-mono text-slate-800">
                    {document.part_number}
                  </strong>{" "}
                  <span className="text-slate-600">({document.part_name})</span>
                </div>
              </div>
            )}

            <div className="border-t border-slate-200/80 pt-2 font-mono text-[10px] text-slate-500">
              Folder: {document.sub_folder} • Gate {document.gate_number}
            </div>
          </div>

          {/* Technical Metadata Grid */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <div>
              <span className="block text-[10px] font-semibold text-slate-400">
                Uploaded By
              </span>
              <span className="font-bold text-slate-800">
                {document.uploaded_by_name}
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-semibold text-slate-400">
                File Size
              </span>
              <span className="font-mono font-bold text-slate-800">
                {formatBytes(document.file_size_bytes)}
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-semibold text-slate-400">
                Release Approval
              </span>
              <span className="font-bold text-slate-800">
                {document.approved_by_name || "Pending Release"}
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-semibold text-slate-400">
                CDN Storage Type
              </span>
              <span className="font-mono font-bold text-slate-700 uppercase">
                Cloudinary ({document.cloudinary_resource_type})
              </span>
            </div>
            {document.sha256_checksum && (
              <div className="col-span-2">
                <span className="block text-[10px] font-semibold text-slate-400">
                  SHA-256 Integrity Digest
                </span>
                <span className="block break-all font-mono text-[10px] text-slate-600">
                  {document.sha256_checksum}
                </span>
              </div>
            )}
          </div>

          {/* Governance & Release Sign-Off Form */}
          <PermissionGate permission={PERMISSIONS.CAD_APPROVE}>
            <form
              onSubmit={handleStatusSave}
              className="space-y-3 rounded-xl border border-slate-200 bg-white p-4"
            >
              <div className="flex items-center gap-1.5 font-extrabold text-[#2B2A29]">
                <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
                <span>CAD Revision Release Governance</span>
              </div>

              <div>
                <label className="block font-semibold text-slate-700">
                  Lifecycle Status
                </label>
                <select
                  value={statusDraft}
                  onChange={(e) =>
                    setStatusDraft(e.target.value as CadDocStatus)
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9]"
                >
                  <option value="DRAFT">DRAFT (Work in Progress)</option>
                  <option value="UNDER_REVIEW">
                    UNDER REVIEW (NPC / Lead Check)
                  </option>
                  <option value="RELEASED">
                    RELEASED (Approved for Tooling / Production)
                  </option>
                  <option value="OBSOLETE">OBSOLETE (Superseded)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700">
                  Governance Remarks
                </label>
                <textarea
                  rows={2}
                  value={remarksDraft}
                  onChange={(e) => setRemarksDraft(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 outline-none focus:border-[#0095D9]"
                />
              </div>

              <button
                type="submit"
                disabled={busySave}
                className="h-9 w-full rounded-lg bg-[#16A34A] font-semibold text-white hover:bg-[#15803D] disabled:opacity-50"
              >
                {busySave ? "Updating..." : "Update Revision Status"}
              </button>
            </form>
          </PermissionGate>
        </div>

        {/* Footer Delete */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-6 py-3">
          <PermissionGate permission={PERMISSIONS.CAD_DELETE}>
            <button
              type="button"
              disabled={busyDelete}
              onClick={() => void handleDelete()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E31E24]/30 bg-white px-3 text-xs font-semibold text-[#B9151A] hover:bg-[#FDECEC] disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {busyDelete ? "Removing..." : "Remove from Vault"}
            </button>
          </PermissionGate>

          <button
            type="button"
            onClick={onClose}
            className="h-8 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-600 hover:bg-slate-100"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}