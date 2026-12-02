"use client";

import React from "react";
import Link from "next/link";
import { ExternalLink, FolderPlus } from "lucide-react";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { GRADE_STYLES, RAG_STYLES } from "@/lib/brand";
import { PERMISSIONS } from "@/lib/rbac";
import {
  CHECKPOINT_STATUS_META,
  type MasterMatrixRowOut,
} from "@/types/dashboard";

const CHECKPOINT_COLUMNS = [
  { key: "CUSTOMER_INPUT_REQ", short: "Cust. Input Req", sop: "SOP_0703_F56" },
  { key: "TEAM_FEASIBILITY", short: "Team Feasibility", sop: "SOP_0703_F57" },
  { key: "DESIGN_MFG_REVIEW_SYS", short: "Design & Mfg Sys", sop: "SOP_0703_F58" },
  { key: "DFMEA_SYSTEM", short: "DFMEA System", sop: "SOP_0703_F59" },
  { key: "DWG_SPEC_SYSTEM", short: "Dwg & Spec Sys", sop: "SOP_0703_F60" },
  { key: "DFMEA_SUBSYSTEM", short: "DFMEA Subsys", sop: "SOP_0703_F61" },
  { key: "DWG_SPEC_SUBSYSTEM", short: "Dwg & Spec Sub", sop: "SOP_0703_F62" },
  { key: "DVP_R", short: "DVP&R Proto/DV/PV", sop: "SOP_0703_F63" },
  { key: "PROTO_CONTROL_PLAN", short: "Proto Control Plan", sop: "SOP_0703_F64" },
  { key: "FINAL_PPAP_RELEASE", short: "Final PPAP & SOP", sop: "SOP_0703_F65" },
] as const;

interface MasterMatrixTableProps {
  rows: MasterMatrixRowOut[];
}

