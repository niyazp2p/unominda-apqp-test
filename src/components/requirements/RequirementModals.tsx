"use client";

import React, { useEffect, useState } from "react";
import {
  X,
  Plus,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock,
  GitCommit,
  History,
  FileText,
} from "lucide-react";
import { apiClient, parseApiError } from "@/lib/api-client";
import type { AdminUserSummaryOut, PaginatedUsersResponse } from "@/types/admin";
import {
  REQUIREMENT_CATEGORY_LABELS,
  REQUIREMENT_STATUS_META,
  type RequirementAuditLogOut,
  type RequirementCategory,
  type RequirementOut,
  type RequirementPriority,
  type RequirementReviewDecision,
  type RequirementStatus,
} from "@/types/requirements";

// ---------------------------------------------------------------------------
// 1. + New Requirement Modal
// ---------------------------------------------------------------------------
interface NewRequirementModalProps {
  isOpen: boolean;
  projectId: string;
  partNumbers: string[];
  onClose: () => void;
  onCreated: () => void;
}

export function NewRequirementModal({
  isOpen,
  projectId,
  partNumbers,
  onClose,
  onCreated,
}: NewRequirementModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [partNumberRef, setPartNumberRef] = useState("");
  const [category, setCategory] = useState<RequirementCategory>("ENGINEERING");
  const [priority, setPriority] = useState<RequirementPriority>("MEDIUM");
  const [targetDueDate, setTargetDueDate] = useState("");
  const [assignedReviewerId, setAssignedReviewerId] = useState("");
  const [users, setUsers] = useState<AdminUserSummaryOut[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setTitle("");
    setDescription("");
    setPartNumberRef(partNumbers[0] || "");
    setCategory("ENGINEERING");
    setPriority("MEDIUM");
    setTargetDueDate("");
    setAssignedReviewerId("");
    setErrorMessage(null);

    apiClient
      .get<PaginatedUsersResponse>("/admin/users", {
        params: { page: 1, page_size: 100, is_active: true },
      })
      .then((res) => setUsers(res.data.items))
      .catch(() => setUsers([]));
  }, [isOpen, partNumbers]);

  if (!isOpen) return null;

  async function handleSubmit(submitImmediately: boolean) {
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    setErrorMessage(null);
    try {
      await apiClient.post(`/projects/${projectId}/requirements`, {
        title: title.trim(),
        description: description.trim() || null,
        part_number_ref: partNumberRef.trim() || null,
        category,
        priority,
        submit_immediately: submitImmediately,
        assigned_reviewer_id: assignedReviewerId || null,
        target_due_date: targetDueDate || null,
      });
      onCreated();
      onClose();
    } catch (err) {
      setErrorMessage(parseApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Plus className="h-5 w-5 text-[#0095D9]" />
            <div>
              <h3 className="text-sm font-extrabold text-[#2B2A29]">
                New Project Requirement
              </h3>
              <p className="text-[11px] text-slate-500">
                Capture a business or engineering requirement for initiation review.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3.5 text-xs">
          {errorMessage && (
            <div className="flex items-center gap-2 rounded-lg border border-[#E31E24]/30 bg-[#FDECEC] px-3 py-2 text-[#B9151A]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700">
              Requirement Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. COVER-RR BOR FASCIA CAMERA MTG OPG"
              className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block font-semibold text-slate-700">
                Priority *
              </label>
              <select
                value={priority}
                onChange={(e) =>
                  setPriority(e.target.value as RequirementPriority)
                }
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-800 outline-none focus:border-[#0095D9]"
              >
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as RequirementCategory)
                }
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-slate-800 outline-none focus:border-[#0095D9]"
              >
                {(
                  Object.keys(
                    REQUIREMENT_CATEGORY_LABELS
                  ) as RequirementCategory[]
                ).map((cat) => (
                  <option key={cat} value={cat}>
                    {REQUIREMENT_CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700">
                Part Number
              </label>
              <input
                type="text"
                list="project-part-numbers"
                value={partNumberRef}
                onChange={(e) => setPartNumberRef(e.target.value)}
                placeholder="e.g. 83911-55T00"
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono outline-none focus:border-[#0095D9]"
              />
              <datalist id="project-part-numbers">
                {partNumbers.map((pn) => (
                  <option key={pn} value={pn} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-semibold text-slate-700">
                Preferred Reviewer
              </label>
              <select
                value={assignedReviewerId}
                onChange={(e) => setAssignedReviewerId(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-slate-800 outline-none focus:border-[#0095D9]"
              >
                <option value="">Any Authorized Reviewer</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} ({u.employee_id})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700">
                Target Due Date
              </label>
              <input
                type="date"
                value={targetDueDate}
                onChange={(e) => setTargetDueDate(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700">
              Specification &amp; Acceptance Criteria
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detail dimensional tolerances, material grade, or OEM SOR clause..."
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 outline-none focus:border-[#0095D9]"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-slate-200 px-3.5 font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting || !title.trim()}
              onClick={() => void handleSubmit(false)}
              className="h-9 rounded-lg border border-slate-300 bg-slate-50 px-4 font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Save as Draft
            </button>
            <button
              type="button"
              disabled={submitting || !title.trim()}
              onClick={() => void handleSubmit(true)}
              className="h-9 rounded-lg bg-[#0095D9] px-4 font-semibold text-white hover:bg-[#0077B3] disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Submit for Review"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. Eye-Icon Requirement Detail & Inline Edit Drawer
// ---------------------------------------------------------------------------
interface RequirementDetailDrawerProps {
  requirement: RequirementOut | null;
  onClose: () => void;
  onUpdated: () => void;
  onOpenReview: (req: RequirementOut) => void;
  onOpenConvert: (req: RequirementOut) => void;
  onOpenHistory: (req: RequirementOut) => void;
}

export function RequirementDetailDrawer({
  requirement,
  onClose,
  onUpdated,
  onOpenReview,
  onOpenConvert,
  onOpenHistory,
}: RequirementDetailDrawerProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<RequirementPriority>("MEDIUM");
  const [category, setCategory] = useState<RequirementCategory>("ENGINEERING");
  const [partNumberRef, setPartNumberRef] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!requirement) return;
    setTitle(requirement.title);
    setDescription(requirement.description || "");
    setPriority((requirement.priority as RequirementPriority) || "MEDIUM");
    setCategory((requirement.category as RequirementCategory) || "ENGINEERING");
    setPartNumberRef(requirement.part_number_ref || "");
    setErrorMessage(null);
  }, [requirement]);

  if (!requirement) return null;

  const stMeta =
    REQUIREMENT_STATUS_META[requirement.status as RequirementStatus] ||
    REQUIREMENT_STATUS_META.PENDING_REVIEW;

  async function handleSave(submitForReview = false) {
    if (!requirement || saving) return;
    setSaving(true);
    setErrorMessage(null);
    try {
      await apiClient.patch(`/requirements/${requirement.id}`, {
        title: title.trim(),
        description: description.trim() || null,
        priority,
        category,
        part_number_ref: partNumberRef.trim() || null,
        submit_for_review: submitForReview || undefined,
      });
      onUpdated();
      onClose();
    } catch (err) {
      setErrorMessage(parseApiError(err).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-[#E6F5FC] px-2 py-0.5 font-mono text-xs font-extrabold text-[#0077B3]">
                {requirement.req_code}
              </span>
              <span
                className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${stMeta.badgeClass}`}
              >
                {stMeta.label}
              </span>
              {requirement.is_converted && (
                <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                  Converted to DMP
                </span>
              )}
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Requested by <strong>{requirement.requested_by.full_name}</strong> on{" "}
              {requirement.requested_on}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6 text-xs">
          {errorMessage && (
            <div className="rounded-lg border border-[#E31E24]/30 bg-[#FDECEC] px-3 py-2 text-[#B9151A]">
              {errorMessage}
            </div>
          )}

          {/* Quick Sub-Screen Switchers */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenReview(requirement);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-slate-700 hover:border-[#0095D9] hover:text-[#0077B3]"
            >
              Review Decision
            </button>

            {requirement.status === "APPROVED" && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenConvert(requirement);
                }}
                className="rounded-lg bg-[#0095D9] px-3 py-1.5 font-semibold text-white hover:bg-[#0077B3]"
              >
                Convert to DMP Activity
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenHistory(requirement);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
            >
              <History className="h-3.5 w-3.5" />
              Audit Timeline
            </button>
          </div>

          <div>
            <label className="block font-semibold text-slate-700">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 font-semibold outline-none focus:border-[#0095D9]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block font-semibold text-slate-700">Priority</label>
              <select
                value={priority}
                onChange={(e) =>
                  setPriority(e.target.value as RequirementPriority)
                }
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 outline-none focus:border-[#0095D9]"
              >
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Category</label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as RequirementCategory)
                }
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 outline-none focus:border-[#0095D9]"
              >
                {(
                  Object.keys(
                    REQUIREMENT_CATEGORY_LABELS
                  ) as RequirementCategory[]
                ).map((cat) => (
                  <option key={cat} value={cat}>
                    {REQUIREMENT_CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Part Ref</label>
              <input
                type="text"
                value={partNumberRef}
                onChange={(e) => setPartNumberRef(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono outline-none focus:border-[#0095D9]"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700">
              Specification &amp; Notes
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-3 outline-none focus:border-[#0095D9]"
            />
          </div>

          {requirement.review_remarks && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="font-bold text-slate-800">
                Latest Reviewer Remarks ({requirement.reviewed_by?.full_name || "Reviewer"}):
              </p>
              <p className="mt-1 text-slate-600">{requirement.review_remarks}</p>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-slate-200 px-4 font-semibold text-slate-600"
            >
              Close
            </button>
            {(requirement.status === "DRAFT" ||
              requirement.status === "REJECTED") && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave(true)}
                className="h-9 rounded-lg bg-amber-500 px-4 font-semibold text-white hover:bg-amber-600"
              >
                Resubmit for Review
              </button>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave(false)}
              className="h-9 rounded-lg bg-[#0095D9] px-5 font-semibold text-white hover:bg-[#0077B3]"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. Reviewer Decision Modal (In Review / Approve / Reject)
// ---------------------------------------------------------------------------
interface RequirementReviewModalProps {
  requirement: RequirementOut | null;
  onClose: () => void;
  onReviewed: () => void;
}

export function RequirementReviewModal({
  requirement,
  onClose,
  onReviewed,
}: RequirementReviewModalProps) {
  const [decision, setDecision] = useState<RequirementReviewDecision>("APPROVED");
  const [remarks, setRemarks] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!requirement) return;
    setDecision("APPROVED");
    setRemarks("");
    setErrorMessage(null);
  }, [requirement]);

  if (!requirement) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!requirement || submitting) return;
    setSubmitting(true);
    setErrorMessage(null);
    try {
      await apiClient.post(`/requirements/${requirement.id}/review`, {
        decision,
        remarks: remarks.trim() || null,
      });
      onReviewed();
      onClose();
    } catch (err) {
      setErrorMessage(parseApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-sm font-extrabold text-[#2B2A29]">
            Review Requirement — {requirement.req_code}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
          <p className="font-semibold text-slate-800">{requirement.title}</p>

          {errorMessage && (
            <div className="rounded-lg border border-[#E31E24]/30 bg-[#FDECEC] px-3 py-2 text-[#B9151A]">
              {errorMessage}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                {
                  key: "IN_REVIEW",
                  label: "In Review",
                  icon: Clock,
                  active: "border-[#0095D9] bg-[#E6F5FC] text-[#0077B3]",
                },
                {
                  key: "APPROVED",
                  label: "Approve",
                  icon: CheckCircle2,
                  active: "border-[#16A34A] bg-[#DCFCE7] text-[#15803D]",
                },
                {
                  key: "REJECTED",
                  label: "Reject",
                  icon: XCircle,
                  active: "border-[#E31E24] bg-[#FEE2E2] text-[#B91C1C]",
                },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setDecision(opt.key)}
                  className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 font-bold transition ${
                    decision === opt.key
                      ? opt.active
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div>
            <label className="block font-semibold text-slate-700">
              Review Remarks {decision === "REJECTED" && "*"}
            </label>
            <textarea
              rows={3}
              required={decision === "REJECTED"}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder={
                decision === "REJECTED"
                  ? "Mandatory reason for rejection..."
                  : "Optional feasibility / engineering notes..."
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 outline-none focus:border-[#0095D9]"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-slate-200 px-4 font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-9 rounded-lg bg-[#0095D9] px-5 font-semibold text-white hover:bg-[#0077B3] disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Confirm Decision"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. Convert Approved Requirement to Gate DMP Activity Modal
// ---------------------------------------------------------------------------
interface ConvertRequirementModalProps {
  requirement: RequirementOut | null;
  onClose: () => void;
  onConverted: () => void;
}

export function ConvertRequirementModal({
  requirement,
  onClose,
  onConverted,
}: ConvertRequirementModalProps) {
  const [createDmpActivity, setCreateDmpActivity] = useState(true);
  const [targetGate, setTargetGate] = useState<1 | 2 | 3 | 4>(1);
  const [planStart, setPlanStart] = useState("");
  const [planEnd, setPlanEnd] = useState("");
  const [remarks, setRemarks] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!requirement) return;
    setCreateDmpActivity(true);
    setTargetGate(1);
    setPlanStart("");
    setPlanEnd(requirement.target_due_date || "");
    setRemarks("");
    setErrorMessage(null);
  }, [requirement]);

  if (!requirement) return null;

  async function handleConvert(e: React.FormEvent) {
    e.preventDefault();
    if (!requirement || submitting) return;
    setSubmitting(true);
    setErrorMessage(null);
    try {
      await apiClient.post(`/requirements/${requirement.id}/convert`, {
        create_dmp_activity: createDmpActivity,
        target_gate_number: targetGate,
        plan_start_date: planStart || null,
        plan_end_date: planEnd || null,
        remarks: remarks.trim() || null,
      });
      onConverted();
      onClose();
    } catch (err) {
      setErrorMessage(parseApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <GitCommit className="h-5 w-5 text-[#0095D9]" />
            <h3 className="text-sm font-extrabold text-[#2B2A29]">
              Convert {requirement.req_code} to DMP Execution
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleConvert} className="mt-4 space-y-3.5 text-xs">
          {errorMessage && (
            <div className="rounded-lg border border-[#E31E24]/30 bg-[#FDECEC] px-3 py-2 text-[#B9151A]">
              {errorMessage}
            </div>
          )}

          <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 font-semibold text-slate-800">
            <input
              type="checkbox"
              checked={createDmpActivity}
              onChange={(e) => setCreateDmpActivity(e.target.checked)}
              className="rounded border-slate-300 text-[#0095D9]"
            />
            Create tracked deliverable row in Design Micro Plan (DMP)
          </label>

          {createDmpActivity && (
            <>
              <div>
                <label className="block font-semibold text-slate-700">
                  Target Stage-Gate
                </label>
                <select
                  value={targetGate}
                  onChange={(e) =>
                    setTargetGate(Number(e.target.value) as 1 | 2 | 3 | 4)
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 outline-none focus:border-[#0095D9]"
                >
                  <option value={1}>Gate 1: Requirement Review</option>
                  <option value={2}>Gate 2: Design Review</option>
                  <option value={3}>Gate 3: Validation Review</option>
                  <option value={4}>Gate 4: Release Approval</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700">
                    Plan Start
                  </label>
                  <input
                    type="date"
                    value={planStart}
                    onChange={(e) => setPlanStart(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700">
                    Plan End
                  </label>
                  <input
                    type="date"
                    value={planEnd}
                    onChange={(e) => setPlanEnd(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block font-semibold text-slate-700">
              Conversion Notes
            </label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Optional DMP activity note..."
              className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-[#0095D9]"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-slate-200 px-4 font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-9 rounded-lg bg-[#0095D9] px-5 font-semibold text-white hover:bg-[#0077B3] disabled:opacity-50"
            >
              {submitting ? "Converting..." : "Confirm Conversion"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. Audit History Timeline Drawer
// ---------------------------------------------------------------------------
interface RequirementHistoryDrawerProps {
  requirement: RequirementOut | null;
  onClose: () => void;
}

export function RequirementHistoryDrawer({
  requirement,
  onClose,
}: RequirementHistoryDrawerProps) {
  const [logs, setLogs] = useState<RequirementAuditLogOut[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!requirement) return;
    setLoading(true);
    apiClient
      .get<RequirementAuditLogOut[]>(`/requirements/${requirement.id}/history`)
      .then((res) => setLogs(res.data))
      .catch(() => setLogs([]))
      .finally(() => setLoading(false));
  }, [requirement]);

  if (!requirement) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#0095D9]" />
            <h3 className="text-sm font-extrabold text-[#2B2A29]">
              Audit History — {requirement.req_code}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-6 text-xs">
          {loading ? (
            <p className="text-slate-500">Loading history...</p>
          ) : logs.length === 0 ? (
            <p className="text-slate-500">No audit entries found.</p>
          ) : (
            logs.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded bg-[#E6F5FC] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#0077B3]">
                    {entry.action}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    {new Date(entry.created_at).toLocaleString()}
                  </span>
                </div>
                <p className="mt-1.5 font-semibold text-slate-800">
                  {entry.actor.full_name} ({entry.actor.employee_id})
                </p>
                {entry.remarks && (
                  <p className="mt-1 text-slate-600">{entry.remarks}</p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}