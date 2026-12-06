"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Hash, Search, X } from "lucide-react";
import type { UserSummary } from "@gramoss/shared";
import { useApp } from "../providers/AppProvider";
import { VerifiedBadge } from "../icons/InstagramIcons";
import { StoryRingAvatar } from "../feed/StoryRingAvatar";

export function SearchDrawer() {
  const { activeDrawer, setActiveDrawer } = useApp();
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [hashtags, setHashtags] = useState<Array<{ id: string; name: string; postsCount: number }>>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!query.trim()) {
      setUsers([]);
      setHashtags([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        if (res.ok) {
          const data = (await res.json()) as {
            users: UserSummary[];
            hashtags: Array<{ id: string; name: string; postsCount: number }>;
          };
          setUsers(data.users);
          setHashtags(data.hashtags);
        }
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  if (activeDrawer !== "search") return null;

  return (
    <aside
      className="fixed inset-y-0 left-0 z-40 w-full border-r md:left-[72px] md:w-[397px] md:rounded-r-2xl"
      style={{
        backgroundColor: "var(--ig-bg-primary)",
        borderColor: "var(--ig-border)",
        boxShadow: "var(--ig-shadow)",
      }}
    >
      <div className="border-b p-5" style={{ borderColor: "var(--ig-border)" }}>
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-semibold">Search</h2>
          <button
            type="button"
            onClick={() => setActiveDrawer("none")}
            className="md:hidden p-1"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div
          className="flex items-center gap-2 rounded-lg px-3.5 py-2"
          style={{ backgroundColor: "var(--ig-bg-elevated)" }}
        >
          <Search className="h-4 w-4 text-[var(--ig-text-secondary)]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            className="flex-1 bg-transparent text-sm focus:outline-none"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")}>
              <X className="h-4 w-4 text-[var(--ig-text-secondary)]" />
            </button>
          )}
        </div>
      </div>

      <div className="h-[calc(100%-130px)] overflow-y-auto p-3">
        {!query.trim() ? (
          <div className="px-3 py-4 text-sm text-[var(--ig-text-secondary)]">
            Search for creators, friends, or #hashtags.
          </div>
        ) : loading ? (
          <div className="px-3 py-4 text-sm text-[var(--ig-text-secondary)]">
            Searching...
          </div>
        ) : users.length === 0 && hashtags.length === 0 ? (
          <div className="px-3 py-8 text-center text-sm text-[var(--ig-text-secondary)]">
            No results found.
          </div>
        ) : (
          <div className="space-y-1">
            {users.map((u) => (
              <Link
                key={u.id}
                href={`/${u.username}`}
                onClick={() => setActiveDrawer("none")}
                className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-[var(--ig-hover-surface)]"
              >
                <StoryRingAvatar src={u.avatarUrl} username={u.username} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 text-sm font-semibold">
                    <span className="truncate">{u.username}</span>
                    {u.isVerified && <VerifiedBadge className="h-3.5 w-3.5 shrink-0" />}
                  </div>
                  <div className="truncate text-sm text-[var(--ig-text-secondary)]">
                    {u.displayName}
                  </div>
                </div>
              </Link>
            ))}

            {hashtags.map((tag) => (
              <Link
                key={tag.id}
                href={`/explore?tag=${encodeURIComponent(tag.name)}`}
                onClick={() => setActiveDrawer("none")}
                className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-[var(--ig-hover-surface)]"
              >
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-full border"
                  style={{ borderColor: "var(--ig-border)" }}
                >
                  <Hash className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold">#{tag.name}</div>
                  <div className="text-xs text-[var(--ig-text-secondary)]">
                    {tag.postsCount} {tag.postsCount === 1 ? "post" : "posts"}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
