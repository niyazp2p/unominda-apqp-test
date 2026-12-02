import React, { Suspense } from "react";
import { ProjectDetailWorkspace } from "@/components/projects/ProjectDetailWorkspace";

function ProjectWorkspaceSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-36 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
      <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
    </div>
  );
}

async function ProjectDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProjectDetailWorkspace projectId={id} />;
}

export default function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<ProjectWorkspaceSkeleton />}>
      <ProjectDetailLoader params={params} />
    </Suspense>
  );
}