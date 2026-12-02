"use client";

import React, { useEffect, useState } from "react";
import { X, FolderPlus, Layers, AlertCircle } from "lucide-react";
import { apiClient, parseApiError } from "@/lib/api-client";
import type { AdminUserSummaryOut, PaginatedUsersResponse } from "@/types/admin";
import type {
  CadPartTreeNode,
  CadPartType,
  CadProductTreeNode,
} from "@/types/cad_storgae";

/* -------------------------------------------------------------------------- */
/* 1. Create Top-Level Product Folder Modal (Category: PRODUCT)               */
/* -------------------------------------------------------------------------- */

export function CreateProductFolderModal({
  isOpen,
  projectId,
  onClose,
  onCreated,
}: {
  isOpen: boolean;
  projectId: string;
  onClose: () => void;
  onCreated: (product: CadProductTreeNode) => void;
}) {
  const [productCode, setProductCode] = useState("");
  const [productName, setProductName] = useState("");
  const [umklCode, setUmklCode] = useState("");
  const [customerProductNumber, setCustomerProductNumber] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
  }, [isOpen]);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!productName.trim() || saving) return;
    setSaving(true);
    setError(null);

    try {
      const { data } = await apiClient.post<CadProductTreeNode>(
        `/projects/${projectId}/cad/products`,
        {
          product_code: productCode.trim() || null,
          product_name: productName.trim(),
          umkl_code: umklCode.trim() || null,
          customer_product_number: customerProductNumber.trim() || null,
          description: description.trim() || null,
        }
      );
      setProductCode("");
      setProductName("");
      setUmklCode("");
      setCustomerProductNumber("");
      setDescription("");
      onCreated(data);
      onClose();
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <FolderPlus className="h-5 w-5 text-[#0095D9]" />
            <div>
              <h3 className="text-sm font-extrabold text-[#2B2A29]">
                Create Product CAD Folder
              </h3>
              <p className="text-[11px] text-slate-500">
                Top-level assembly container (Category: PRODUCT) that holds child Part folders.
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

        {error && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#E31E24]/30 bg-[#FDECEC] px-3 py-2 text-xs font-medium text-[#B9151A]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block font-semibold text-slate-700">
                Product Code{" "}
                <span className="font-normal text-slate-400">(Auto)</span>
              </label>
              <input
                type="text"
                value={productCode}
                onChange={(e) => setProductCode(e.target.value)}
                placeholder="e.g. PRD-001"
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono uppercase outline-none focus:border-[#0095D9]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700">
                Minda Product / Assembly Name *
              </label>
              <input
                type="text"
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="e.g. Y43 ROOF END SPOILER"
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 uppercase outline-none focus:border-[#0095D9]"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-semibold text-slate-700">
                Customer Product No.
              </label>
              <input
                type="text"
                value={customerProductNumber}
                onChange={(e) => setCustomerProductNumber(e.target.value)}
                placeholder="e.g. RR END SPOILER KIT"
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono outline-none focus:border-[#0095D9]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700">
                UMKL Code
              </label>
              <input
                type="text"
                value={umklCode}
                onChange={(e) => setUmklCode(e.target.value)}
                placeholder="e.g. A42103/4/5/6-000800"
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono outline-none focus:border-[#0095D9]"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700">
              Assembly Notes (Optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Master assembly CAD & OEM packaging zone scope"
              className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3.5">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-slate-200 px-4 font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !productName.trim()}
              className="h-9 rounded-lg bg-[#0095D9] px-5 font-semibold text-white hover:bg-[#0077B3] disabled:opacity-50"
            >
              {saving ? "Creating..." : "Create Product Folder"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Create Child Part Folder Modal (Category: PART inside a Product)        */
/* -------------------------------------------------------------------------- */

export function CreateChildPartFolderModal({
  isOpen,
  projectId,
  products,
  defaultProductId,
  onClose,
  onCreated,
}: {
  isOpen: boolean;
  projectId: string;
  products: CadProductTreeNode[];
  defaultProductId?: string | null;
  onClose: () => void;
  onCreated: (part: CadPartTreeNode) => void;
}) {
  const [selectedProductId, setSelectedProductId] = useState(
    defaultProductId || products[0]?.id || ""
  );
  const [partNumber, setPartNumber] = useState("");
  const [partName, setPartName] = useState("");
  const [partType, setPartType] = useState<CadPartType>("3D_COMPONENT");
  const [assignedEngineerId, setAssignedEngineerId] = useState("");
  const [description, setDescription] = useState("");
  const [users, setUsers] = useState<AdminUserSummaryOut[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedProductId(defaultProductId || products[0]?.id || "");
    setError(null);

    apiClient
      .get<PaginatedUsersResponse>("/admin/users", {
        params: { page: 1, page_size: 100, is_active: true },
      })
      .then((res) => setUsers(res.data.items))
      .catch(() => setUsers([]));
  }, [isOpen, defaultProductId, products]);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProductId || !partNumber.trim() || !partName.trim() || saving) {
      return;
    }
    setSaving(true);
    setError(null);

    try {
      const { data } = await apiClient.post<CadPartTreeNode>(
        `/projects/${projectId}/cad/products/${selectedProductId}/parts`,
        {
          part_number: partNumber.trim().toUpperCase(),
          part_name: partName.trim(),
          part_type: partType,
          assigned_engineer_id: assignedEngineerId || null,
          description: description.trim() || null,
        }
      );
      setPartNumber("");
      setPartName("");
      setDescription("");
      onCreated(data);
      onClose();
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-[#16A34A]" />
            <div>
              <h3 className="text-sm font-extrabold text-[#2B2A29]">
                Add Child Part Folder
              </h3>
              <p className="text-[11px] text-slate-500">
                Every Part folder (Category: PART) is nested strictly under its parent Product.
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

        {error && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#E31E24]/30 bg-[#FDECEC] px-3 py-2 text-xs font-medium text-[#B9151A]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-slate-700">
              Parent Product *
            </label>
            <select
              required
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9]"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.product_code} — {p.product_name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-semibold text-slate-700">
                Part Number *
              </label>
              <input
                type="text"
                required
                value={partNumber}
                onChange={(e) => setPartNumber(e.target.value)}
                placeholder="e.g. 83911-55T00-ZAM"
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono uppercase outline-none focus:border-[#0095D9]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700">
                Part Classification *
              </label>
              <select
                value={partType}
                onChange={(e) => setPartType(e.target.value as CadPartType)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9]"
              >
                <option value="3D_COMPONENT">3D Component</option>
                <option value="PLASTIC_MOLD">Plastic Molded Part</option>
                <option value="SHEET_METAL">Sheet Metal / Stamping</option>
                <option value="SUB_ASSEMBLY">Sub-Assembly</option>
                <option value="BOUGHT_OUT">Bought-Out / Z-Part</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700">
              Part Description / Name *
            </label>
            <input
              type="text"
              required
              value={partName}
              onChange={(e) => setPartName(e.target.value)}
              placeholder="e.g. COVER-RR BOR FASCIA CAMERA MTG OPG"
              className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 uppercase outline-none focus:border-[#0095D9]"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700">
              Assigned CAD Engineer (Optional)
            </label>
            <select
              value={assignedEngineerId}
              onChange={(e) => setAssignedEngineerId(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-slate-800 outline-none focus:border-[#0095D9]"
            >
              <option value="">Inherit Project Responsible DSN</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.full_name} ({u.employee_id} • {u.plant_location})
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3.5">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-slate-200 px-4 font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !partNumber.trim() || !partName.trim()}
              className="h-9 rounded-lg bg-[#16A34A] px-5 font-semibold text-white hover:bg-[#15803D] disabled:opacity-50"
            >
              {saving ? "Adding..." : "Create Part Folder"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}