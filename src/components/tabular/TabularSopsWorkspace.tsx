"use client";

import React, { useEffect, useState } from "react";
import { FileSpreadsheet, ChevronDown, ChevronUp } from "lucide-react";
import { apiClient } from "@/lib/api-client";

interface ChecklistTemplateItem {
  id: string;
  item_code: string;
  sort_order: number;
  question_text: string;
  is_mandatory: boolean;
}

interface ChecklistTemplate {
  id: string;
  sop_code: string;
  title: string;
  gate_number: number;
  checkpoint_key: string;
  is_active: boolean;
  items: ChecklistTemplateItem[];
}

export function TabularSopsWorkspace() {
  const [templates, setTemplates] = useState<ChecklistTemplate[]>([]);
  const [gateFilter, setGateFilter] = useState<string>("ALL");
  const [expandedSop, setExpandedSop] = useState<string>("SOP_0703_F57");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get<ChecklistTemplate[]>("/checklist-templates")
      .then((res) => setTemplates(res.data || []))
      .finally(() => setLoading(false));
  }, []);

  const filtered = templates.filter(
    (t) => gateFilter === "ALL" || t.gate_number === Number(gateFilter)
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 border-l-4 border-l-[#0095D9] bg-white p-5 shadow-xs sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#2B2A29]">
            Standard SOP Checksheet Templates (Tabular Library)
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Official Uno Minda Kyoraku Ltd / SCS stage-gate review standards (SOP_0703_F56 – SOP_0703_F65).
          </p>
        </div>

        <select
          value={gateFilter}
          onChange={(e) => setGateFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 outline-none focus:border-[#0095D9]"
        >
          <option value="ALL">All Gates (1–4)</option>
          <option value="1">Gate 1: Requirement Review</option>
          <option value="2">Gate 2: Design Review</option>
          <option value="3">Gate 3: Validation Review</option>
          <option value="4">Gate 4: Release Approval</option>
        </select>
      </div>

      {loading ? (
        <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100 text-[11px] font-bold text-slate-700 uppercase">
                <th className="w-36 px-4 py-3">SOP Code</th>
                <th className="w-24 px-4 py-3 text-center">Gate</th>
                <th className="px-4 py-3">Checksheet Standard Title</th>
                <th className="w-48 px-4 py-3">Matrix Checkpoint</th>
                <th className="w-28 px-4 py-3 text-center">Questions</th>
                <th className="w-28 px-4 py-3 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.map((tpl) => {
                const isExpanded = expandedSop === tpl.sop_code;
                return (
                  <React.Fragment key={tpl.id}>
                    <tr
                      onClick={() =>
                        setExpandedSop(isExpanded ? "" : tpl.sop_code)
                      }
                      className="cursor-pointer bg-white transition hover:bg-slate-50"
                    >
                      <td className="px-4 py-3 font-mono font-extrabold text-[#0077B3]">
                        <span className="inline-flex items-center gap-1.5">
                          <FileSpreadsheet className="h-3.5 w-3.5 text-[#0095D9]" />
                          {tpl.sop_code}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="rounded bg-[#E6F5FC] px-2 py-0.5 text-[11px] font-bold text-[#0077B3]">
                          Gate {tpl.gate_number}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold text-[#2B2A29]">
                        {tpl.title}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                        {tpl.checkpoint_key}
                      </td>
                      <td className="px-4 py-3 text-center font-mono font-bold text-slate-800">
                        {tpl.items.length}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#0077B3]">
                          {isExpanded ? (
                            <>
                              Hide <ChevronUp className="h-3.5 w-3.5" />
                            </>
                          ) : (
                            <>
                              View <ChevronDown className="h-3.5 w-3.5" />
                            </>
                          )}
                        </span>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-slate-50/80">
                        <td colSpan={6} className="px-6 py-4">
                          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                            <table className="w-full border-collapse text-left text-xs">
                              <thead>
                                <tr className="border-b border-slate-200 bg-slate-100 text-[10px] font-bold text-slate-600 uppercase">
                                  <th className="w-16 px-3 py-2 text-center">
                                    Item #
                                  </th>
                                  <th className="px-3 py-2">
                                    Standard Audit Question
                                  </th>
                                  <th className="w-28 px-3 py-2 text-center">
                                    Requirement
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {tpl.items.map((item) => (
                                  <tr key={item.id}>
                                    <td className="px-3 py-2 text-center font-mono font-bold text-slate-700">
                                      {item.item_code}
                                    </td>
                                    <td className="px-3 py-2 text-slate-800">
                                      {item.question_text}
                                    </td>
                                    <td className="px-3 py-2 text-center">
                                      <span className="rounded bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                                        Mandatory
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}