"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  FolderTree,
  FolderPlus,
  Layers,
  Package,
  UploadCloud,
  Download,
  Eye,
  Search,
  RefreshCw,
  ChevronRight,
  ChevronDown,
  FileCode2,
  HardDrive,
} from "lucide-react";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { CadDocumentDrawer } from "@/components/cad/CadDocumentDrawer";
import {
  CreateChildPartFolderModal,
  CreateProductFolderModal,
} from "@/components/cad/CreateFolderModals";
import { UploadCadModal } from "@/components/cad/UploadCadModal";
import { apiClient, parseApiError } from "@/lib/api-client";
import { formatBytes } from "@/lib/cloudinary-upload";
import { PERMISSIONS } from "@/lib/rbac";
import type {
  CadCategory,
  CadDocumentOut,
  CadSignedDownloadResponse,
  CadSubFolder,
  PaginatedCadDocumentsResponse,
  ProjectCadTreeResponse,
} from "@/types/cad_storgae";

interface FolderSelection {
  scope: "ALL" | "PRODUCT" | "PART";
  productId: string | null;
  partId: string | null;
  subFolder: CadSubFolder | null;
  label: string;
}

export function ProjectCadVaultTab({ projectId }: { projectId: string }) {
  const [tree, setTree] = useState<ProjectCadTreeResponse | null>(null);
  const [docsPage, setDocsPage] = useState<PaginatedCadDocumentsResponse | null>(
    null
  );
  const [expandedProducts, setExpandedProducts] = useState<Record<string, boolean>>(
    {}
  );

  // Active Folder & Table Filters
  const [selection, setSelection] = useState<FolderSelection>({
    scope: "ALL",
    productId: null,
    partId: null,
    subFolder: null,
    label: "All Project CAD Files",
  });
  const [formatFilter, setFormatFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [latestOnly, setLatestOnly] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  const [isLoadingTree, setIsLoadingTree] = useState(true);
  const [isLoadingDocs, setIsLoadingDocs] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Modals & Drawers
  const [showNewProductModal, setShowNewProductModal] = useState(false);
  const [partModalProductId, setPartModalProductId] = useState<string | null>(
    null
  );
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [inspectDoc, setInspectDoc] = useState<CadDocumentOut | null>(null);

  const loadTree = useCallback(
    async (refresh = false) => {
      setIsLoadingTree(true);
      try {
        const { data } = await apiClient.get<ProjectCadTreeResponse>(
          `/projects/${projectId}/cad/tree`,
          { params: { refresh } }
        );
        setTree(data);
        setExpandedProducts((prev) => {
          const next = { ...prev };
          for (const p of data.products) {
            if (next[p.id] === undefined) next[p.id] = true;
          }
          return next;
        });
      } catch (err) {
        setError(parseApiError(err).message);
      } finally {
        setIsLoadingTree(false);
      }
    },
    [projectId]
  );

  const loadDocuments = useCallback(async () => {
    setIsLoadingDocs(true);
    setError(null);
    try {
      const params: Record<string, string | number | boolean> = {
        page,
        page_size: 20,
        latest_only: latestOnly,
      };
      if (selection.scope === "PRODUCT" && selection.productId) {
        params.category = "PRODUCT";
        params.product_id = selection.productId;
      } else if (selection.scope === "PART" && selection.partId) {
        params.category = "PART";
        params.product_id = selection.productId!;
        params.part_id = selection.partId;
      }
      if (selection.subFolder) params.sub_folder = selection.subFolder;
      if (formatFilter !== "ALL") params.cad_format = formatFilter;
      if (statusFilter !== "ALL") params.status = statusFilter;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const { data } = await apiClient.get<PaginatedCadDocumentsResponse>(
        `/projects/${projectId}/cad/documents`,
        { params }
      );
      setDocsPage(data);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setIsLoadingDocs(false);
    }
  }, [
    projectId,
    page,
    latestOnly,
    selection,
    formatFilter,
    statusFilter,
    searchQuery,
  ]);

  useEffect(() => {
    void loadTree(false);
  }, [loadTree]);

  useEffect(() => {
    void loadDocuments();
  }, [loadDocuments]);

  async function handleQuickDownload(doc: CadDocumentOut) {
    if (downloadingId) return;
    setDownloadingId(doc.id);
    try {
      const { data } = await apiClient.get<CadSignedDownloadResponse>(
        `/cad/documents/${doc.id}/download-url`
      );
      window.open(data.download_url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setDownloadingId(null);
    }
  }

  const products = tree?.products || [];
  const documents = docsPage?.items || [];

  const defaultUploadCategory: CadCategory =
    selection.scope === "PRODUCT" ? "PRODUCT" : "PART";

  return (
    <div className="space-y-4">
      {/* Top Vault Action & Telemetry Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6F5FC] text-[#0077B3]">
              <FolderTree className="h-4 w-4" />
            </span>
            <div>
              <p className="font-extrabold text-[#2B2A29]">
                Product &amp; Child-Part CAD Vault
              </p>
              <p className="font-mono text-[10px] text-slate-500">
                {tree?.root_cloudinary_path || "Loading Cloudinary root..."}
              </p>
            </div>
          </div>

          <div className="hidden h-7 w-px bg-slate-200 sm:block" />

          <div className="flex items-center gap-4 font-mono text-[11px] text-slate-600">
            <span>
              <strong className="text-[#2B2A29]">{tree?.total_products ?? 0}</strong>{" "}
              Products
            </span>
            <span>
              <strong className="text-[#2B2A29]">{tree?.total_parts ?? 0}</strong>{" "}
              Parts
            </span>
            <span>
              <strong className="text-[#2B2A29]">{tree?.total_documents ?? 0}</strong>{" "}
              Files
            </span>
            <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 font-bold text-slate-700">
              <HardDrive className="h-3 w-3 text-[#0095D9]" />
              {formatBytes(tree?.total_storage_bytes ?? 0)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              void loadTree(true);
              void loadDocuments();
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 font-semibold text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Sync
          </button>

          <PermissionGate permission={PERMISSIONS.CAD_UPLOAD}>
            <button
              type="button"
              onClick={() => setShowNewProductModal(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 font-semibold text-slate-700 hover:bg-slate-50"
            >
              <FolderPlus className="h-3.5 w-3.5 text-[#0095D9]" />
              + Product
            </button>

            <button
              type="button"
              disabled={products.length === 0}
              onClick={() =>
                setPartModalProductId(selection.productId || products[0]?.id || null)
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <Layers className="h-3.5 w-3.5 text-[#16A34A]" />
              + Child Part
            </button>

            <button
              type="button"
              disabled={products.length === 0}
              onClick={() => setShowUploadModal(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0095D9] px-4 font-semibold text-white hover:bg-[#0077B3] disabled:opacity-40"
            >
              <UploadCloud className="h-4 w-4" />
              Upload CAD
            </button>
          </PermissionGate>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#E31E24]/30 bg-[#FDECEC] px-4 py-3 text-xs font-medium text-[#B9151A]">
          {error}
        </div>
      )}

      {/* Split-Pane Explorer: Left Folder Tree + Right Document Grid */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left 4 Cols: Hierarchical Product -> Child Part Tree */}
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs lg:col-span-4">
          <button
            type="button"
            onClick={() => {
              setPage(1);
              setSelection({
                scope: "ALL",
                productId: null,
                partId: null,
                subFolder: null,
                label: "All Project CAD Files",
              });
            }}
            className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-extrabold transition ${
              selection.scope === "ALL"
                ? "bg-[#E6F5FC] text-[#0077B3]"
                : "text-[#2B2A29] hover:bg-slate-50"
            }`}
          >
            <span>All Vault Files ({tree?.total_documents ?? 0})</span>
            <span className="font-mono text-[10px] text-slate-500">
              {formatBytes(tree?.total_storage_bytes ?? 0)}
            </span>
          </button>

          <div className="mt-3 space-y-2">
            {isLoadingTree ? (
              <div className="space-y-2">
                {[1, 2].map((n) => (
                  <div
                    key={n}
                    className="h-20 animate-pulse rounded-lg bg-slate-100"
                  />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No Product folders yet. Click <strong>+ Product</strong> to initialize the vault tree.
              </div>
            ) : (
              products.map((prod) => {
                const isExpanded = expandedProducts[prod.id] ?? true;
                const isProdSelected =
                  selection.scope === "PRODUCT" && selection.productId === prod.id;

                return (
                  <div
                    key={prod.id}
                    className="rounded-xl border border-slate-200/90 bg-slate-50/50 p-2"
                  >
                    {/* Product Node (Category: PRODUCT) */}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedProducts((prev) => ({
                            ...prev,
                            [prod.id]: !isExpanded,
                          }))
                        }
                        className="rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                      >
                        {isExpanded ? (
                          <ChevronDown className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setPage(1);
                          setSelection({
                            scope: "PRODUCT",
                            productId: prod.id,
                            partId: null,
                            subFolder: null,
                            label: `${prod.product_code} — ${prod.product_name} (Product Assembly)`,
                          });
                        }}
                        className={`flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition ${
                          isProdSelected
                            ? "bg-[#0095D9] font-bold text-white"
                            : "font-bold text-[#2B2A29] hover:bg-white"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-1.5">
                          <Package
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isProdSelected ? "text-white" : "text-[#0095D9]"
                            }`}
                          />
                          <span className="truncate">
                            {prod.product_code} • {prod.product_name}
                          </span>
                        </span>
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] ${
                            isProdSelected
                              ? "bg-white/20 text-white"
                              : "bg-slate-200/80 text-slate-700"
                          }`}
                        >
                          {prod.product_level_doc_count}
                        </span>
                      </button>
                    </div>

                    {/* Nested Child Parts (Category: PART) */}
                    {isExpanded && (
                      <div className="mt-1.5 space-y-1 border-l-2 border-slate-200 pl-4 ml-2.5">
                        {prod.parts.length === 0 ? (
                          <p className="py-1 text-[11px] text-slate-400">
                            No child parts added under this product.
                          </p>
                        ) : (
                          prod.parts.map((part) => {
                            const isPartSelected =
                              selection.scope === "PART" &&
                              selection.partId === part.id;

                            return (
                              <button
                                key={part.id}
                                type="button"
                                onClick={() => {
                                  setPage(1);
                                  setSelection({
                                    scope: "PART",
                                    productId: prod.id,
                                    partId: part.id,
                                    subFolder: null,
                                    label: `${prod.product_code} › ${part.part_number} (${part.part_name})`,
                                  });
                                }}
                                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                                  isPartSelected
                                    ? "bg-[#DCFCE7] font-bold text-[#15803D]"
                                    : "text-slate-700 hover:bg-white"
                                }`}
                              >
                                <span className="flex min-w-0 items-center gap-1.5">
                                  <Layers
                                    className={`h-3.5 w-3.5 shrink-0 ${
                                      isPartSelected
                                        ? "text-[#16A34A]"
                                        : "text-slate-400"
                                    }`}
                                  />
                                  <span className="truncate font-mono text-[11px]">
                                    {part.part_number}
                                  </span>
                                </span>
                                <span className="shrink-0 font-mono text-[10px] text-slate-500">
                                  {part.document_count} •{" "}
                                  {formatBytes(part.total_size_bytes)}
                                </span>
                              </button>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right 8 Cols: Filtered CAD Document Table */}
        <div className="space-y-3 lg:col-span-8">
          {/* Active Breadcrumb & Filter Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 text-xs">
            <div className="font-bold text-[#2B2A29]">{selection.label}</div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setPage(1);
                    setSearchQuery(e.target.value);
                  }}
                  placeholder="Search filename or CAD-ID..."
                  className="h-8 w-44 rounded-lg border border-slate-200 bg-slate-50 pr-2.5 pl-8 outline-none focus:border-[#0095D9] focus:bg-white"
                />
              </div>

              <select
                value={formatFilter}
                onChange={(e) => {
                  setPage(1);
                  setFormatFilter(e.target.value);
                }}
                className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2 font-semibold text-slate-700 outline-none focus:border-[#0095D9]"
              >
                <option value="ALL">All Formats</option>
                <option value="STEP">STEP</option>
                <option value="STP">STP</option>
                <option value="IGES">IGES</option>
                <option value="DWG">DWG</option>
                <option value="DXF">DXF</option>
                <option value="CATPART">CATPART</option>
                <option value="PRT">PRT</option>
                <option value="SLDPRT">SLDPRT</option>
                <option value="PDF">PDF</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setPage(1);
                  setStatusFilter(e.target.value);
                }}
                className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2 font-semibold text-slate-700 outline-none focus:border-[#0095D9]"
              >
                <option value="ALL">All Status</option>
                <option value="DRAFT">Draft</option>
                <option value="UNDER_REVIEW">Under Review</option>
                <option value="RELEASED">Released</option>
                <option value="OBSOLETE">Obsolete</option>
              </select>

              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={latestOnly}
                  onChange={(e) => {
                    setPage(1);
                    setLatestOnly(e.target.checked);
                  }}
                  className="accent-[#0095D9]"
                />
                Latest Rev
              </label>
            </div>
          </div>

          {/* Documents Data Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-600 uppercase">
                    <th className="px-3.5 py-3">CAD File &amp; Code</th>
                    <th className="px-3.5 py-3">Category / Hierarchy</th>
                    <th className="px-3.5 py-3">Format</th>
                    <th className="px-3.5 py-3">Rev</th>
                    <th className="px-3.5 py-3">Size</th>
                    <th className="px-3.5 py-3">Status</th>
                    <th className="px-3.5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isLoadingDocs ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                        Loading CAD files...
                      </td>
                    </tr>
                  ) : documents.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                        No CAD files found in this folder. Click <strong>Upload CAD</strong> to add one.
                      </td>
                    </tr>
                  ) : (
                    documents.map((doc) => (
                      <tr key={doc.id} className="hover:bg-slate-50/80">
                        <td className="px-3.5 py-3">
                          <div className="flex items-start gap-2">
                            <FileCode2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0095D9]" />
                            <div>
                              <p className="font-bold text-[#2B2A29]">
                                {doc.file_name}
                              </p>
                              <p className="font-mono text-[10px] text-slate-400">
                                {doc.doc_code} • {doc.sub_folder} • G-{doc.gate_number}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-3.5 py-3">
                          {doc.category === "PRODUCT" ? (
                            <span className="inline-flex items-center gap-1 rounded bg-[#E6F5FC] px-2 py-0.5 text-[10px] font-bold text-[#0077B3]">
                              PRODUCT • {doc.product_code}
                            </span>
                          ) : (
                            <div>
                              <span className="inline-flex items-center gap-1 rounded bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                                PART • {doc.part_number}
                              </span>
                              <p className="mt-0.5 text-[10px] text-slate-400">
                                of {doc.product_code}
                              </p>
                            </div>
                          )}
                        </td>

                        <td className="px-3.5 py-3 font-mono font-bold text-slate-700">
                          {doc.cad_format}
                        </td>

                        <td className="px-3.5 py-3 font-mono font-bold text-[#0077B3]">
                          {doc.revision_label}
                        </td>

                        <td className="px-3.5 py-3 font-mono text-slate-600">
                          {formatBytes(doc.file_size_bytes)}
                        </td>

                        <td className="px-3.5 py-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              doc.status === "RELEASED"
                                ? "bg-[#DCFCE7] text-[#15803D]"
                                : doc.status === "UNDER_REVIEW"
                                ? "bg-amber-100 text-amber-800"
                                : doc.status === "OBSOLETE"
                                ? "bg-slate-200 text-slate-600"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {doc.status.replaceAll("_", " ")}
                          </span>
                        </td>

                        <td className="px-3.5 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={downloadingId === doc.id}
                              onClick={() => void handleQuickDownload(doc)}
                              title="Download CAD file"
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-[#E6F5FC] hover:text-[#0077B3] disabled:opacity-40"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setInspectDoc(doc)}
                              title="Inspect revisions & governance"
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-[#2B2A29]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Modals & Drawers */}
      <CreateProductFolderModal
        isOpen={showNewProductModal}
        projectId={projectId}
        onClose={() => setShowNewProductModal(false)}
        onCreated={() => void loadTree(true)}
      />

      <CreateChildPartFolderModal
        isOpen={Boolean(partModalProductId)}
        projectId={projectId}
        products={products}
        defaultProductId={partModalProductId}
        onClose={() => setPartModalProductId(null)}
        onCreated={() => void loadTree(true)}
      />

      <UploadCadModal
        isOpen={showUploadModal}
        projectId={projectId}
        products={products}
        defaultCategory={defaultUploadCategory}
        defaultProductId={selection.productId}
        defaultPartId={selection.partId}
        defaultSubFolder={selection.subFolder || undefined}
        onClose={() => setShowUploadModal(false)}
        onUploaded={() => {
          void loadTree(true);
          void loadDocuments();
        }}
      />

      <CadDocumentDrawer
        document={inspectDoc}
        onClose={() => setInspectDoc(null)}
        onMutated={() => {
          void loadTree(true);
          void loadDocuments();
        }}
      />
    </div>
  );
}