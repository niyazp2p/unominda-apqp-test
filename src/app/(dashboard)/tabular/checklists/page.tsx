import React, { Suspense } from "react";
import { TabularChecklistsWorkspace } from "@/components/tabular/TabularChecklistsWorkspace";

export default function TabularChecklistsPage() {
  return (
    <Suspense
      fallback={
        <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
      }
    >
      <TabularChecklistsWorkspace />
    </Suspense>
  );
}