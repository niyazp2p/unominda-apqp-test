"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  RefreshCw,
  FileSpreadsheet,
  Plus,
  MapPin,
  Lock,
  Sparkles,
} from "lucide-react";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { UNO_MINDA_BRAND } from "@/lib/brand";
import { downloadAuthenticatedReport } from "@/lib/download";
import { PERMISSIONS, ROLE_LABELS } from "@/lib/rbac";
import { useAuthStore } from "@/store/auth-store";

interface RoleWelcomeHeaderProps {
  activePlant: string;
  onPlantChange: (plant: string) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  cached: boolean;
  generatedAt?: string;
}

const ROLE_SUMMARIES: Record<string, { title: string; subtitle: string }> = {
  SUPER_ADMIN: {
    title: "Global APQP Command Center",
    subtitle:
      "Monitor all Uno Minda plants, unblock stage-gates, and manage users and teams.",
  },
  ADMIN_2: {
    title: "Final Gate Release & Sign-Off Desk",
    subtitle:
      "Review verified projects and give final sign-off to move programs to the next gate.",
  },
  ADMIN_1: {
    title: "Primary Gate Verification Desk",
    subtitle:
      "Check completed DMP plans and closed quality points before giving primary sign-off.",
  },
  REVIEWER_NPC: {
    title: "NPC Quality Audit & Checksheet Desk",
    subtitle:
      "Review SOP checksheets, log open issues, and verify fixes submitted by engineers.",
  },
  DESIGN_ENGINEER: {
    title: "Engineering Execution & DMP Desk",
    subtitle:
      "Keep your Design Micro Plans on schedule and close your assigned action tickets.",
  },
  MANAGEMENT: {
    title: "Executive Portfolio Overview",
    subtitle:
      "Track live program health, grades, and delivery readiness across Uno Minda plants.",
  },
};

export function RoleWelcomeHeader({
  activePlant,
  onPlantChange,
  onRefresh,
  isRefreshing,
  cached,
  generatedAt,
}: RoleWelcomeHeaderProps) {
  const user = useAuthStore((s) => s.user);
  const [isExporting, setIsExporting] = useState(false);
  const [greeting, setGreeting] = useState<string>("Welcome");

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting("Good morning");
    else if (hour < 17) setGreeting("Good afternoon");
    else setGreeting("Good evening");
  }, []);

  const canSwitchPlant =
    user?.role === "SUPER_ADMIN" || user?.plant_location === "ALL";

  const roleInfo = user?.role
    ? ROLE_SUMMARIES[user.role] || {
        title: "Master Matrix Dashboard",
        subtitle: "Track APQP timelines, quality checksheets, and gate approvals.",
      }
    : {
        title: "Master Matrix Dashboard",
        subtitle: "Track APQP timelines, quality checksheets, and gate approvals.",
      };

  const roleBadge = user?.role
    ? ROLE_LABELS[user.role] || {
        label: user.role,
        badge: "bg-slate-100 text-slate-700 border-slate-200",
      }
    : null;

  async function handleExportExcel() {
    if (isExporting) return;
    setIsExporting(true);
    try {
      await downloadAuthenticatedReport(
        "/reports/master-matrix.xlsx",
        `UnoMinda_Master_Matrix_${activePlant}.xlsx`,
        { plant_location: activePlant }
      );
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 border-l-4 border-l-[#0095D9] bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        {/* Left: Personal Greeting + Role Context */}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0095D9]">
              {greeting}, {user?.full_name || "Team Member"}
            </span>
            {roleBadge && (
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${roleBadge.badge}`}
              >
                {roleBadge.label}
              </span>
            )}
            {user?.employee_id && (
              <span className="font-mono text-[11px] text-slate-400">
                ID: {user.employee_id}
              </span>
            )}
          </div>

          <h1 className="mt-1.5 text-xl font-extrabold tracking-tight text-[#2B2A29] sm:text-2xl">
            {roleInfo.title}
          </h1>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            {roleInfo.subtitle}
          </p>

          {generatedAt && (
            <p className="mt-2 text-[11px] text-slate-400">
              Updated {new Date(generatedAt).toLocaleTimeString()} •{" "}
              <span className="font-medium text-slate-500">
                {cached ? "Fast cache view" : "Live database view"}
              </span>
            </p>
          )}
        </div>

        {/* Right: Plant Filter & Quick Actions */}
        <div className="flex flex-col items-start gap-3 sm:items-end">
          {/* Plant Switcher */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
              <MapPin className="h-3.5 w-3.5 text-[#0095D9]" />
              Plant:
            </span>

            {canSwitchPlant ? (
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                {UNO_MINDA_BRAND.plants.map((p) => {
                  const isSelected = activePlant === p.code;
                  return (
                    <button
                      key={p.code}
                      type="button"
                      onClick={() => onPlantChange(p.code)}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                        isSelected
                          ? "bg-[#0095D9] text-white shadow-2xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {p.code}
                    </button>
                  );
                })}
              </div>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-700">
                <Lock className="h-3 w-3 text-slate-400" />
                {activePlant} (Assigned Plant)
              </span>
            )}
          </div>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[#0095D9] ${
                  isRefreshing ? "animate-spin" : ""
                }`}
              />
              {isRefreshing ? "Refreshing..." : "Refresh Live"}
            </button>

            <button
              type="button"
              onClick={() => void handleExportExcel()}
              disabled={isExporting}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-[#16A34A]/40 hover:bg-[#DCFCE7]/40 hover:text-[#15803D] disabled:opacity-50"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#16A34A]" />
              {isExporting ? "Preparing .xlsx..." : "Export Excel"}
            </button>

            <PermissionGate permission={PERMISSIONS.PROJECT_CREATE}>
              <Link
                href="/projects?create=1"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0095D9] px-3.5 text-xs font-semibold text-white transition hover:bg-[#0077B3]"
              >
                <Plus className="h-4 w-4" />
                New Project
              </Link>
            </PermissionGate>
          </div>
        </div>
      </div>
    </section>
  );
}