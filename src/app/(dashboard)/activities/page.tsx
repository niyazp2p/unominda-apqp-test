import React, { Suspense } from "react";
import { ActivitiesWorkspace } from "@/components/activities/ActivitiesWorkspace";

function ActivitiesSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-24 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
      <div className="grid gap-3 sm:grid-cols-6">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div
            key={n}
            className="h-20 animate-pulse rounded-xl border border-slate-200 bg-slate-50"
          />
        ))}
      </div>
      <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
    </div>
  );
}

export default function ActivitiesPage() {
  return (
    <Suspense fallback={<ActivitiesSkeleton />}>
      <ActivitiesWorkspace />
    </Suspense>
  );
}