import React, { Suspense } from "react";
import { PortfolioRequirementsWorkspace } from "@/components/requirements/PortfolioRequirementsWorkspace";

function RequirementsPageSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-36 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
      <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
    </div>
  );
}

export default function RequirementsDashboardPage() {
  return (
    <Suspense fallback={<RequirementsPageSkeleton />}>
      <PortfolioRequirementsWorkspace />
    </Suspense>
  );
}