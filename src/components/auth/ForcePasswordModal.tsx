"use client";

import React, { useState } from "react";
import Image from "next/image";
import { KeyRound, Eye, EyeOff, ShieldAlert, CheckCircle2, LogOut } from "lucide-react";
import { apiClient, parseApiError } from "@/lib/api-client";
import { UNO_MINDA_BRAND } from "@/lib/brand";
import { useAuthStore } from "@/store/auth-store";
import type { ChangePasswordRequest, UserActionResponse } from "@/types/user";

export function ForcePasswordModal() {
  const user = useAuthStore((s) => s.user);
  const markPasswordChanged = useAuthStore((s) => s.markPasswordChanged);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);
  const logout = useAuthStore((s) => s.logout);

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const hasMinLength = newPassword.length >= 8;
  const hasLetter = /[a-zA-Z]/.test(newPassword);
  const hasNumber = /\d/.test(newPassword);
  const isDifferent = newPassword.length > 0 && newPassword !== oldPassword;
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

  const isFormValid =
    oldPassword.length >= 6 &&
    hasMinLength &&
    hasLetter &&
    hasNumber &&
    isDifferent &&
    passwordsMatch;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isFormValid || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const payload: ChangePasswordRequest = {
        old_password: oldPassword,
        new_password: newPassword,
      };
      await apiClient.put<UserActionResponse>("/users/me/password", payload);
      markPasswordChanged();
      await refreshProfile();
    } catch (err) {
      setErrorMessage(parseApiError(err).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 px-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <Image
            src={UNO_MINDA_BRAND.logoPath}
            alt="Uno Minda"
            width={130}
            height={65}
          />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E31E24]/25 bg-[#FDECEC] px-3 py-1 text-xs font-semibold text-[#B9151A]">
            <ShieldAlert className="h-3.5 w-3.5" />
            Action Required
          </span>
        </div>

        <div className="mt-5">
          <div className="flex items-center gap-2 text-[#2B2A29]">
            <KeyRound className="h-5 w-5 text-[#0095D9]" />
            <h2 className="text-lg font-bold tracking-tight">
              Update Temporary Password
            </h2>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Welcome, <span className="font-semibold text-slate-700">{user?.full_name}</span> (
            <span className="font-mono text-slate-700">{user?.employee_id}</span>). Your account is
            currently protected with a temporary administrator password. Set a permanent password
            to unlock the APQP workspace.
          </p>
        </div>

        {errorMessage && (
          <div className="mt-4 rounded-lg border border-[#E31E24]/30 bg-[#FDECEC] px-3.5 py-2.5 text-xs font-medium text-[#B9151A]">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Temporary / Current Password
            </label>
            <div className="relative mt-1">
              <input
                type={showPasswords ? "text" : "password"}
                required
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="Enter current temporary password"
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 pr-10 text-sm text-slate-900 outline-none transition focus:border-[#0095D9] focus:ring-2 focus:ring-[#0095D9]/20"
              />
              <button
                type="button"
                onClick={() => setShowPasswords((v) => !v)}
                className="absolute inset-y-0 right-2.5 flex items-center text-slate-400 hover:text-slate-600"
                aria-label="Toggle password visibility"
              >
                {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              New Permanent Password
            </label>
            <input
              type={showPasswords ? "text" : "password"}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters (letters + numbers)"
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-[#0095D9] focus:ring-2 focus:ring-[#0095D9]/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Confirm New Password
            </label>
            <input
              type={showPasswords ? "text" : "password"}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-[#0095D9] focus:ring-2 focus:ring-[#0095D9]/20"
            />
          </div>

          {/* Live Password Policy Checklist */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
            <p className="mb-1.5 font-semibold text-slate-600">Password Requirements:</p>
            <ul className="space-y-1">
              <PolicyRow met={hasMinLength} text="At least 8 characters long" />
              <PolicyRow met={hasLetter} text="Contains at least one letter (A–Z)" />
              <PolicyRow met={hasNumber} text="Contains at least one number (0–9)" />
              <PolicyRow met={isDifferent} text="Different from temporary password" />
              <PolicyRow met={passwordsMatch} text="Confirmation matches new password" />
            </ul>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>

            <button
              type="submit"
              disabled={!isFormValid || isSubmitting}
              className="inline-flex h-10 flex-1 items-center justify-center rounded-lg bg-[#0095D9] px-5 text-sm font-semibold text-white transition hover:bg-[#0077B3] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? "Updating Password..." : "Activate Account"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function PolicyRow({ met, text }: { met: boolean; text: string }) {
  return (
    <li className={`flex items-center gap-2 ${met ? "text-[#15803D]" : "text-slate-500"}`}>
      <CheckCircle2
        className={`h-3.5 w-3.5 shrink-0 ${met ? "text-[#16A34A]" : "text-slate-300"}`}
      />
      <span>{text}</span>
    </li>
  );
}