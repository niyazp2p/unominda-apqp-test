import React, { Suspense } from "react";
import { ObservationsWorkspace } from "@/components/observations/ObservationsWorkspace";

function ObservationsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-24 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
      <div className="h-14 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
      <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
    </div>
  );
}

export default function ObservationsPage() {
  return (
    <Suspense fallback={<ObservationsSkeleton />}>
      <ObservationsWorkspace />
    </Suspense>
  );
}