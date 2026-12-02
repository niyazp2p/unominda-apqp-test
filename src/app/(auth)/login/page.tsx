import React, { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";

function LoginFormSkeleton() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
      <div className="h-6 w-48 animate-pulse rounded bg-slate-100" />
      <div className="mt-2 h-4 w-64 animate-pulse rounded bg-slate-100" />
      <div className="mt-6 space-y-4">
        <div className="h-10 w-full animate-pulse rounded-lg bg-slate-100" />
        <div className="h-10 w-full animate-pulse rounded-lg bg-slate-100" />
        <div className="h-10 w-full animate-pulse rounded-lg bg-slate-200" />
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginFormSkeleton />}>
      <LoginForm />
    </Suspense>
  );
}