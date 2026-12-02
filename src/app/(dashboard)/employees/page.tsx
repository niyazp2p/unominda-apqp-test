import React, { Suspense } from "react";
import { EmployeeManagementWorkspace } from "@/components/employees/EmployeeManagementWorkspace";

function EmployeesSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-24 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
      <div className="h-[540px] animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
    </div>
  );
}

export default function EmployeeManagementPage() {
  return (
    <Suspense fallback={<EmployeesSkeleton />}>
      <EmployeeManagementWorkspace />
    </Suspense>
  );
}