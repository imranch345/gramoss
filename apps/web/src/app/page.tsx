"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { PostDTO, StoryGroupDTO, UserSummary } from "@gramoss/shared";
import { useApp } from "@/components/providers/AppProvider";
import { StoriesBar } from "@/components/feed/StoriesBar";
import { PostCard } from "@/components/feed/PostCard";
import { StoryRingAvatar } from "@/components/feed/StoryRingAvatar";
import { VerifiedBadge } from "@/components/icons/InstagramIcons";

export default function HomePage() {
  const { user, feedVersion } = useApp();
  const [posts, setPosts] = useState<PostDTO[]>([]);
  const [stories, setStories] = useState<StoryGroupDTO[]>([]);
  const [suggested, setSuggested] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState(false);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    setDbError(false);
    try {
      const res = await fetch("/api/feed", { cache: "no-store" });
      if (!res.ok) {
        setDbError(true);
        return;
      }
      const data = (await res.json()) as {
        posts: PostDTO[];
        stories: StoryGroupDTO[];
        suggestedUsers: UserSummary[];
      };
      setPosts(data.posts);
      setStories(data.stories);
      setSuggested(data.suggestedUsers);
    } catch {
      setDbError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed, feedVersion]);

  const handleFollowToggle = async (target: UserSummary) => {
    if (!user) {
      window.location.href = "/accounts/login";
      return;
    }
    const res = await fetch(`/api/users/${target.username}/follow`, { method: "POST" });
    if (res.ok) {
      const data = (await res.json()) as {
        isFollowing: boolean;
        followStatus: "ACCEPTED" | "PENDING" | null;
      };
      setSuggested((prev) =>
        prev.map((u) =>
          u.id === target.id
            ? { ...u, isFollowing: data.isFollowing, followStatus: data.followStatus }
            : u
        )
      );
    }
  };

  return (
    <div className="mx-auto flex max-w-[1013px] justify-center gap-16 px-2 pt-6 md:px-6">
      {/* Main Feed Column */}
      <div className="w-full max-w-[630px]">
        <StoriesBar groups={stories} />

        {dbError && (
          <div
            className="mx-auto mb-6 max-w-[470px] rounded-lg border p-5 text-sm"
            style={{
              backgroundColor: "var(--ig-bg-elevated)",
              borderColor: "var(--ig-border)",
            }}
          >
            <h2 className="mb-1.5 font-semibold">Database not connected yet</h2>
            <p className="mb-3 text-[var(--ig-text-secondary)]">
              Start PostgreSQL &amp; Redis and push the Prisma schema to load the live feed:
            </p>
            <pre className="overflow-x-auto rounded bg-black/40 p-3 text-xs text-white">
              docker compose up -d{"\n"}
              npm run db:push{"\n"}
              npm run db:seed
            </pre>
          </div>
        )}

        {loading ? (
          <div className="mx-auto max-w-[470px] space-y-6">
            {[1, 2].map((skeleton) => (
              <div key={skeleton} className="animate-pulse space-y-3">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-[var(--ig-bg-surface)]" />
                  <div className="h-3 w-32 rounded bg-[var(--ig-bg-surface)]" />
                </div>
                <div className="aspect-square w-full rounded bg-[var(--ig-bg-surface)]" />
              </div>
            ))}
          </div>
        ) : posts.length === 0 && !dbError ? (
          <div
            className="mx-auto max-w-[470px] rounded-xl border p-8 text-center"
            style={{ borderColor: "var(--ig-border)" }}
          >
            <p className="text-base font-semibold">Welcome to GramOSS</p>
            <p className="mt-1 text-sm text-[var(--ig-text-secondary)]">
              No posts yet. Follow creators or click Create to share your first photo or reel.
            </p>
          </div>
        ) : (
          posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onDeleted={(id) => setPosts((prev) => prev.filter((p) => p.id !== id))}
            />
          ))
        )}
      </div>

      {/* Desktop Right Sidebar */}
      <aside className="hidden lg:block w-[319px] shrink-0 pt-3">
        {user ? (
          <div className="mb-6 flex items-center justify-between">
            <Link href={`/${user.username}`} className="flex items-center gap-3">
              <StoryRingAvatar
                src={user.avatarUrl}
                username={user.username}
                size={44}
              />
              <div className="leading-tight">
                <div className="flex items-center gap-1 text-sm font-semibold">
                  {user.username}
                  {user.isVerified && <VerifiedBadge className="h-3.5 w-3.5" />}
                </div>
                <div className="text-sm text-[var(--ig-text-secondary)]">
                  {user.displayName}
                </div>
              </div>
            </Link>
            <Link
              href="/accounts/login"
              className="text-xs font-medium hover:opacity-60"
              style={{ color: "var(--ig-text-link)" }}
            >
              Switch
            </Link>
          </div>
        ) : (
          <div
            className="mb-6 rounded-xl border p-4"
            style={{ borderColor: "var(--ig-border)" }}
          >
            <p className="mb-3 text-sm font-semibold">Log in to GramOSS</p>
            <div className="flex gap-2">
              <Link
                href="/accounts/login"
                className="ig-btn-primary flex-1 rounded-lg py-2 text-center text-xs font-semibold"
              >
                Log in
              </Link>
              <Link
                href="/accounts/emailsignup"
                className="ig-btn-secondary flex-1 rounded-lg py-2 text-center text-xs font-semibold"
              >
                Sign up
              </Link>
            </div>
          </div>
        )}

        {suggested.length > 0 && (
          <div>
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-semibold text-[var(--ig-text-primary)]">
                Suggested for you
              </span>
              <Link href="/explore" className="text-sm font-semibold hover:opacity-60">
                See all
              </Link>
            </div>

            <div className="space-y-3">
              {suggested.map((s) => (
                <div key={s.id} className="flex items-center justify-between">
                  <Link href={`/${s.username}`} className="flex items-center gap-3 min-w-0">
                    <StoryRingAvatar
                      src={s.avatarUrl}
                      username={s.username}
                      size={44}
                    />
                    <div className="min-w-0 leading-tight">
                      <div className="flex items-center gap-1 text-sm font-semibold truncate">
                        <span className="truncate">{s.username}</span>
                        {s.isVerified && <VerifiedBadge className="h-3 w-3 shrink-0" />}
                      </div>
                      <div className="truncate text-xs text-[var(--ig-text-secondary)]">
                        {s.displayName}
                      </div>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleFollowToggle(s)}
                    className="ml-2 shrink-0 text-xs font-semibold hover:opacity-75"
                    style={{ color: "var(--ig-accent-blue-hover)" }}
                  >
                    {s.followStatus === "ACCEPTED"
                      ? "Following"
                      : s.followStatus === "PENDING"
                        ? "Requested"
                        : "Follow"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <footer className="mt-8 space-y-3 text-xs text-[var(--ig-text-secondary)]">
          <div className="flex flex-wrap gap-x-1.5 gap-y-1">
            <Link href="/explore" className="hover:underline">Explore</Link> ·
            <Link href="/reels" className="hover:underline">Reels</Link> ·
            <Link href="/accounts/edit" className="hover:underline">Privacy</Link> ·
            <Link href="/accounts/edit?tab=security" className="hover:underline">Security</Link> ·
            <a
              href="https://github.com/imranchoudharyai/gramoss"
              target="_blank"
              rel="noreferrer"
              className="hover:underline"
            >
              Open Source (MIT)
            </a>
          </div>
          <div className="uppercase tracking-wide">© 2026 GRAMOSS</div>
        </footer>
      </aside>
    </div>
  );
}
