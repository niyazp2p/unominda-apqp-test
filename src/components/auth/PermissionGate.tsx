"use client";

import React from "react";
import { useAuthStore } from "@/store/auth-store";
import type { PermissionCode } from "@/types/auth";

interface PermissionGateProps {
  /** Single required permission code (e.g., "gate:approve_admin1") */
  permission?: PermissionCode;
  /** Or match if user holds at least one of these permissions */
  anyOf?: readonly PermissionCode[];
  /** Optional fallback UI when user lacks permission */
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

export function PermissionGate({
  permission,
  anyOf,
  fallback = null,
  children,
}: PermissionGateProps) {
  const can = useAuthStore((s) => s.can);
  const canAny = useAuthStore((s) => s.canAny);

  let allowed = true;

  if (permission) {
    allowed = can(permission);
  } else if (anyOf && anyOf.length > 0) {
    allowed = canAny(anyOf);
  }

  if (!allowed) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}