"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  MapPin,
  LogOut,
  UserCircle2,
  ChevronRight,
} from "lucide-react";
import { ROLE_LABELS } from "@/lib/rbac";
import { useAuthStore } from "@/store/auth-store";

interface DashboardTopbarProps {
  onOpenMobileMenu: () => void;
}

function getPageTitle(pathname: string | null): string {
  if (!pathname || pathname === "/dashboard") return "Master Matrix Dashboard";
  if (pathname.startsWith("/projects/")) return "Project Workspace";
  if (pathname.startsWith("/projects")) return "Projects & DMP Directory";
  if (pathname.startsWith("/requirements")) return "Requirements Management";
  if (pathname.startsWith("/cad-vault")) return "CAD & Product Document Vault";
  if (pathname.startsWith("/activities")) return "Activities & Tasks";
  if (pathname.startsWith("/observations")) return "Quality Action Tickets";
  if (pathname.startsWith("/employees")) return "Employee Management";
  if (pathname.startsWith("/admin")) return "Team, Roles & Access";
  if (pathname.startsWith("/profile")) return "My Profile & Security";
  if (pathname.startsWith("/tabular/dmp")) return "DMP (Tabular View)";
  if (pathname.startsWith("/tabular/checklists")) return "Checklists (Tabular View)";
  if (pathname.startsWith("/tabular/sops")) return "SOPs Library (Tabular View)";
  return "APQP Workspace";
}

export function DashboardTopbar({ onOpenMobileMenu }: DashboardTopbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  async function handleSignOut() {
    await logout();
    router.replace("/login");
  }

  const roleMeta = user?.role
    ? ROLE_LABELS[user.role] || {
        label: user.role,
        badge: "bg-slate-100 text-slate-700 border-slate-200",
      }
    : null;

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
      {/* Left: Mobile Menu Button + Breadcrumb */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-1.5 text-xs">
          <span className="hidden font-semibold text-slate-400 sm:inline">
            Uno Minda APQP
          </span>
          <ChevronRight className="hidden h-3.5 w-3.5 text-slate-300 sm:inline" />
          <span className="font-bold text-[#2B2A29]">
            {getPageTitle(pathname)}
          </span>
        </div>
      </div>

      {/* Right: Plant Pill, Role Pill, User Profile & Logout */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {user && (
          <>
            <span className="hidden items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 md:inline-flex">
              <MapPin className="h-3 w-3 text-[#0095D9]" />
              {user.plant_location}
            </span>

            {roleMeta && (
              <span
                className={`hidden rounded-full border px-2.5 py-0.5 text-[11px] font-semibold xl:inline-block ${roleMeta.badge}`}
              >
                {roleMeta.label}
              </span>
            )}

            <Link
              href="/profile"
              className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition ${
                pathname === "/profile"
                  ? "border-[#0095D9] bg-[#E6F5FC] text-[#0077B3]"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <UserCircle2 className="h-4 w-4 text-[#0095D9]" />
              <span className="max-w-[130px] truncate">{user.full_name}</span>
              <span className="hidden font-mono text-[11px] text-slate-400 sm:inline">
                ({user.employee_id})
              </span>
            </Link>
          </>
        )}

        <button
          type="button"
          onClick={() => void handleSignOut()}
          title="Sign out"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-[#E31E24]/30 hover:bg-[#FDECEC] hover:text-[#B9151A]"
        >
          <LogOut className="h-3.5 w-3.5 text-[#E31E24]" />
          <span className="hidden sm:inline">Sign Out</span>
        </button>
      </div>
    </header>
  );
}