"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  MailCheck,
  Send,
  AlertCircle,
} from "lucide-react";
import { apiClient, parseApiError } from "@/lib/api-client";
import type {
  AuthMessageResponse,
  ForgotPasswordRequest,
} from "@/types/auth";

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState("");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedResponse, setSubmittedResponse] =
    useState<AuthMessageResponse | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!identifier.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const payload: ForgotPasswordRequest = {
        identifier: identifier.trim(),
        reason: reason.trim() || null,
      };
      const { data } = await apiClient.post<AuthMessageResponse>(
        "/auth/forgot-password",
        payload
      );
      setSubmittedResponse(data);
    } catch (err) {
      setErrorMessage(parseApiError(err).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (submittedResponse) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-7 text-center shadow-sm sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#DCFCE7] text-[#16A34A]">
          <CheckCircle2 className="h-6 w-6" />
        </div>

        <h1 className="mt-4 text-lg font-extrabold text-[#2B2A29]">
          {submittedResponse.message}
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">
          {submittedResponse.detail ||
            "Your reporting manager or Plant Admin has been notified by email to issue you a temporary password."}
        </p>

        <div className="mt-5 rounded-lg border border-slate-100 bg-slate-50 p-3 text-left text-[11px] text-slate-500">
          <p className="font-semibold text-slate-700">What happens next?</p>
          <ol className="mt-1 list-decimal space-y-1 pl-4">
            <li>Your manager or Plant Admin reviews your reset request.</li>
            <li>They will share a one-time temporary password with you.</li>
            <li>Sign in with that temporary password and set your new password.</li>
          </ol>
        </div>

        <Link
          href="/login"
          className="mt-6 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#0095D9] px-5 text-sm font-semibold text-white transition hover:bg-[#0077B3]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0095D9]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Sign In
      </Link>

      <div className="mt-4 flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E6F5FC] text-[#0095D9]">
          <MailCheck className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-lg font-extrabold tracking-tight text-[#2B2A29]">
            Request Password Reset
          </h1>
          <p className="text-xs text-slate-500">
            Notify your reporting manager to reset your password
          </p>
        </div>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-slate-600">
        For plant security, password resets are approved by your reporting manager or Plant Admin. Enter your Employee ID or work email below to send them an alert.
      </p>

      {errorMessage && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#E31E24]/30 bg-[#FDECEC] px-3.5 py-2.5 text-xs font-medium text-[#B9151A]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E31E24]" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="reset-identifier"
            className="block text-xs font-semibold text-slate-700"
          >
            Employee ID or Work Email
          </label>
          <input
            id="reset-identifier"
            type="text"
            required
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="e.g. UM1003 or ankit@unominda.com"
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-[#0095D9] focus:ring-2 focus:ring-[#0095D9]/20"
          />
        </div>

        <div>
          <label
            htmlFor="reset-reason"
            className="block text-xs font-semibold text-slate-700"
          >
            Short Note for Your Manager{" "}
            <span className="font-normal text-slate-400">(Optional)</span>
          </label>
          <textarea
            id="reset-reason"
            rows={2}
            maxLength={300}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Locked out after workstation change at BWL plant"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-[#0095D9] focus:ring-2 focus:ring-[#0095D9]/20"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting || !identifier.trim()}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#0095D9] px-5 text-sm font-semibold text-white transition hover:bg-[#0077B3] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? (
            "Sending Request..."
          ) : (
            <>
              <Send className="h-4 w-4" />
              Send Reset Request to Manager
            </>
          )}
        </button>
      </form>
    </div>
  );
}