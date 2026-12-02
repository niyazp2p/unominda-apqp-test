"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ShieldCheck,
  AlertOctagon,
  Wrench,
  ClipboardCheck,
  CheckCircle2,
} from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { useAuthStore } from "@/store/auth-store";
import type { MasterMatrixRowOut } from "@/types/dashboard";

interface ObservationSummaryItem {
  id: string;
  ticket_number: string;
  issue_description: string;
  target_date: string;
  status: "OPEN" | "OVERDUE" | "CLOSED" | string;
  project_id: string;
  project_code?: string;
}

interface RoleActionBannerProps {
  rows: MasterMatrixRowOut[];
  activePlant: string;
}

export function RoleActionBanner({ rows, activePlant }: RoleActionBannerProps) {
  const user = useAuthStore((s) => s.user);
  const role = user?.role || "";

  const [tickets, setTickets] = useState<ObservationSummaryItem[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);

  const isEngineerOrReviewer =
    role === "DESIGN_ENGINEER" || role === "REVIEWER_NPC";

  useEffect(() => {
    if (!isEngineerOrReviewer || !user?.id) return;

    let cancelled = false;
    setLoadingTickets(true);

    const params: Record<string, string> = {};
    if (role === "DESIGN_ENGINEER") {
      params.assigned_to_id = user.id;
    } else if (activePlant !== "ALL") {
      params.plant_location = activePlant;
    }

    apiClient
      .get<ObservationSummaryItem[]>("/observations", { params })
      .then((res) => {
        if (!cancelled) {
          const activeOnly = (res.data || []).filter(
            (t) => t.status === "OPEN" || t.status === "OVERDUE"
          );
          setTickets(activeOnly.slice(0, 4));
        }
      })
      .catch(() => {
        if (!cancelled) setTickets([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingTickets(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isEngineerOrReviewer, role, user?.id, activePlant]);

  // 1. Design Engineer or NPC Reviewer View -> Action Tickets Queue
  if (isEngineerOrReviewer) {
    const isEngineer = role === "DESIGN_ENGINEER";
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E6F5FC] text-[#0095D9]">
              {isEngineer ? (
                <Wrench className="h-4 w-4" />
              ) : (
                <ClipboardCheck className="h-4 w-4" />
              )}
            </span>
            <div>
              <h2 className="text-xs font-bold text-[#2B2A29] sm:text-sm">
                {isEngineer
                  ? "My Assigned Action Tickets Needing Fix"
                  : "Quality Observations Awaiting Review & Closure"}
              </h2>
              <p className="text-[11px] text-slate-500">
                {isEngineer
                  ? "Submit corrective action plans and evidence links so gates can unlock."
                  : "Verify submitted engineer fixes and close resolved checksheet items."}
              </p>
            </div>
          </div>

          <Link
            href="/observations"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#0077B3] hover:bg-[#E6F5FC]"
          >
            View All Tickets
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loadingTickets ? (
          <div className="mt-3 text-xs text-slate-400">Checking open tickets...</div>
        ) : tickets.length === 0 ? (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#86EFAC] bg-[#DCFCE7]/50 px-3 py-2 text-xs font-medium text-[#15803D]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>No open or overdue tickets right now. Great job!</span>
          </div>
        ) : (
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {tickets.map((t) => {
              const isOverdue = t.status === "OVERDUE";
              return (
                <Link
                  key={t.id}
                  href={`/observations?ticket=${encodeURIComponent(t.ticket_number)}`}
                  className={`rounded-lg border p-3 transition hover:shadow-xs ${
                    isOverdue
                      ? "border-[#FCA5A5] bg-[#FEE2E2]/40"
                      : "border-amber-200 bg-amber-50/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-slate-800">
                      {t.ticket_number}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        isOverdue
                          ? "bg-[#E31E24] text-white"
                          : "bg-amber-200 text-amber-900"
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs text-slate-700">
                    {t.issue_description}
                  </p>
                  <p className="mt-2 text-[10px] font-medium text-slate-500">
                    Target: {t.target_date}
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  // 2. Admin 1 & Admin 2 View -> Programs Ready for Gate Sign-Off
  if (role === "ADMIN_1" || role === "ADMIN_2") {
    const signOffCandidates = rows
      .filter((r) => {
        const currentGateKey = `G${r.current_gate_number}`;
        const gStatus = r.gate_statuses[currentGateKey];
        return (
          gStatus === "PENDING_APPROVAL" ||
          (r.total_open_points === 0 && r.total_overdue_points === 0 && r.rag_status !== "GREEN")
        );
      })
      .slice(0, 4);

    return (
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E6F5FC] text-[#0095D9]">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-xs font-bold text-[#2B2A29] sm:text-sm">
                {role === "ADMIN_1"
                  ? "Programs Ready for Primary Gate Verification (Admin 1)"
                  : "Programs Ready for Final Gate Release (Admin 2)"}
              </h2>
              <p className="text-[11px] text-slate-500">
                Programs with zero open checksheet points awaiting digital gate sign-off.
              </p>
            </div>
          </div>

          <Link
            href="/projects"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#0077B3] hover:bg-[#E6F5FC]"
          >
            All Programs
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {signOffCandidates.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500">
            No gates are currently waiting for your sign-off in {activePlant}.
          </p>
        ) : (
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {signOffCandidates.map((proj) => (
              <Link
                key={proj.project_id}
                href={`/projects/${proj.project_id}?tab=gates`}
                className="rounded-lg border border-[#0095D9]/30 bg-[#E6F5FC]/40 p-3 transition hover:border-[#0095D9]"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-bold text-[#0077B3]">
                    {proj.project_code}
                  </span>
                  <span className="rounded bg-[#0095D9] px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {proj.current_gate_label}
                  </span>
                </div>
                <p className="mt-1 text-xs font-bold text-slate-800">
                  {proj.customer_name} — {proj.model_name}
                </p>
                <p className="mt-1 text-[11px] text-slate-600">
                  Plant: {proj.plant_location} • Owner: {proj.responsible_dsn_name}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    );
  }

  // 3. Super Admin & Management View -> Critical / At-Risk Programs (RED)
  const atRiskProjects = rows.filter((r) => r.rag_status === "RED").slice(0, 4);
  if (atRiskProjects.length === 0) return null;

  return (
    <section className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2]/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FEE2E2] text-[#E31E24]">
            <AlertOctagon className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-xs font-bold text-[#991B1B] sm:text-sm">
              Programs Requiring Attention ({atRiskProjects.length} Flagged Red)
            </h2>
            <p className="text-[11px] text-[#B91C1C]/80">
              Delayed DMP activities or overdue quality checksheet points detected.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {atRiskProjects.map((proj) => (
          <Link
            key={proj.project_id}
            href={`/projects/${proj.project_id}`}
            className="rounded-lg border border-[#FCA5A5] bg-white p-3 transition hover:border-[#E31E24]"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold text-slate-800">
                {proj.project_code}
              </span>
              <span className="rounded bg-[#E31E24] px-1.5 py-0.5 text-[10px] font-bold text-white">
                {proj.total_overdue_points} Overdue
              </span>
            </div>
            <p className="mt-1 text-xs font-bold text-slate-900">
              {proj.customer_name} — {proj.model_name}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {proj.current_gate_label} • Plant {proj.plant_location} • Score{" "}
              {Number(proj.project_rating).toFixed(1)}%
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}