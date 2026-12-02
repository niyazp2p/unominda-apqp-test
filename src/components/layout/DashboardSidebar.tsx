"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FolderKanban,
  FileText,
  Table2,
  ListChecks,
  FileSpreadsheet,
  ClipboardCheck,
  Users,
  UserCircle2,
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  ListTodo,
  PersonStanding,
  HardDrive,
} from "lucide-react";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { UNO_MINDA_BRAND } from "@/lib/brand";
import { PERMISSIONS } from "@/lib/rbac";

interface DashboardSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function DashboardSidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: DashboardSidebarProps) {
  const pathname = usePathname();

  const workspaceItems = [
    {
      href: "/dashboard",
      label: "Master Matrix",
      icon: LayoutDashboard,
      active: pathname === "/dashboard",
    },
    {
      href: "/projects",
      label: "All Programs",
      icon: FolderKanban,
      active:
        pathname === "/projects" || Boolean(pathname?.startsWith("/projects/")),
    },
    {
      href: "/requirements",
      label: "Requirements",
      icon: FileText,
      active:
        pathname === "/requirements" ||
        Boolean(pathname?.startsWith("/requirements/")),
    },
    {
      href: "/cad-vault",
      label: "CAD & Storage Vault",
      icon: HardDrive,
      active: Boolean(pathname?.startsWith("/cad-vault")),
    },
    {
      href: "/activities",
      label: "Activities & Tasks",
      icon: ListTodo,
      active: Boolean(pathname?.startsWith("/activities")),
    },
    {
      href: "/observations",
      label: "Action Tickets",
      icon: ClipboardCheck,
      active: Boolean(pathname?.startsWith("/observations")),
    },
  ];

  const employeeworkspaceitems = [
    {
      href: "/employees",
      label: "Employee Management",
      icon: PersonStanding,
      active: Boolean(pathname?.startsWith("/employees")),
    },
  ];

  const tabularViewItems = [
    {
      href: "/tabular/dmp",
      label: "DMP (Tabular)",
      icon: Table2,
      active: Boolean(pathname?.startsWith("/tabular/dmp")),
    },
    {
      href: "/tabular/checklists",
      label: "Checklists (Tabular)",
      icon: ListChecks,
      active: Boolean(pathname?.startsWith("/tabular/checklists")),
    },
    {
      href: "/tabular/sops",
      label: "SOPs Library",
      icon: FileSpreadsheet,
      active: Boolean(pathname?.startsWith("/tabular/sops")),
    },
  ];

  const renderNavItem = (
    item: {
      href: string;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      active: boolean;
    },
    isMobile: boolean
  ) => {
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={isMobile ? onCloseMobile : undefined}
        title={collapsed && !isMobile ? item.label : undefined}
        className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold transition ${
          item.active
            ? "bg-[#0095D9] text-white shadow-xs"
            : "text-white/85 hover:bg-white/10 hover:text-white"
        } ${collapsed && !isMobile ? "justify-center px-2" : ""}`}
      >
        <Icon
          className={`h-4 w-4 shrink-0 ${
            item.active ? "text-white" : "text-slate-300 group-hover:text-white"
          }`}
        />
        {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
      </Link>
    );
  };

  const renderNavContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-[#181B20] text-white select-none">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <Link
          href="/dashboard"
          onClick={isMobile ? onCloseMobile : undefined}
          className="flex items-center gap-3 overflow-hidden"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white p-1">
            <Image
              src={UNO_MINDA_BRAND.logoPath}
              alt="Uno Minda"
              width={32}
              height={20}
              className="object-contain"
              priority
            />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold tracking-wide text-white">
                UNO MINDA
              </p>
              <p className="truncate text-[10px] font-semibold tracking-wider text-[#38BDF8] uppercase">
                Enterprise APQP
              </p>
            </div>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Close menu"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white lg:inline-flex"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {/* Section 1: APQP Workspace */}
        <div>
          {(!collapsed || isMobile) && (
            <p className="mb-2 px-3 text-[10px] font-bold tracking-widest text-slate-400 uppercase">
              APQP Workspace
            </p>
          )}
          <nav className="space-y-1">
            {workspaceItems.map((item) => renderNavItem(item, isMobile))}
          </nav>
        </div>

        {/* Section 2: Employee Management */}
        <div>
          {(!collapsed || isMobile) && (
            <p className="mb-2 px-3 text-[10px] font-bold tracking-widest text-slate-400 uppercase">
              Employee Management
            </p>
          )}
          <nav className="space-y-1">
            {employeeworkspaceitems.map((item) => renderNavItem(item, isMobile))}
          </nav>
        </div>

        {/* Section 3: Tabular Views (DMP, Checklists, SOPs) */}
        <div className="border-t border-white/10 pt-4">
          {(!collapsed || isMobile) && (
            <p className="mb-2 px-3 text-[10px] font-bold tracking-widest text-[#38BDF8] uppercase">
              Tabular Views
            </p>
          )}
          <nav className="space-y-1">
            {tabularViewItems.map((item) => renderNavItem(item, isMobile))}
          </nav>
        </div>

        {/* Section 4: Governance & Account */}
        <div className="border-t border-white/10 pt-4">
          {(!collapsed || isMobile) && (
            <p className="mb-2 px-3 text-[10px] font-bold tracking-widest text-slate-400 uppercase">
              Governance &amp; Account
            </p>
          )}
          <nav className="space-y-1">
            <PermissionGate
              anyOf={[PERMISSIONS.USERS_READ, PERMISSIONS.TEAMS_MANAGE]}
            >
              {renderNavItem(
                {
                  href: "/admin",
                  label: "Team & Access",
                  icon: Users,
                  active: Boolean(pathname?.startsWith("/admin")),
                },
                isMobile
              )}
            </PermissionGate>

            {renderNavItem(
              {
                href: "/profile",
                label: "My Profile & Devices",
                icon: UserCircle2,
                active: pathname === "/profile",
              },
              isMobile
            )}
          </nav>
        </div>
      </div>

      {/* Bottom Compliance Footer */}
      {(!collapsed || isMobile) && (
        <div className="border-t border-white/10 p-3.5">
          <div className="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2 text-[11px] text-white">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#38BDF8]" />
            <div className="min-w-0">
              <p className="truncate font-semibold text-white">
                4-Gate Lock Active
              </p>
              <p className="truncate text-[10px] text-slate-400">
                IATF 16949 / APQP v1
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside
        className={`hidden shrink-0 border-r border-slate-800 transition-all duration-200 lg:block ${
          collapsed ? "w-[72px]" : "w-64"
        }`}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(false)}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-64 max-w-[80vw]">
            {renderNavContent(true)}
          </div>
        </div>
      )}
    </>
  );
}