"use client";

import React from "react";
import {
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  Layers,
  Eye,
  MoreVertical,
  ArrowRight,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import {
  REQUIREMENT_PRIORITY_META,
  REQUIREMENT_STATUS_META,
  type RequirementOut,
  type RequirementPriority,
  type RequirementStatus,
  type RequirementsOverviewResponse,
} from "@/types/requirements";

interface RequirementsOverviewViewProps {
  overview: RequirementsOverviewResponse;
  trendDays: number;
  onChangeTrendDays: (days: number) => void;
  onViewAllClick: () => void;
  onInspectRequirement: (req: RequirementOut) => void;
  onReviewRequirement: (req: RequirementOut) => void;
  onConvertRequirement: (req: RequirementOut) => void;
  onHistoryRequirement: (req: RequirementOut) => void;
}

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const months = [
    "",
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return `${parts[2]} ${months[Number(parts[1])] || parts[1]} ${parts[0]}`;
}

export function RequirementsOverviewView({
  overview,
  trendDays,
  onChangeTrendDays,
  onViewAllClick,
  onInspectRequirement,
  onReviewRequirement,
  onConvertRequirement,
  onHistoryRequirement,
}: RequirementsOverviewViewProps) {
  const { kpis, trend_series, status_breakdown, recent_requirements } = overview;

  const kpiCards = [
    {
      key: "total_requirements",
      title: "Total Requirements",
      data: kpis.total_requirements,
      icon: FileText,
      cardTint: "bg-[#F0F9FF] border-[#BAE6FD]",
      iconTint: "bg-[#E0F2FE] text-[#0095D9]",
    },
    {
      key: "pending_review",
      title: "Pending Review",
      data: kpis.pending_review,
      icon: Clock,
      cardTint: "bg-[#FFFBEB] border-[#FDE68A]",
      iconTint: "bg-[#FEF3C7] text-[#D97706]",
    },
    {
      key: "approved",
      title: "Approved",
      data: kpis.approved,
      icon: CheckCircle2,
      cardTint: "bg-[#F0FDF4] border-[#BBF7D0]",
      iconTint: "bg-[#DCFCE7] text-[#16A34A]",
    },
    {
      key: "rejected",
      title: "Rejected",
      data: kpis.rejected,
      icon: XCircle,
      cardTint: "bg-[#FEF2F2] border-[#FECACA]",
      iconTint: "bg-[#FEE2E2] text-[#E31E24]",
    },
    {
      key: "converted_to_projects",
      title: "Converted to DMP",
      data: kpis.converted_to_projects,
      icon: Layers,
      cardTint: "bg-[#EEF2FF] border-[#C7D2FE]",
      iconTint: "bg-[#E0E7FF] text-[#4338CA]",
    },
  ];

  // SVG Area Chart geometry
  const chartW = 620;
  const chartH = 190;
  const padL = 34;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;
  const maxTrend = Math.max(10, ...trend_series.map((p) => p.count));
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(maxTrend * t));

  const points = trend_series.map((pt, idx) => {
    const x =
      padL +
      (trend_series.length <= 1
        ? innerW / 2
        : (idx / (trend_series.length - 1)) * innerW);
    const y = padT + innerH - (pt.count / maxTrend) * innerH;
    return { ...pt, x, y };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(
          padT + innerH
        ).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`
      : "";

  // SVG Donut Chart geometry
  const totalCount = kpis.total_requirements?.count ?? 0;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  return (
    <div className="space-y-5">
      {/* 5 KPI Cards Row */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          const count = card.data?.count ?? 0;
          const delta = card.data?.delta_pct ?? 0;
          const isPositive = delta >= 0;

          return (
            <div
              key={card.key}
              className={`flex items-center gap-3.5 rounded-xl border p-4 shadow-2xs ${card.cardTint}`}
            >
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${card.iconTint}`}
              >
                <Icon className="h-5 w-5" />
              </div>

              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-slate-600">
                  {card.title}
                </p>
                <p className="mt-0.5 font-mono text-2xl font-extrabold text-[#2B2A29]">
                  {count}
                </p>
                <div className="mt-0.5 flex items-center gap-1 text-[11px]">
                  <span
                    className={`inline-flex items-center gap-0.5 font-bold ${
                      isPositive ? "text-[#16A34A]" : "text-[#E31E24]"
                    }`}
                  >
                    {isPositive ? (
                      <TrendingUp className="h-3 w-3" />
                    ) : (
                      <TrendingDown className="h-3 w-3" />
                    )}
                    {isPositive ? `+${delta}%` : `${delta}%`}
                  </span>
                  <span className="text-slate-500">vs last 30 days</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Middle Analytics Grid: Requirements Trend + Requirements by Status */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Requirements Trend Area Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-[#2B2A29]">
              Requirements Trend
            </h3>

            <select
              value={trendDays}
              onChange={(e) => onChangeTrendDays(Number(e.target.value))}
              className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-[#0095D9]"
            >
              <option value={7}>Last 7 Days</option>
              <option value={30}>Last 30 Days</option>
              <option value={90}>Last 90 Days</option>
            </select>
          </div>

          <div className="mt-3 w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="h-52 w-full min-w-[480px]"
            >
              <defs>
                <linearGradient id="reqTrendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0095D9" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#0095D9" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid Lines & Y-Axis Ticks */}
              {yTicks.map((tick, idx) => {
                const y = padT + innerH - (tick / maxTrend) * innerH;
                return (
                  <g key={idx}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={chartW - padR}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={padL - 8}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-slate-400 font-mono text-[10px]"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* Area + Stroke */}
              {points.length > 0 && (
                <>
                  <path d={areaPath} fill="url(#reqTrendGrad)" />
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#0095D9"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </>
              )}

              {/* Data Dots & X-Axis Labels */}
              {points.map((pt, idx) => (
                <g key={idx}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="4"
                    fill="#FFFFFF"
                    stroke="#0095D9"
                    strokeWidth="2.2"
                  />
                  <text
                    x={pt.x}
                    y={chartH - 6}
                    textAnchor="middle"
                    className="fill-slate-500 text-[10px] font-medium"
                  >
                    {pt.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* Right: Requirements by Status Donut Chart */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-4">
          <h3 className="text-sm font-extrabold text-[#2B2A29]">
            Requirements by Status
          </h3>

          <div className="my-3 flex flex-wrap items-center justify-center gap-6">
            <div className="relative h-36 w-36 shrink-0">
              <svg viewBox="0 0 140 140" className="-rotate-90">
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="#F1F5F9"
                  strokeWidth="18"
                />
                {totalCount > 0 &&
                  status_breakdown.map((slice) => {
                    const meta =
                      REQUIREMENT_STATUS_META[slice.status as RequirementStatus];
                    const color = meta?.chartColor || "#94A3B8";
                    const dash = (slice.count / totalCount) * circumference;
                    const offset = cumulativeOffset;
                    cumulativeOffset += dash;

                    if (slice.count === 0) return null;

                    return (
                      <circle
                        key={slice.status}
                        cx="70"
                        cy="70"
                        r={radius}
                        fill="none"
                        stroke={color}
                        strokeWidth="18"
                        strokeDasharray={`${dash} ${circumference}`}
                        strokeDashoffset={-offset}
                      />
                    );
                  })}
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-xl font-extrabold text-[#2B2A29]">
                  {totalCount}
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  Total
                </span>
              </div>
            </div>

            {/* Legend */}
            <div className="min-w-[165px] flex-1 space-y-2.5 text-xs">
              {status_breakdown.map((slice) => {
                const meta =
                  REQUIREMENT_STATUS_META[slice.status as RequirementStatus];
                const color = meta?.chartColor || "#94A3B8";
                return (
                  <div
                    key={slice.status}
                    className="flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: color }}
                      />
                      <span className="font-medium text-slate-700">
                        {slice.label}
                      </span>
                    </div>
                    <span className="font-mono font-bold text-slate-800">
                      {slice.count}{" "}
                      <span className="font-normal text-slate-400">
                        ({slice.percentage}%)
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom: Recent Requirements Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <h3 className="text-sm font-extrabold text-[#2B2A29]">
            Recent Requirements
          </h3>

          <button
            type="button"
            onClick={onViewAllClick}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#0095D9] hover:text-[#0077B3]"
          >
            View All Requirements
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {recent_requirements.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No requirements logged for this project yet. Click{" "}
            <strong className="text-slate-700">+ New Requirement</strong> above to add the first specification.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold text-slate-600">
                  <th className="px-5 py-3">Req. ID</th>
                  <th className="px-4 py-3">Requirement Title</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Requested On</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recent_requirements.map((req) => {
                  const prioMeta =
                    REQUIREMENT_PRIORITY_META[
                      req.priority as RequirementPriority
                    ] || REQUIREMENT_PRIORITY_META.MEDIUM;
                  const stMeta =
                    REQUIREMENT_STATUS_META[req.status as RequirementStatus] ||
                    REQUIREMENT_STATUS_META.PENDING_REVIEW;

                  return (
                    <tr
                      key={req.id}
                      className="transition hover:bg-slate-50/80"
                    >
                      <td className="px-5 py-3 font-mono font-bold text-slate-800">
                        {req.req_code}
                      </td>

                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => onInspectRequirement(req)}
                          className="text-left font-bold text-[#2B2A29] hover:text-[#0095D9]"
                        >
                          {req.title}
                        </button>
                        {req.part_number_ref && (
                          <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                            {req.part_number_ref}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-md border px-2.5 py-0.5 text-[11px] font-bold ${prioMeta.badgeClass}`}
                        >
                          {prioMeta.label}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-slate-600">
                        {formatShortDate(req.requested_on)}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex rounded-md border px-2.5 py-0.5 text-[11px] font-bold ${stMeta.badgeClass}`}
                          >
                            {stMeta.label}
                          </span>
                          {req.is_converted && (
                            <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                              Converted
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            title="Inspect & Edit Requirement"
                            onClick={() => onInspectRequirement(req)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-[#E6F5FC] hover:text-[#0095D9]"
                          >
                            <Eye className="h-4 w-4" />
                          </button>

                          <div className="group relative">
                            <button
                              type="button"
                              title="More Actions"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>

                            <div className="invisible absolute right-0 z-20 mt-1 w-44 rounded-xl border border-slate-200 bg-white py-1 text-left shadow-lg group-focus-within:visible group-hover:visible">
                              <button
                                type="button"
                                onClick={() => onInspectRequirement(req)}
                                className="block w-full px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                              >
                                View / Edit Spec
                              </button>
                              <button
                                type="button"
                                onClick={() => onReviewRequirement(req)}
                                className="block w-full px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                              >
                                Review Decision
                              </button>
                              {req.status === "APPROVED" && (
                                <button
                                  type="button"
                                  onClick={() => onConvertRequirement(req)}
                                  className="block w-full px-3.5 py-1.5 text-xs font-semibold text-[#0077B3] hover:bg-[#E6F5FC]/50"
                                >
                                  Convert to DMP Task
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onHistoryRequirement(req)}
                                className="block w-full px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                              >
                                Audit History
                              </button>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}