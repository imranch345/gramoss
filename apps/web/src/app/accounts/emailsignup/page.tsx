"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandWordmark } from "@/components/icons/InstagramIcons";
import { useApp } from "@/components/providers/AppProvider";

export default function SignupPage() {
  const router = useRouter();
  const { refreshUser } = useApp();
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, displayName, username, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Sign up failed");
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
      <div className="w-full max-w-[350px] space-y-3">
        <div
          className="rounded-sm border px-10 pb-8 pt-10"
          style={{
            backgroundColor: "var(--ig-bg-primary)",
            borderColor: "var(--ig-border)",
          }}
        >
          <div className="mb-4 flex justify-center">
            <BrandWordmark />
          </div>
          <p className="mb-6 text-center text-sm font-semibold text-[var(--ig-text-secondary)]">
            Sign up to see photos and videos from your friends.
          </p>

          <form onSubmit={handleSubmit} className="space-y-2.5">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="w-full rounded-[3px] border px-3 py-2 text-xs focus:outline-none"
              style={{
                backgroundColor: "var(--ig-bg-secondary)",
                borderColor: "var(--ig-border)",
              }}
            />
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Full Name"
              className="w-full rounded-[3px] border px-3 py-2 text-xs focus:outline-none"
              style={{
                backgroundColor: "var(--ig-bg-secondary)",
                borderColor: "var(--ig-border)",
              }}
            />
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username"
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
              placeholder="Password (8+ chars, upper, lower, digit)"
              className="w-full rounded-[3px] border px-3 py-2 text-xs focus:outline-none"
              style={{
                backgroundColor: "var(--ig-bg-secondary)",
                borderColor: "var(--ig-border)",
              }}
            />

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full rounded-lg bg-[#0095F6] py-2 text-sm font-semibold text-white hover:bg-[#1877F2] disabled:opacity-50"
            >
              {loading ? "Signing up..." : "Sign up"}
            </button>
          </form>

          {error && (
            <p className="mt-4 text-center text-xs text-[#ED4956]">{error}</p>
          )}
        </div>

        <div
          className="rounded-sm border py-5 text-center text-sm"
          style={{
            backgroundColor: "var(--ig-bg-primary)",
            borderColor: "var(--ig-border)",
          }}
        >
          Have an account?{" "}
          <Link href="/accounts/login" className="font-semibold text-[#0095F6]">
            Log in
          </Link>
        </div>
      </div>
    </div>
  );
}
