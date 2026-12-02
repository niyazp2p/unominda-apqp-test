"use client";

import React, { useEffect, useState } from "react";
import {
  X,
  UploadCloud,
  FileBox,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FolderTree,
} from "lucide-react";
import { parseApiError } from "@/lib/api-client";
import {
  formatBytes,
  uploadCadDirectlyToVault,
} from "@/lib/cloudinary-upload";
import type {
  CadCategory,
  CadDocumentOut,
  CadProductTreeNode,
  CadSubFolder,
  DuplicateCadWarningOut,
} from "@/types/cad_storgae";

const ACCEPTED_EXTENSIONS =
  ".step,.stp,.iges,.igs,.dwg,.dxf,.catpart,.catproduct,.prt,.asm,.sldprt,.sldasm,.x_t,.x_b,.pdf,.zip";

export function UploadCadModal({
  isOpen,
  projectId,
  products,
  defaultCategory = "PART",
  defaultProductId,
  defaultPartId,
  defaultSubFolder,
  onClose,
  onUploaded,
}: {
  isOpen: boolean;
  projectId: string;
  products: CadProductTreeNode[];
  defaultCategory?: CadCategory;
  defaultProductId?: string | null;
  defaultPartId?: string | null;
  defaultSubFolder?: CadSubFolder;
  onClose: () => void;
  onUploaded: (doc: CadDocumentOut) => void;
}) {
  const [category, setCategory] = useState<CadCategory>(defaultCategory);
  const [productId, setProductId] = useState<string>(
    defaultProductId || products[0]?.id || ""
  );
  const [partId, setPartId] = useState<string>(defaultPartId || "");
  const [subFolder, setSubFolder] = useState<CadSubFolder>(
    defaultSubFolder || (defaultCategory === "PRODUCT" ? "product_cad" : "3d_models")
  );
  const [gateNumber, setGateNumber] = useState<number>(2);
  const [remarks, setRemarks] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Upload Telemetry
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStage, setUploadStage] = useState<
    "HASHING" | "SIGNING" | "UPLOADING" | "COMMITTING" | null
  >(null);
  const [progressPct, setProgressPct] = useState(0);
  const [duplicateAlert, setDuplicateAlert] =
    useState<DuplicateCadWarningOut | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedProduct =
    products.find((p) => p.id === productId) || products[0] || null;
  const availableParts = selectedProduct?.parts || [];

  useEffect(() => {
    if (!isOpen) return;
    const initProd = defaultProductId || products[0]?.id || "";
    setProductId(initProd);

    const prodObj = products.find((p) => p.id === initProd);
    if (defaultCategory === "PART") {
      setCategory("PART");
      const initPart = defaultPartId || prodObj?.parts[0]?.id || "";
      setPartId(initPart);
      setSubFolder(defaultSubFolder || "3d_models");
    } else {
      setCategory("PRODUCT");
      setPartId("");
      setSubFolder(defaultSubFolder || "product_cad");
    }

    setSelectedFile(null);
    setProgressPct(0);
    setUploadStage(null);
    setDuplicateAlert(null);
    setError(null);
  }, [
    isOpen,
    products,
    defaultCategory,
    defaultProductId,
    defaultPartId,
    defaultSubFolder,
  ]);

  if (!isOpen) return null;

  function handleCategorySwitch(nextCat: CadCategory) {
    setCategory(nextCat);
    if (nextCat === "PRODUCT") {
      setPartId("");
      setSubFolder("product_cad");
    } else {
      setPartId(availableParts[0]?.id || "");
      setSubFolder("3d_models");
    }
  }

  function handleProductChange(nextProdId: string) {
    setProductId(nextProdId);
    const nextProd = products.find((p) => p.id === nextProdId);
    if (category === "PART") {
      setPartId(nextProd?.parts[0]?.id || "");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile || !productId || isUploading) return;
    if (category === "PART" && !partId) {
      setError(
        "Please select a child Part folder (or create one first under the selected Product)."
      );
      return;
    }

    setIsUploading(true);
    setError(null);
    setDuplicateAlert(null);
    setProgressPct(0);

    try {
      const committed = await uploadCadDirectlyToVault({
        projectId,
        file: selectedFile,
        category,
        productId,
        partId: category === "PART" ? partId : null,
        subFolder,
        gateNumber,
        remarks: remarks.trim() || null,
        onStageChange: setUploadStage,
        onProgress: setProgressPct,
        onDuplicateDetected: (dup) => setDuplicateAlert(dup),
      });

      onUploaded(committed);
      onClose();
    } catch (err) {
      setError(parseApiError(err).message || (err as Error).message);
    } finally {
      setIsUploading(false);
    }
  }

  const stageLabel =
    uploadStage === "HASHING"
      ? "Computing SHA-256 fingerprint..."
      : uploadStage === "SIGNING"
      ? "Requesting Cloudinary cryptographic signature..."
      : uploadStage === "UPLOADING"
      ? `Streaming CAD directly to Cloudinary CDN (${progressPct}%)...`
      : uploadStage === "COMMITTING"
      ? "Recording revision metadata in APQP Vault..."
      : "";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E6F5FC] text-[#0077B3]">
              <UploadCloud className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[#2B2A29]">
                Upload CAD / Engineering File to Vault
              </h3>
              <p className="text-[11px] text-slate-500">
                Direct browser-to-Cloudinary transfer with automatic revision versioning (Rev 01, 02...).
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isUploading}
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-6 py-4 text-xs"
        >
          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-[#E31E24]/30 bg-[#FDECEC] px-3.5 py-2.5 font-medium text-[#B9151A]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {duplicateAlert && (
            <div className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-amber-900">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                Identical SHA-256 binary already exists as{" "}
                <strong className="font-mono">{duplicateAlert.doc_code}</strong>{" "}
                ({duplicateAlert.file_name} • {duplicateAlert.revision_label}).
              </span>
            </div>
          )}

          {/* Category Selector: PRODUCT vs PART */}
          <div>
            <label className="block font-bold text-slate-700">
              1. Select Vault Category *
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleCategorySwitch("PRODUCT")}
                className={`rounded-xl border p-3 text-left transition ${
                  category === "PRODUCT"
                    ? "border-[#0095D9] bg-[#E6F5FC]/70 text-[#0077B3]"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <p className="font-extrabold">PRODUCT (Assembly Level)</p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Master product assembly CAD, BOM snapshot, or OEM package
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleCategorySwitch("PART")}
                className={`rounded-xl border p-3 text-left transition ${
                  category === "PART"
                    ? "border-[#16A34A] bg-[#DCFCE7]/60 text-[#15803D]"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <p className="font-extrabold">PART (Child Component)</p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Individual child part 3D model, 2D drawing, or Moldflow report
                </p>
              </button>
            </div>
          </div>

          {/* Folder Path Selectors: Product -> Child Part -> Sub-folder */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block font-semibold text-slate-700">
                Parent Product *
              </label>
              <select
                required
                value={productId}
                onChange={(e) => handleProductChange(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9]"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.product_code} — {p.product_name}
                  </option>
                ))}
              </select>
            </div>

            {category === "PART" && (
              <div>
                <label className="block font-semibold text-slate-700">
                  Child Part *
                </label>
                <select
                  required
                  value={partId}
                  onChange={(e) => setPartId(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9]"
                >
                  {availableParts.length === 0 ? (
                    <option value="">No child parts yet</option>
                  ) : (
                    availableParts.map((pt) => (
                      <option key={pt.id} value={pt.id}>
                        {pt.part_number} — {pt.part_name}
                      </option>
                    ))
                  )}
                </select>
              </div>
            )}

            <div>
              <label className="block font-semibold text-slate-700">
                Target Sub-Folder *
              </label>
              <select
                value={subFolder}
                onChange={(e) => setSubFolder(e.target.value as CadSubFolder)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9]"
              >
                {category === "PRODUCT" ? (
                  <>
                    <option value="product_cad">_product_cad (Assembly)</option>
                    <option value="2d_drawings">2d_drawings (Master 2D)</option>
                    <option value="validation_reports">
                      validation_reports
                    </option>
                  </>
                ) : (
                  <>
                    <option value="3d_models">3d_models (STEP / IGES / PRT)</option>
                    <option value="2d_drawings">2d_drawings (DWG / DXF / PDF)</option>
                    <option value="validation_reports">
                      validation_reports (DFM / CMM)
                    </option>
                  </>
                )}
              </select>
            </div>
          </div>

          {/* Drag & Drop File Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const f = e.dataTransfer.files?.[0];
              if (f) setSelectedFile(f);
            }}
            className={`rounded-xl border-2 border-dashed p-5 text-center transition ${
              isDragging
                ? "border-[#0095D9] bg-[#E6F5FC]/50"
                : "border-slate-300 bg-slate-50 hover:border-[#0095D9]/60"
            }`}
          >
            <label className="flex cursor-pointer flex-col items-center">
              <FileBox className="h-8 w-8 text-[#0095D9]" />
              {selectedFile ? (
                <>
                  <span className="mt-2 font-mono text-xs font-extrabold text-[#2B2A29]">
                    {selectedFile.name}
                  </span>
                  <span className="mt-0.5 text-[11px] font-semibold text-[#15803D]">
                    {formatBytes(selectedFile.size)} • Ready for direct CDN upload
                  </span>
                </>
              ) : (
                <>
                  <span className="mt-2 font-bold text-slate-800">
                    Drag &amp; drop CAD file here, or click to browse
                  </span>
                  <span className="mt-1 text-[11px] text-slate-500">
                    STEP, STP, IGES, DWG, DXF, CATPart, PRT, SLDPRT, Parasolid, PDF, ZIP (Max 250 MB)
                  </span>
                </>
              )}
              <input
                type="file"
                accept={ACCEPTED_EXTENSIONS}
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>

          {/* APQP Gate & Revision Remarks */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block font-semibold text-slate-700">
                APQP Stage-Gate
              </label>
              <select
                value={gateNumber}
                onChange={(e) => setGateNumber(Number(e.target.value))}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9]"
              >
                <option value={1}>Gate 1: Requirement Input</option>
                <option value={2}>Gate 2: Design Modeling</option>
                <option value={3}>Gate 3: Validation / Tooling</option>
                <option value={4}>Gate 4: Final Release / PPAP</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700">
                Revision / Engineering Note (Optional)
              </label>
              <input
                type="text"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="e.g. Updated draft angle to 2.5 deg per Moldflow review"
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
              />
            </div>
          </div>

          {/* Live Upload Progress Bar */}
          {isUploading && (
            <div className="space-y-1.5 rounded-xl border border-[#0095D9]/30 bg-[#E6F5FC]/50 p-3.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#0077B3]">
                <span>{stageLabel}</span>
                <span className="font-mono">{progressPct}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-[#0095D9] transition-all duration-150"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between border-t border-slate-100 pt-3.5">
            <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400">
              <FolderTree className="h-3.5 w-3.5" />
              {selectedProduct?.product_code || "PRD"} /{" "}
              {category === "PART" ? "parts" : "_product_cad"} / {subFolder}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isUploading}
                onClick={onClose}
                className="h-9 rounded-lg border border-slate-200 px-4 font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isUploading || !selectedFile || !productId}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0095D9] px-5 font-semibold text-white hover:bg-[#0077B3] disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                {isUploading ? "Uploading..." : "Upload to CAD Vault"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}