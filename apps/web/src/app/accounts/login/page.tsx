"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandWordmark } from "@/components/icons/InstagramIcons";
import { useApp } from "@/components/providers/AppProvider";

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser } = useApp();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [needs2FA, setNeeds2FA] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier,
          password,
          ...(needs2FA && totpCode ? { totpCode } : {}),
        }),
      });
      const data = (await res.json()) as {
        requiresTwoFactor?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Login failed");
        return;
      }
      if (data.requiresTwoFactor) {
        setNeeds2FA(true);
        return;
      }
      await refreshUser();
      router.push("/");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="flex w-full max-w-[820px] items-center justify-center gap-12">
        {/* Classic Phone Showcase Mockup */}
        <div
          className="hidden md:flex h-[540px] w-[360px] flex-col justify-between overflow-hidden rounded-[38px] border-[6px] p-4 shadow-2xl"
          style={{
            borderColor: "var(--ig-border)",
            background:
              "linear-gradient(155deg, rgba(214,41,118,0.18), rgba(79,91,213,0.14))",
          }}
        >
          <div className="mx-auto h-5 w-28 rounded-full bg-black/70" />
          <img
            src="https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800&q=80"
            alt="Showcase"
            className="h-[380px] w-full rounded-2xl object-cover shadow-lg"
          />
          <div className="text-center text-xs text-[var(--ig-text-secondary)]">
            Open-Source Web + Mobile Social Platform
          </div>
        </div>

        {/* Auth Card */}
        <div className="w-full max-w-[350px] space-y-3">
          <div
            className="rounded-sm border px-10 pb-8 pt-10"
            style={{
              backgroundColor: "var(--ig-bg-primary)",
              borderColor: "var(--ig-border)",
            }}
          >
            <div className="mb-8 flex justify-center">
              <BrandWordmark />
            </div>

            <form onSubmit={handleSubmit} className="space-y-2.5">
              {!needs2FA ? (
                <>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Username or email"
                    className="w-full rounded-[3px] border px-3 py-2 text-xs focus:outline-none"
                    style={{
                      backgroundColor: "var(--ig-bg-secondary)",
                      borderColor: "var(--ig-border)",
                    }}
                  />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full rounded-[3px] border px-3 py-2 text-xs focus:outline-none"
                    style={{
                      backgroundColor: "var(--ig-bg-secondary)",
                      borderColor: "var(--ig-border)",
                    }}
                  />
                </>
              ) : (
                <div className="space-y-2">
                  <p className="text-center text-xs text-[var(--ig-text-secondary)]">
                    Enter the 6-digit code from your authenticator app or a backup code.
                  </p>
                  <input
                    type="text"
                    required
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value)}
                    placeholder="Security Code"
                    className="w-full rounded-[3px] border px-3 py-2 text-center text-sm tracking-widest focus:outline-none"
                    style={{
                      backgroundColor: "var(--ig-bg-secondary)",
                      borderColor: "var(--ig-border)",
                    }}
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="mt-2 w-full rounded-lg bg-[#0095F6] py-2 text-sm font-semibold text-white hover:bg-[#1877F2] disabled:opacity-50"
              >
                {loading ? "Logging in..." : needs2FA ? "Confirm" : "Log in"}
              </button>
            </form>

            {error && (
              <p className="mt-4 text-center text-xs text-[#ED4956]">{error}</p>
            )}

            <div className="my-5 flex items-center gap-3 text-xs font-semibold text-[var(--ig-text-secondary)]">
              <div className="h-px flex-1 bg-[var(--ig-border)]" />
              OR
              <div className="h-px flex-1 bg-[var(--ig-border)]" />
            </div>

            <button
              type="button"
              onClick={() => {
                setIdentifier("alex.studio");
                setPassword("GramOSS#2026!");
              }}
              className="w-full text-center text-xs font-semibold text-[#0095F6] hover:underline"
            >
              Fill seeded demo credentials (alex.studio)
            </button>
          </div>

          <div
            className="rounded-sm border py-5 text-center text-sm"
            style={{
              backgroundColor: "var(--ig-bg-primary)",
              borderColor: "var(--ig-border)",
            }}
          >
            Don&apos;t have an account?{" "}
            <Link
              href="/accounts/emailsignup"
              className="font-semibold text-[#0095F6]"
            >
              Sign up
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
