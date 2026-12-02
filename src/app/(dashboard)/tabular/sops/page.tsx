import React, { Suspense } from "react";
import { TabularSopsWorkspace } from "@/components/tabular/TabularSopsWorkspace";

export default function TabularSopsPage() {
  return (
    <Suspense
      fallback={
        <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
      }
    >
      <TabularSopsWorkspace />
    </Suspense>
  );
}