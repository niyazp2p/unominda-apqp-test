"use client";

import React, { Suspense, useState } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DashboardSidebar } from "@/components/layout/DashboardSidebar";
import { DashboardTopbar } from "@/components/layout/DashboardTopbar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <AuthGuard>
        <div className="flex min-h-screen bg-white text-[#1E293B]">
          {/* Left Dark Navigation Sidebar */}
          <DashboardSidebar
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />

          {/* Right Main Column: Horizontal Top Header + Pure White Canvas */}
          <div className="flex min-w-0 flex-1 flex-col bg-white">
            <DashboardTopbar
              onOpenMobileMenu={() => setMobileMenuOpen(true)}
            />

            <main className="mx-auto w-full max-w-[1480px] flex-1 bg-white px-4 py-6 sm:px-6">
              {children}
            </main>
          </div>
        </div>
      </AuthGuard>
    </Suspense>
  );
}