import React, { Suspense } from "react";
import { GlobalCadVaultWorkspace } from "@/components/cad/GlobalCadVaultWorkspace";

function CadVaultSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-24 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-28 animate-pulse rounded-xl border border-slate-200 bg-slate-50"
          />
        ))}
      </div>
      <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
    </div>
  );
}

export default function CadVaultPage() {
  return (
    <Suspense fallback={<CadVaultSkeleton />}>
      <GlobalCadVaultWorkspace />
    </Suspense>
  );
}