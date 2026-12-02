import React, { Suspense } from "react";
import { TabularDmpWorkspace } from "@/components/tabular/TabularDmpWorkspace";

export default function TabularDmpPage() {
  return (
    <Suspense
      fallback={
        <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
      }
    >
      <TabularDmpWorkspace />
    </Suspense>
  );
}