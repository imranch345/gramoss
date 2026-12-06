"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Activity,
  Ban,
  KeyRound,
  Lock,
  Moon,
  ShieldCheck,
  Smartphone,
  Sun,
  User as UserIcon,
} from "lucide-react";
import type { AuditLogDTO, SessionDTO, UserSummary } from "@gramoss/shared";
import { useApp } from "@/components/providers/AppProvider";
import { StoryRingAvatar } from "@/components/feed/StoryRingAvatar";

type SettingsTab =
  | "profile"
  | "privacy"
  | "blocked"
  | "security"
  | "sessions"
  | "audit";

function SettingsContent() {
  const searchParams = useSearchParams();
  const { user, refreshUser, theme, toggleTheme } = useApp();
  const urlTab = (searchParams.get("tab") as SettingsTab) || "profile";
  const [tab, setTab] = useState<SettingsTab>(urlTab);

  useEffect(() => {
    setTab(urlTab);
  }, [urlTab]);

  // Profile state
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [website, setWebsite] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [hiddenWordsText, setHiddenWordsText] = useState("");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 2FA state
  const [totpSecret, setTotpSecret] = useState<string | null>(null);
  const [totpUri, setTotpUri] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [disablePw, setDisablePw] = useState("");

  // Password & Sessions & Audit & Blocked
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [sessions, setSessions] = useState<SessionDTO[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogDTO[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<UserSummary[]>([]);

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName);
      setBio(user.bio);
      setWebsite(user.website);
      setIsPrivate(user.isPrivate);
      setHiddenWordsText(user.hiddenWords.join(", "));
    }
  }, [user]);

  const loadSecurityLists = useCallback(async () => {
    if (!user) return;
    const [sessRes, auditRes, blockRes] = await Promise.all([
      fetch("/api/auth/sessions", { cache: "no-store" }),
      fetch("/api/auth/audit-logs", { cache: "no-store" }),
      fetch("/api/users/blocked", { cache: "no-store" }),
    ]);
    if (sessRes.ok) {
      const s = (await sessRes.json()) as { sessions: SessionDTO[] };
      setSessions(s.sessions);
    }
    if (auditRes.ok) {
      const a = (await auditRes.json()) as { logs: AuditLogDTO[] };
      setAuditLogs(a.logs);
    }
    if (blockRes.ok) {
      const b = (await blockRes.json()) as { blockedUsers: UserSummary[] };
      setBlockedUsers(b.blockedUsers);
    }
  }, [user]);

  useEffect(() => {
    if (tab === "sessions" || tab === "audit" || tab === "blocked") {
      void loadSecurityLists();
    }
  }, [tab, loadSecurityLists]);

  if (!user) {
    return (
      <div className="mx-auto max-w-[500px] p-12 text-center">
        <p className="mb-4 text-sm text-[var(--ig-text-secondary)]">
          Log in to manage your profile and security settings.
        </p>
        <Link
          href="/accounts/login"
          className="rounded-lg bg-[#0095F6] px-5 py-2 text-sm font-semibold text-white"
        >
          Log in
        </Link>
      </div>
    );
  }

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const uploadRes = await fetch("/api/upload", { method: "POST", body: formData });
      const uploadData = (await uploadRes.json()) as { url?: string; error?: string };
      if (!uploadRes.ok || !uploadData.url) {
        setErrorMsg(uploadData.error || "Failed to upload photo");
        return;
      }

      const patchRes = await fetch(`/api/users/${encodeURIComponent(user.username)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarUrl: uploadData.url }),
      });
      if (!patchRes.ok) {
        setErrorMsg("Failed to save profile photo");
        return;
      }
      await refreshUser();
      setStatusMsg("Profile photo updated.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const removeAvatar = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    const patchRes = await fetch(`/api/users/${encodeURIComponent(user.username)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ avatarUrl: null }),
    });
    if (patchRes.ok) {
      await refreshUser();
      setStatusMsg("Profile photo removed.");
    }
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setErrorMsg(null);
    const hiddenWords = hiddenWordsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await fetch(`/api/users/${encodeURIComponent(user.username)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        displayName,
        bio,
        website,
        isPrivate,
        hiddenWords,
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setErrorMsg(data.error || "Update failed");
      return;
    }
    await refreshUser();
    setStatusMsg("Profile and privacy settings saved.");
  };

  const start2FASetup = async () => {
    setErrorMsg(null);
    const res = await fetch("/api/auth/2fa/setup", { method: "POST" });
    if (res.ok) {
      const data = (await res.json()) as { secret: string; otpauthUri: string };
      setTotpSecret(data.secret);
      setTotpUri(data.otpauthUri);
    }
  };

  const verify2FASetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = await fetch("/api/auth/2fa/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: totpCode }),
    });
    const data = (await res.json()) as { backupCodes?: string[]; error?: string };
    if (!res.ok) {
      setErrorMsg(data.error || "Verification failed");
      return;
    }
    setBackupCodes(data.backupCodes ?? []);
    setTotpSecret(null);
    setTotpUri(null);
    setTotpCode("");
    await refreshUser();
    setStatusMsg("Two-Factor Authentication enabled.");
  };

  const disable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = await fetch("/api/auth/2fa/disable", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: disablePw }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setErrorMsg(data.error || "Could not disable 2FA");
      return;
    }
    setDisablePw("");
    await refreshUser();
    setStatusMsg("Two-Factor Authentication disabled.");
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await fetch("/api/auth/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setErrorMsg(data.error || "Could not update password");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setStatusMsg("Password updated and all other sessions logged out.");
  };

  const revokeSession = async (sessionId?: string, revokeAllOthers?: boolean) => {
    await fetch("/api/auth/sessions", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, revokeAllOthers }),
    });
    void loadSecurityLists();
  };

  const unblockUser = async (targetUsername: string) => {
    await fetch(`/api/users/${encodeURIComponent(targetUsername)}/block`, {
      method: "POST",
    });
    void loadSecurityLists();
  };

  const navItems: Array<{ id: SettingsTab; label: string; icon: React.ReactNode }> = [
    { id: "profile", label: "Edit profile", icon: <UserIcon className="h-4 w-4" /> },
    { id: "privacy", label: "Account privacy", icon: <Lock className="h-4 w-4" /> },
    { id: "blocked", label: "Blocked accounts", icon: <Ban className="h-4 w-4" /> },
    { id: "security", label: "Two-factor auth", icon: <ShieldCheck className="h-4 w-4" /> },
    { id: "sessions", label: "Password & devices", icon: <Smartphone className="h-4 w-4" /> },
    { id: "audit", label: "Security activity", icon: <Activity className="h-4 w-4" /> },
  ];

  return (
    <div className="mx-auto max-w-[935px] px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-bold">Settings &amp; Security Center</h1>
        <button
          type="button"
          onClick={toggleTheme}
          className="ig-btn-secondary flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
        </button>
      </div>

      <div
        className="flex flex-col overflow-hidden rounded-xl border md:flex-row"
        style={{ borderColor: "var(--ig-border)" }}
      >
        {/* Left Nav */}
        <aside
          className="w-full border-b p-3 md:w-[240px] md:border-b-0 md:border-r"
          style={{ borderColor: "var(--ig-border)" }}
        >
          <div className="flex gap-1 overflow-x-auto md:flex-col">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setStatusMsg(null);
                  setErrorMsg(null);
                }}
                className={`flex shrink-0 items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm transition-colors ${
                  tab === item.id
                    ? "font-semibold"
                    : "font-medium hover:bg-[var(--ig-hover-surface)]"
                }`}
                style={{
                  backgroundColor: tab === item.id ? "var(--ig-bg-surface)" : undefined,
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </aside>

        {/* Right Panel */}
        <div className="flex-1 p-6">
          {statusMsg && (
            <div className="mb-4 rounded-lg bg-[#0095F6]/15 px-4 py-2.5 text-sm text-[#0095F6]">
              {statusMsg}
            </div>
          )}
          {errorMsg && (
            <div className="mb-4 rounded-lg bg-[#ED4956]/15 px-4 py-2.5 text-sm text-[#ED4956]">
              {errorMsg}
            </div>
          )}

          {tab === "profile" && (
            <form onSubmit={saveProfile} className="max-w-lg space-y-5">
              {/* Instagram Profile Photo Banner */}
              <div
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4"
                style={{ backgroundColor: "var(--ig-bg-surface)" }}
              >
                <div className="flex items-center gap-3.5">
                  <StoryRingAvatar
                    src={user.avatarUrl}
                    username={user.username}
                    size={56}
                  />
                  <div className="leading-tight">
                    <div className="text-sm font-bold">{user.username}</div>
                    <div className="text-xs text-[var(--ig-text-secondary)]">
                      {user.displayName}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {user.avatarUrl && (
                    <button
                      type="button"
                      onClick={removeAvatar}
                      className="rounded-lg px-3 py-1.5 text-xs font-semibold text-[#ED4956] hover:bg-[var(--ig-hover-surface)]"
                    >
                      Remove
                    </button>
                  )}
                  <label className="cursor-pointer rounded-lg bg-[#0095F6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1877F2]">
                    {uploadingAvatar ? "Uploading..." : "Change photo"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold">Full Name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-xl border bg-transparent px-3.5 py-2.5 text-sm focus:outline-none"
                  style={{ borderColor: "var(--ig-border)" }}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold">Website</label>
                <input
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full rounded-xl border bg-transparent px-3.5 py-2.5 text-sm focus:outline-none"
                  style={{ borderColor: "var(--ig-border)" }}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold">Bio</label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={150}
                  className="w-full rounded-xl border bg-transparent px-3.5 py-2.5 text-sm focus:outline-none"
                  style={{ borderColor: "var(--ig-border)" }}
                />
                <div className="mt-1 text-right text-xs text-[var(--ig-text-secondary)]">
                  {bio.length}/150
                </div>
              </div>
              <button
                type="submit"
                className="rounded-lg bg-[#0095F6] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1877F2]"
              >
                Submit
              </button>
            </form>
          )}

          {tab === "privacy" && (
            <form onSubmit={saveProfile} className="max-w-lg space-y-6">
              <div
                className="flex items-start justify-between gap-4 rounded-xl border p-4"
                style={{ borderColor: "var(--ig-border)" }}
              >
                <div>
                  <div className="text-sm font-semibold">Private account</div>
                  <p className="mt-1 text-xs text-[var(--ig-text-secondary)]">
                    When your account is private, only followers you approve can see your
                    photos, reels, and stories.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isPrivate}
                  onClick={() => setIsPrivate((v) => !v)}
                  className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors ${
                    isPrivate ? "bg-[#0095F6]" : "bg-[var(--ig-bg-surface)]"
                  }`}
                >
                  <span
                    className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      isPrivate ? "translate-x-5.5" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold">
                  Hidden Words (comma-separated)
                </label>
                <p className="mb-2 text-xs text-[var(--ig-text-secondary)]">
                  Comments containing these words will be automatically blocked on your posts.
                </p>
                <input
                  type="text"
                  value={hiddenWordsText}
                  onChange={(e) => setHiddenWordsText(e.target.value)}
                  placeholder="spam, scam, ..."
                  className="w-full rounded-xl border bg-transparent px-3.5 py-2.5 text-sm focus:outline-none"
                  style={{ borderColor: "var(--ig-border)" }}
                />
              </div>

              <button
                type="submit"
                className="rounded-lg bg-[#0095F6] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1877F2]"
              >
                Save privacy settings
              </button>
            </form>
          )}

          {tab === "blocked" && (
            <div className="max-w-lg space-y-4">
              <h2 className="text-base font-semibold">Blocked Accounts</h2>
              {blockedUsers.length === 0 ? (
                <p className="text-sm text-[var(--ig-text-secondary)]">
                  You haven&apos;t blocked anyone.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {blockedUsers.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between rounded-xl border p-3"
                      style={{ borderColor: "var(--ig-border)" }}
                    >
                      <Link href={`/${b.username}`} className="flex items-center gap-3">
                        <StoryRingAvatar
                          src={b.avatarUrl}
                          username={b.username}
                          size={40}
                        />
                        <div className="leading-tight">
                          <div className="text-sm font-semibold">{b.username}</div>
                          <div className="text-xs text-[var(--ig-text-secondary)]">
                            {b.displayName}
                          </div>
                        </div>
                      </Link>
                      <button
                        type="button"
                        onClick={() => void unblockUser(b.username)}
                        className="ig-btn-secondary rounded-lg px-3.5 py-1.5 text-xs font-semibold"
                      >
                        Unblock
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "security" && (
            <div className="max-w-lg space-y-6">
              <div className="flex items-center gap-2 text-base font-semibold">
                <KeyRound className="h-5 w-5 text-[#0095F6]" />
                <span>
                  Two-Factor Authentication:{" "}
                  {user.twoFactorEnabled ? "Enabled" : "Disabled"}
                </span>
              </div>

              {backupCodes.length > 0 && (
                <div
                  className="rounded-xl border p-4"
                  style={{ borderColor: "var(--ig-border)" }}
                >
                  <p className="mb-2 text-sm font-semibold">
                    Save your single-use recovery backup codes:
                  </p>
                  <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                    {backupCodes.map((code) => (
                      <div
                        key={code}
                        className="rounded px-2.5 py-1.5"
                        style={{ backgroundColor: "var(--ig-bg-surface)" }}
                      >
                        {code}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!user.twoFactorEnabled ? (
                !totpSecret ? (
                  <button
                    type="button"
                    onClick={start2FASetup}
                    className="rounded-lg bg-[#0095F6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1877F2]"
                  >
                    Enable Authenticator App (TOTP)
                  </button>
                ) : (
                  <form onSubmit={verify2FASetup} className="space-y-4">
                    <div
                      className="rounded-xl border p-4 text-xs"
                      style={{ borderColor: "var(--ig-border)" }}
                    >
                      <p className="mb-2 font-semibold">
                        Add this secret key to your authenticator app (1Password, Google
                        Authenticator, Authy):
                      </p>
                      <code
                        className="block break-all rounded p-2.5 font-mono text-sm"
                        style={{ backgroundColor: "var(--ig-bg-surface)" }}
                      >
                        {totpSecret}
                      </code>
                      {totpUri && (
                        <p className="mt-2 break-all text-[11px] text-[var(--ig-text-secondary)]">
                          URI: {totpUri}
                        </p>
                      )}
                    </div>
                    <input
                      type="text"
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value)}
                      placeholder="Enter 6-digit code"
                      className="w-full rounded-xl border bg-transparent px-3.5 py-2.5 text-sm"
                      style={{ borderColor: "var(--ig-border)" }}
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-[#0095F6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1877F2]"
                    >
                      Verify &amp; Activate
                    </button>
                  </form>
                )
              ) : (
                <form onSubmit={disable2FA} className="space-y-3">
                  <p className="text-xs text-[var(--ig-text-secondary)]">
                    Enter your password to disable 2FA on this account.
                  </p>
                  <input
                    type="password"
                    value={disablePw}
                    onChange={(e) => setDisablePw(e.target.value)}
                    placeholder="Current password"
                    className="w-full rounded-xl border bg-transparent px-3.5 py-2.5 text-sm"
                    style={{ borderColor: "var(--ig-border)" }}
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-[#ED4956] px-5 py-2.5 text-sm font-semibold text-white"
                  >
                    Disable 2FA
                  </button>
                </form>
              )}
            </div>
          )}

          {tab === "sessions" && (
            <div className="space-y-8">
              <form onSubmit={changePassword} className="max-w-md space-y-3">
                <h2 className="text-base font-semibold">Change Password</h2>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Current password"
                  className="w-full rounded-xl border bg-transparent px-3.5 py-2.5 text-sm"
                  style={{ borderColor: "var(--ig-border)" }}
                />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New strong password (8+ chars, upper, lower, digit)"
                  className="w-full rounded-xl border bg-transparent px-3.5 py-2.5 text-sm"
                  style={{ borderColor: "var(--ig-border)" }}
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#0095F6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1877F2]"
                >
                  Change Password
                </button>
              </form>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-base font-semibold">Where you&apos;re logged in</h2>
                  <button
                    type="button"
                    onClick={() => revokeSession(undefined, true)}
                    className="text-xs font-semibold text-[#ED4956]"
                  >
                    Log out of all other devices
                  </button>
                </div>
                <div className="space-y-2">
                  {sessions.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between rounded-xl border p-3.5 text-sm"
                      style={{ borderColor: "var(--ig-border)" }}
                    >
                      <div>
                        <div className="font-semibold">
                          {s.deviceName}{" "}
                          {s.isCurrent && (
                            <span className="ml-1.5 text-xs text-[#2cd447]">Active now</span>
                          )}
                        </div>
                        <div className="text-xs text-[var(--ig-text-secondary)]">
                          IP: {s.ipAddress} · Last active{" "}
                          {new Date(s.lastUsedAt).toLocaleString()}
                        </div>
                      </div>
                      {!s.isCurrent && (
                        <button
                          type="button"
                          onClick={() => revokeSession(s.id, false)}
                          className="text-xs font-semibold text-[#ED4956]"
                        >
                          Revoke
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === "audit" && (
            <div>
              <h2 className="mb-3 text-base font-semibold">Security Audit Log</h2>
              <div className="space-y-2">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs"
                    style={{ borderColor: "var(--ig-border)" }}
                  >
                    <div>
                      <span className="font-mono font-semibold">{log.action}</span>
                      <span className="ml-2 text-[var(--ig-text-secondary)]">
                        IP {log.ipAddress}
                      </span>
                    </div>
                    <span className="text-[var(--ig-text-secondary)]">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading settings...</div>}>
      <SettingsContent />
    </Suspense>
  );
}
