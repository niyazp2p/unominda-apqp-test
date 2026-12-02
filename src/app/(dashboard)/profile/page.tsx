"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Building2,
  Users,
  KeyRound,
  MonitorSmartphone,
  ShieldAlert,
  CheckCircle2,
  AlertCircle,
  Trash2,
  LogOut,
  Save,
} from "lucide-react";
import { apiClient, parseApiError } from "@/lib/api-client";
import { ROLE_LABELS } from "@/lib/rbac";
import { useAuthStore } from "@/store/auth-store";
import type {
  AccountAnonymizeRequest,
  ChangePasswordRequest,
  UserActionResponse,
  UserProfileUpdateRequest,
  UserSessionResponse,
} from "@/types/user";

export default function ProfilePage() {
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);
  const logoutAll = useAuthStore((s) => s.logoutAll);
  const clearAuthState = useAuthStore((s) => s.clearAuthState);

  // Profile Edit State
  const [fullName, setFullName] = useState("");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Password Change State
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Active Sessions State
  const [sessions, setSessions] = useState<UserSessionResponse[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  // Permanent Deactivation State
  const [showDeleteBox, setShowDeleteBox] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name);
      setTimezone(profile.timezone || "Asia/Kolkata");
    }
  }, [profile]);

  const loadSessions = useCallback(async () => {
    setLoadingSessions(true);
    try {
      const { data } = await apiClient.get<UserSessionResponse[]>("/users/me/sessions");
      setSessions(data);
    } catch {
      // Handled gracefully if empty
    } finally {
      setLoadingSessions(false);
    }
  }, []);

  useEffect(() => {
    void refreshProfile();
    void loadSessions();
  }, [refreshProfile, loadSessions]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || savingProfile) return;

    setSavingProfile(true);
    setProfileFeedback(null);

    try {
      const payload: UserProfileUpdateRequest = {
        full_name: fullName.trim(),
        timezone: timezone.trim(),
      };
      await apiClient.patch("/users/me", payload);
      await refreshProfile();
      setProfileFeedback({ type: "success", text: "Your details have been saved." });
    } catch (err) {
      setProfileFeedback({ type: "error", text: parseApiError(err).message });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (savingPassword) return;

    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        type: "error",
        text: "New password and confirmation do not match.",
      });
      return;
    }

    setSavingPassword(true);
    setPasswordFeedback(null);

    try {
      const payload: ChangePasswordRequest = {
        old_password: oldPassword,
        new_password: newPassword,
      };
      const { data } = await apiClient.put<UserActionResponse>(
        "/users/me/password",
        payload
      );
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordFeedback({
        type: "success",
        text: data.detail ? `${data.message} ${data.detail}` : data.message,
      });
      await loadSessions();
    } catch (err) {
      setPasswordFeedback({ type: "error", text: parseApiError(err).message });
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleRevokeSession(sessionId: string) {
    setRevokingId(sessionId);
    try {
      await apiClient.delete(`/users/me/sessions/${sessionId}`);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    } finally {
      setRevokingId(null);
    }
  }

  async function handleSignOutAllDevices() {
    await logoutAll();
    router.replace("/login");
  }

  async function handleDeactivateAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!deletePassword || deletingAccount) return;

    setDeletingAccount(true);
    setDeleteError(null);

    try {
      const payload: AccountAnonymizeRequest = {
        confirm_password: deletePassword,
      };
      await apiClient.delete("/users/me", { data: payload });
      clearAuthState();
      router.replace("/login");
    } catch (err) {
      setDeleteError(parseApiError(err).message);
    } finally {
      setDeletingAccount(false);
    }
  }

  if (!profile) {
    return (
      <div className="py-12 text-center text-xs text-slate-500">
        Loading your profile...
      </div>
    );
  }

  const roleMeta = ROLE_LABELS[profile.role] || {
    label: profile.role,
    badge: "bg-slate-100 text-slate-700 border-slate-200",
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-xl font-extrabold tracking-tight text-[#2B2A29]">
          My Profile &amp; Account Security
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          View your Uno Minda plant assignment, reporting manager, CFT teams, and active sign-ins.
        </p>
      </div>

      {/* Top Row: Work Identity + Reporting Manager & Teams */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Work Identity Card */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-sm font-bold text-[#2B2A29]">
            <User className="h-4 w-4 text-[#0095D9]" />
            Employee Details
          </div>

          <dl className="mt-4 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Employee ID</dt>
              <dd className="font-mono font-bold text-slate-900">{profile.employee_id}</dd>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Work Email</dt>
              <dd className="font-medium text-slate-800">{profile.email}</dd>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Assigned Role</dt>
              <dd>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${roleMeta.badge}`}
                >
                  {roleMeta.label}
                </span>
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Plant Location</dt>
              <dd className="font-semibold text-slate-800">{profile.plant_location}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Department</dt>
              <dd className="font-medium text-slate-800">
                {profile.department || "Not specified"}
              </dd>
            </div>
          </dl>
        </section>

        {/* Reporting Manager & CFT Teams Card */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-sm font-bold text-[#2B2A29]">
            <Building2 className="h-4 w-4 text-[#0095D9]" />
            Reporting Manager &amp; Teams
          </div>

          <div className="mt-4">
            <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
              Reporting Manager (Upline)
            </p>
            {profile.upline_manager ? (
              <div className="mt-1.5 rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs">
                <p className="font-bold text-slate-800">
                  {profile.upline_manager.full_name}{" "}
                  <span className="font-mono text-[11px] font-normal text-slate-500">
                    ({profile.upline_manager.employee_id})
                  </span>
                </p>
                <p className="mt-0.5 text-slate-500">{profile.upline_manager.email}</p>
              </div>
            ) : (
              <p className="mt-1 text-xs text-slate-500">
                Top-level account (no upline manager assigned).
              </p>
            )}
          </div>

          <div className="mt-4">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
              <Users className="h-3.5 w-3.5" />
              Cross-Functional Teams (CFT)
            </p>
            {profile.teams.length > 0 ? (
              <ul className="mt-2 space-y-2">
                {profile.teams.map((t) => (
                  <li
                    key={t.team_id}
                    className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-800">{t.team_name}</p>
                      <p className="text-[11px] text-slate-500">Plant: {t.plant_location}</p>
                    </div>
                    <span className="rounded bg-[#E6F5FC] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0077B3]">
                      {t.discipline}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-xs text-slate-500">
                You are not assigned to any CFT team yet.
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Edit Name & Timezone */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-sm font-bold text-[#2B2A29]">Basic Preferences</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Update how your name appears on DMP revisions and Gate approvals.
        </p>

        {profileFeedback && (
          <FeedbackBanner type={profileFeedback.type} text={profileFeedback.text} />
        )}

        <form onSubmit={handleSaveProfile} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Full Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#0095D9] focus:ring-2 focus:ring-[#0095D9]/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Timezone</label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#0095D9] focus:ring-2 focus:ring-[#0095D9]/20"
            >
              <option value="Asia/Kolkata">Asia/Kolkata (IST — India Plants)</option>
              <option value="Asia/Tokyo">Asia/Tokyo (JST — Kyoraku Japan)</option>
              <option value="UTC">UTC</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#0095D9] px-4 text-xs font-semibold text-white transition hover:bg-[#0077B3] disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {savingProfile ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </section>

      {/* Change Password */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2 text-sm font-bold text-[#2B2A29]">
          <KeyRound className="h-4 w-4 text-[#0095D9]" />
          Change Password
        </div>
        <p className="mt-0.5 text-xs text-slate-500">
          Use at least 8 characters with both letters and numbers. Updating your password signs out your other devices automatically.
        </p>

        {passwordFeedback && (
          <FeedbackBanner type={passwordFeedback.type} text={passwordFeedback.text} />
        )}

        <form onSubmit={handleChangePassword} className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Current Password
            </label>
            <input
              type="password"
              required
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#0095D9] focus:ring-2 focus:ring-[#0095D9]/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#0095D9] focus:ring-2 focus:ring-[#0095D9]/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#0095D9] focus:ring-2 focus:ring-[#0095D9]/20"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={savingPassword}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#2B2A29] px-4 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              {savingPassword ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </section>

      {/* Active Signed-In Devices */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-[#2B2A29]">
              <MonitorSmartphone className="h-4 w-4 text-[#0095D9]" />
              Signed-In Devices
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Review computers or browsers currently signed in to your account.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleSignOutAllDevices()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E31E24]/30 bg-[#FDECEC] px-3 text-xs font-semibold text-[#B9151A] transition hover:bg-[#E31E24] hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out All Devices
          </button>
        </div>

        <div className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
          {loadingSessions ? (
            <div className="p-4 text-xs text-slate-500">Loading active sessions...</div>
          ) : sessions.length === 0 ? (
            <div className="p-4 text-xs text-slate-500">No active sessions found.</div>
          ) : (
            sessions.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-800">
                      {s.device_name || "Web Browser"}
                    </span>
                    {s.is_current && (
                      <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                        This Device
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    IP: <span className="font-mono">{s.ip_address || "Unknown"}</span> • Last
                    active: {new Date(s.last_active_at).toLocaleString()}
                  </p>
                </div>

                {!s.is_current && (
                  <button
                    type="button"
                    disabled={revokingId === s.id}
                    onClick={() => void handleRevokeSession(s.id)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:border-[#E31E24]/30 hover:bg-[#FDECEC] hover:text-[#B9151A]"
                  >
                    <Trash2 className="h-3 w-3" />
                    {revokingId === s.id ? "Ending..." : "Sign Out Device"}
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* Account Deactivation (GDPR / DPDP) */}
      <section className="rounded-xl border border-[#E31E24]/25 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-[#B9151A]">
              <ShieldAlert className="h-4 w-4" />
              Deactivate &amp; Anonymize Account
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Permanently scrubs your personal details while preserving historical Gate sign-off records for plant audit compliance.
            </p>
          </div>

          {!showDeleteBox && (
            <button
              type="button"
              onClick={() => setShowDeleteBox(true)}
              className="rounded-lg border border-[#E31E24]/40 px-3 py-1.5 text-xs font-semibold text-[#B9151A] hover:bg-[#FDECEC]"
            >
              Deactivate Account
            </button>
          )}
        </div>

        {showDeleteBox && (
          <form
            onSubmit={handleDeactivateAccount}
            className="mt-4 rounded-lg border border-[#E31E24]/30 bg-[#FDECEC]/60 p-4"
          >
            <p className="text-xs font-semibold text-[#B9151A]">
              This action cannot be undone. Enter your current password to confirm:
            </p>
            {deleteError && (
              <p className="mt-2 text-xs font-medium text-[#B9151A]">{deleteError}</p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <input
                type="password"
                required
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Enter current password"
                className="h-9 w-64 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 outline-none focus:border-[#E31E24]"
              />
              <button
                type="submit"
                disabled={deletingAccount}
                className="h-9 rounded-lg bg-[#E31E24] px-4 text-xs font-semibold text-white hover:bg-[#B9151A] disabled:opacity-50"
              >
                {deletingAccount ? "Deactivating..." : "Confirm Permanent Deactivation"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDeleteBox(false);
                  setDeletePassword("");
                  setDeleteError(null);
                }}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

function FeedbackBanner({
  type,
  text,
}: {
  type: "success" | "error";
  text: string;
}) {
  const isSuccess = type === "success";
  return (
    <div
      className={`mt-3 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
        isSuccess
          ? "border-[#86EFAC] bg-[#DCFCE7] text-[#15803D]"
          : "border-[#E31E24]/30 bg-[#FDECEC] text-[#B9151A]"
      }`}
    >
      {isSuccess ? (
        <CheckCircle2 className="h-4 w-4 shrink-0" />
      ) : (
        <AlertCircle className="h-4 w-4 shrink-0" />
      )}
      <span>{text}</span>
    </div>
  );
}