export function MasterMatrixTable({ rows }: MasterMatrixTableProps) {
  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <p className="text-sm font-bold text-slate-700">
          No APQP projects match your current filter.
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Try clearing filters or create a new project to initialize its DMP and Quality Checksheets.
        </p>
        <PermissionGate permission={PERMISSIONS.PROJECT_CREATE}>
          <Link
            href="/projects?create=1"
            className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0095D9] px-4 text-xs font-semibold text-white hover:bg-[#0077B3]"
          >
            <FolderPlus className="h-4 w-4" />
            Create First Project
          </Link>
        </PermissionGate>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1560px] border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-300 bg-slate-100 text-[11px] font-bold text-slate-700">
              <th className="sticky left-0 z-20 w-12 border-r border-slate-200 bg-slate-100 px-2 py-3 text-center">
                S.No
              </th>
              <th className="sticky left-12 z-20 w-56 border-r border-slate-200 bg-slate-100 px-3 py-3 text-left">
                Program / Customer / Model
              </th>
              <th className="w-40 border-r border-slate-200 px-3 py-3 text-left">
                Part No. &amp; Product
              </th>
              <th className="w-36 border-r border-slate-200 px-3 py-3 text-left">
                Owner / Plant / Gate
              </th>
              <th className="w-28 border-r border-slate-300 bg-slate-200/70 px-2.5 py-3 text-left">
                Metric
              </th>

              {CHECKPOINT_COLUMNS.map((col) => (
                <th
                  key={col.key}
                  className="min-w-[116px] border-r border-slate-200 px-2 py-2.5 text-center"
                >
                  <div className="font-bold text-slate-800">{col.short}</div>
                  <div className="mt-0.5 font-mono text-[10px] font-normal text-slate-500">
                    {col.sop}
                  </div>
                </th>
              ))}

              <th className="w-24 border-r border-slate-200 bg-slate-100 px-2 py-3 text-center">
                Total Pts
              </th>
              <th className="w-24 border-r border-slate-200 bg-slate-100 px-2 py-3 text-center">
                Rating %
              </th>
              <th className="sticky right-0 z-20 w-20 bg-slate-100 px-2 py-3 text-center">
                Grade
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-300">
            {rows.map((row) => {
              const cpMap = new Map(
                row.checkpoints.map((c) => [c.checkpoint_key, c])
              );
              const ragMeta = RAG_STYLES[row.rag_status] || RAG_STYLES.YELLOW;
              const gradeClass =
                GRADE_STYLES[row.project_grade] || "bg-slate-600 text-white";

              return (
                <React.Fragment key={row.project_id}>
                  {/* Row 1 of 4: Merged Program Metadata + "Status" row */}
                  <tr className="group bg-white hover:bg-slate-50/60">
                    {/* Sticky S.No + RAG dot */}
                    <td
                      rowSpan={4}
                      className="sticky left-0 z-10 border-r border-b border-slate-200 bg-white px-2 py-3 text-center align-top group-hover:bg-slate-50"
                    >
                      <div className="font-mono font-bold text-slate-700">
                        {row.serial_no}
                      </div>
                      <span
                        title={`Health: ${ragMeta.label}`}
                        className={`mt-2 inline-block h-2.5 w-2.5 rounded-full ${ragMeta.dot}`}
                      />
                    </td>

                    {/* Sticky Program / Customer / Model */}
                    <td
                      rowSpan={4}
                      className="sticky left-12 z-10 border-r border-b border-slate-200 bg-white px-3 py-3 align-top group-hover:bg-slate-50"
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            row.development_type === "BTP"
                              ? "bg-[#DCFCE7] text-[#15803D]"
                              : "bg-[#E6F5FC] text-[#0077B3]"
                          }`}
                        >
                          {row.development_type}
                        </span>
                        <Link
                          href={`/projects/${row.project_id}`}
                          className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#0077B3] hover:underline"
                        >
                          {row.project_code}
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>

                      <p className="mt-1.5 text-xs font-extrabold text-[#2B2A29]">
                        {row.customer_name} • {row.model_name}
                      </p>

                      {row.umkl_code && (
                        <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                          UMKL: {row.umkl_code}
                        </p>
                      )}

                      <div className="mt-2 flex flex-wrap gap-1">
                        <Link
                          href={`/projects/${row.project_id}?tab=dmp`}
                          className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:border-[#0095D9] hover:text-[#0077B3]"
                        >
                          DMP
                        </Link>
                        <Link
                          href={`/projects/${row.project_id}?tab=checklists`}
                          className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:border-[#0095D9] hover:text-[#0077B3]"
                        >
                          SOPs
                        </Link>
                        <Link
                          href={`/projects/${row.project_id}?tab=gates`}
                          className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:border-[#0095D9] hover:text-[#0077B3]"
                        >
                          Gates
                        </Link>
                      </div>
                    </td>

                    {/* Part No. & Minda Product */}
                    <td
                      rowSpan={4}
                      className="border-r border-b border-slate-200 px-3 py-3 align-top"
                    >
                      <p className="font-mono text-[11px] font-semibold text-slate-800">
                        {row.customer_part_numbers.length > 0
                          ? row.customer_part_numbers.join(", ")
                          : "—"}
                      </p>
                      <p className="mt-1 line-clamp-2 text-[11px] text-slate-500">
                        {row.minda_product_names.length > 0
                          ? row.minda_product_names.join(", ")
                          : "Product pending"}
                      </p>
                      <p className="mt-1.5 text-[10px] text-slate-400">
                        MDS: {row.mds_release_status.replace("_", " ")}
                      </p>
                    </td>

                    {/* Owner / Plant / Current Gate */}
                    <td
                      rowSpan={4}
                      className="border-r border-b border-slate-200 px-3 py-3 align-top"
                    >
                      <p className="font-semibold text-slate-800">
                        {row.responsible_dsn_name}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                          {row.plant_location}
                        </span>
                        <span className="rounded bg-[#E6F5FC] px-1.5 py-0.5 text-[10px] font-bold text-[#0077B3]">
                          {row.current_gate_label}
                        </span>
                        <span className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                          Cat {row.category}
                        </span>
                      </div>
                    </td>

                    {/* Metric Label 1: Status */}
                    <td className="border-r border-b border-slate-200 bg-slate-50 px-2.5 py-1.5 font-bold text-slate-700">
                      Status
                    </td>

                    {CHECKPOINT_COLUMNS.map((col) => {
                      const cell = cpMap.get(col.key);
                      const statusKey = cell?.status || "NA";
                      const meta =
                        CHECKPOINT_STATUS_META[statusKey] ||
                        CHECKPOINT_STATUS_META.NA;

                      return (
                        <td
                          key={col.key}
                          className={`border-r border-b border-slate-200 px-2 py-1.5 text-center text-[11px] font-bold ${meta.cellClass}`}
                        >
                          {meta.label}
                        </td>
                      );
                    })}

                    {/* Merged Total Points */}
                    <td
                      rowSpan={4}
                      className="border-r border-b border-slate-200 bg-slate-50/50 px-2 py-3 text-center align-middle"
                    >
                      <div className="font-mono text-sm font-extrabold text-slate-800">
                        {row.total_points}
                      </div>
                      <div className="mt-1 text-[10px] text-slate-500">
                        C:{row.total_closed_points} O:{row.total_open_points}
                      </div>
                    </td>

                    {/* Merged Rating % */}
                    <td
                      rowSpan={4}
                      className="border-r border-b border-slate-200 bg-slate-50/50 px-2 py-3 text-center align-middle"
                    >
                      <span className="font-mono text-sm font-extrabold text-[#2B2A29]">
                        {Number(row.project_rating).toFixed(1)}%
                      </span>
                    </td>

                    {/* Sticky Merged Grade Badge */}
                    <td
                      rowSpan={4}
                      className="sticky right-0 z-10 border-b border-slate-200 bg-white px-2 py-3 text-center align-middle group-hover:bg-slate-50"
                    >
                      <span
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg text-base font-extrabold shadow-2xs ${gradeClass}`}
                      >
                        {row.project_grade}
                      </span>
                    </td>
                  </tr>

                  {/* Row 2 of 4: Open Points */}
                  <tr className="bg-white">
                    <td className="border-r border-b border-slate-200 bg-slate-50 px-2.5 py-1 font-semibold text-slate-600">
                      Open points
                    </td>
                    {CHECKPOINT_COLUMNS.map((col) => {
                      const openPts = cpMap.get(col.key)?.open_points ?? 0;
                      return (
                        <td
                          key={col.key}
                          className={`border-r border-b border-slate-200 px-2 py-1 text-center font-mono text-[11px] ${
                            openPts > 0
                              ? "bg-amber-50 font-bold text-amber-800"
                              : "text-slate-400"
                          }`}
                        >
                          {openPts}
                        </td>
                      );
                    })}
                  </tr>

                  {/* Row 3 of 4: Closed Points */}
                  <tr className="bg-white">
                    <td className="border-r border-b border-slate-200 bg-slate-50 px-2.5 py-1 font-semibold text-slate-600">
                      Closed
                    </td>
                    {CHECKPOINT_COLUMNS.map((col) => {
                      const closedPts = cpMap.get(col.key)?.closed_points ?? 0;
                      return (
                        <td
                          key={col.key}
                          className="border-r border-b border-slate-200 px-2 py-1 text-center font-mono text-[11px] text-slate-700"
                        >
                          {closedPts}
                        </td>
                      );
                    })}
                  </tr>

                  {/* Row 4 of 4: Overdue Points */}
                  <tr className="border-b-2 border-slate-300 bg-white">
                    <td className="border-r border-slate-200 bg-slate-50 px-2.5 py-1 font-semibold text-slate-600">
                      Overdue points
                    </td>
                    {CHECKPOINT_COLUMNS.map((col) => {
                      const overduePts = cpMap.get(col.key)?.overdue_points ?? 0;
                      return (
                        <td
                          key={col.key}
                          className={`border-r border-slate-200 px-2 py-1 text-center font-mono text-[11px] ${
                            overduePts > 0
                              ? "bg-[#E31E24] font-extrabold text-white"
                              : "text-slate-400"
                          }`}
                        >
                          {overduePts}
                        </td>
                      );
                    })}
                  </tr>
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}