"use client";

import React from "react";
import Link from "next/link";
import { FolderKanban, ExternalLink } from "lucide-react";
import type { ProjectSummaryOut } from "@/types/apqp";

interface ProjectSelectorHeaderProps {
  title: string;
  subtitle: string;
  projects: ProjectSummaryOut[];
  selectedProjectId: string;
  onSelectProject: (projectId: string) => void;
  workspaceTab: "dmp" | "checklists";
}

export function ProjectSelectorHeader({
  title,
  subtitle,
  projects,
  selectedProjectId,
  onSelectProject,
  workspaceTab,
}: ProjectSelectorHeaderProps) {
  const activeProject = projects.find((p) => p.id === selectedProjectId);

  return (
    <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 border-l-4 border-l-[#0095D9] bg-white p-5 shadow-xs lg:flex-row lg:items-center">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-[#2B2A29]">
          {title}
        </h1>
        <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-2">
          <FolderKanban className="h-4 w-4 text-[#0095D9]" />
          <select
            value={selectedProjectId}
            onChange={(e) => onSelectProject(e.target.value)}
            className="h-9 min-w-[260px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-[#2B2A29] outline-none focus:border-[#0095D9]"
          >
            {projects.length === 0 ? (
              <option value="">No programs available</option>
            ) : (
              projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.project_code} — {p.customer_name} {p.model_name} ({p.plant_location})
                </option>
              ))
            )}
          </select>
        </div>

        {activeProject && (
          <Link
            href={`/projects/${activeProject.id}?tab=${workspaceTab}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-[#0077B3] hover:bg-[#E6F5FC]"
          >
            Full Project View
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
    </div>
  );
}