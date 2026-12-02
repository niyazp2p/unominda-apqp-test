"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth-store";
import { ForcePasswordModal } from "./ForcePasswordModal";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const isHydrating = useAuthStore((s) => s.isHydrating);
  const mustChangePassword = useAuthStore((s) => s.mustChangePassword);
  const initializeAuth = useAuthStore((s) => s.initializeAuth);

  useEffect(() => {
    if (!isInitialized && !isHydrating) {
      void initializeAuth();
    }
  }, [isInitialized, isHydrating, initializeAuth]);

  useEffect(() => {
    if (isInitialized && !isHydrating && !isAuthenticated) {
      const currentPath =
        typeof window !== "undefined" ? window.location.pathname : "";
      const nextParam =
        currentPath && currentPath !== "/login"
          ? `?next=${encodeURIComponent(currentPath)}`
          : "";
      router.replace(`/login${nextParam}`);
    }
  }, [isInitialized, isHydrating, isAuthenticated, router]);

  return (
    <>
      {isAuthenticated && mustChangePassword && <ForcePasswordModal />}
      {children}
    </>
  );
}