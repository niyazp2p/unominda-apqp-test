import React, { Suspense } from "react";
import { ProjectsDirectoryWorkspace } from "@/components/projects/ProjectsDirectoryWorkspace";

function ProjectsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-24 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
      <div className="h-14 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
      <div className="grid gap-4 md:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-48 animate-pulse rounded-xl border border-slate-200 bg-slate-50"
          />
        ))}
      </div>
    </div>
  );
}

export default function ProjectsPage() {
  return (
    <Suspense fallback={<ProjectsSkeleton />}>
      <ProjectsDirectoryWorkspace />
    </Suspense>
  );
}