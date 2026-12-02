"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Eye,
  EyeOff,
  Lock,
  UserCheck,
  AlertCircle,
  Clock,
  ArrowRight,
} from "lucide-react";
import { parseApiError } from "@/lib/api-client";
import { useAuthStore } from "@/store/auth-store";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/dashboard";

  const login = useAuthStore((s) => s.login);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryCountdown, setRetryCountdown] = useState<number>(0);

  useEffect(() => {
    if (isAuthenticated) {
      router.replace(nextPath);
    }
  }, [isAuthenticated, nextPath, router]);

  useEffect(() => {
    if (retryCountdown <= 0) return;
    const timer = setInterval(() => {
      setRetryCountdown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [retryCountdown]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (isLoading || retryCountdown > 0) return;

    setIsLoading(true);
    setErrorMessage(null);

    try {
      await login(identifier, password);
      router.replace(nextPath);
    } catch (err) {
      const parsed = parseApiError(err);
      if (parsed.status === 429) {
        const waitSec = parsed.retryAfterSeconds || 60;
        setRetryCountdown(waitSec);
        setErrorMessage(
          `Too many sign-in attempts. Please wait ${waitSec} seconds before trying again.`
        );
      } else {
        setErrorMessage(parsed.message);
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-[#2B2A29]">
          Sign in to APQP Portal
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Use your Uno Minda Employee ID or corporate email address.
        </p>
      </div>

      {errorMessage && (
        <div
          className={`mt-5 flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-xs font-medium ${
            retryCountdown > 0
              ? "border-amber-300 bg-amber-50 text-amber-900"
              : "border-[#E31E24]/30 bg-[#FDECEC] text-[#B9151A]"
          }`}
        >
          {retryCountdown > 0 ? (
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E31E24]" />
          )}
          <div>
            <p>{errorMessage}</p>
            {retryCountdown > 0 && (
              <p className="mt-1 font-mono text-[11px] font-bold">
                Try again in {retryCountdown}s
              </p>
            )}
          </div>
        </div>
      )}

      <form onSubmit={handleLogin} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="identifier"
            className="block text-xs font-semibold text-slate-700"
          >
            Employee ID or Work Email
          </label>
          <div className="relative mt-1.5">
            <UserCheck className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="identifier"
              type="text"
              autoComplete="username"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="e.g. UM0001 or name@unominda.com"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-[#0095D9] focus:ring-2 focus:ring-[#0095D9]/20"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="password"
              className="block text-xs font-semibold text-slate-700"
            >
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-[#0095D9] hover:text-[#0077B3] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative mt-1.5">
            <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white pr-10 pl-9 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-[#0095D9] focus:ring-2 focus:ring-[#0095D9]/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute inset-y-0 right-2.5 flex items-center text-slate-400 hover:text-slate-600"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading || retryCountdown > 0}
          className="mt-2 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#0095D9] px-5 text-sm font-semibold text-white transition hover:bg-[#0077B3] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Signing in...
            </>
          ) : (
            <>
              Sign In
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <div className="mt-6 rounded-lg border border-slate-100 bg-slate-50 px-3.5 py-3 text-[11px] leading-relaxed text-slate-500">
        <span className="font-semibold text-slate-700">First-time login?</span>{" "}
        Sign in with the temporary password shared by your reporting manager or
        Plant Admin. You will be asked to choose your own password right away.
      </div>
    </div>
  );
}