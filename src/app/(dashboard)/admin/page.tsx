import React, { Suspense } from "react";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";

function AdminSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-24 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
      <div className="h-12 w-96 animate-pulse rounded-lg bg-slate-100" />
      <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <AdminWorkspace />
    </Suspense>
  );
}