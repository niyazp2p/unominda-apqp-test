"use client";

import React from "react";
import { CHECKPOINT_STATUS_META } from "@/types/dashboard";

const LEGEND_KEYS = [
  "ON_TIME",
  "IN_PROGRESS",
  "DELAYED",
  "POSTPONED",
  "CLOSED_WITH_DELAY",
] as const;

export function CheckpointLegend() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-bold text-slate-600">Status Legend:</span>
        {LEGEND_KEYS.map((key) => {
          const meta = CHECKPOINT_STATUS_META[key];
          return (
            <span
              key={key}
              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
            >
              {meta.label}
            </span>
          );
        })}
      </div>

      <span className="text-[11px] text-slate-500">
        Click any project row to open its DMP Gantt, Checksheets &amp; Gate Sign-Offs
      </span>
    </div>
  );
}