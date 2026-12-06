"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  Bookmark,
  Copy,
  Film,
  Grid,
  Heart,
  Lock,
  MessageCircle,
  MoreHorizontal,
  Settings,
  UserSquare2,
} from "lucide-react";
import {
  formatCompactCount,
  type PostDTO,
  type ProfileDetail,
} from "@gramoss/shared";
import { useApp } from "@/components/providers/AppProvider";
import { StoryRingAvatar } from "@/components/feed/StoryRingAvatar";
import { VerifiedBadge } from "@/components/icons/InstagramIcons";

export default function ProfilePage() {
  const params = useParams<{ username: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, setActivePostModal, feedVersion } = useApp();

  const username = params.username;
  const initialTab = searchParams.get("tab") === "saved" ? "saved" : "posts";

  const [profile, setProfile] = useState<ProfileDetail | null>(null);
  const [posts, setPosts] = useState<PostDTO[]>([]);
  const [savedPosts, setSavedPosts] = useState<PostDTO[]>([]);
  const [tab, setTab] = useState<"posts" | "reels" | "saved" | "tagged">(initialTab);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    try {
      const res = await fetch(`/api/users/${encodeURIComponent(username)}`, {
        cache: "no-store",
      });
      if (res.status === 404) {
        setNotFound(true);
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as {
          profile: ProfileDetail;
          posts: PostDTO[];
          savedPosts: PostDTO[];
        };
        setProfile(data.profile);
        setPosts(data.posts);
        setSavedPosts(data.savedPosts);
      }
    } finally {
      setLoading(false);
    }
  }, [username]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile, feedVersion]);

  const handleFollow = async () => {
    if (!user) {
      router.push("/accounts/login");
      return;
    }
    const res = await fetch(`/api/users/${encodeURIComponent(username)}/follow`, {
      method: "POST",
    });
    if (res.ok) {
      void loadProfile();
    }
  };

  const handleMessage = async () => {
    if (!user) {
      router.push("/accounts/login");
      return;
    }
    await fetch("/api/direct/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipientUsername: username }),
    });
    router.push("/direct/inbox");
  };

  const handleBlock = async () => {
    if (!user || !profile) return;
    await fetch(`/api/users/${encodeURIComponent(username)}/block`, {
      method: "POST",
    });
    void loadProfile();
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[935px] p-8">
        <div className="h-36 animate-pulse rounded-xl bg-[var(--ig-bg-elevated)]" />
      </div>
    );
  }

  if (notFound || !profile) {
    return (
      <div className="mx-auto max-w-[600px] px-4 py-24 text-center">
        <h1 className="text-2xl font-semibold">Sorry, this page isn&apos;t available.</h1>
        <p className="mt-3 text-sm text-[var(--ig-text-secondary)]">
          The link you followed may be broken, or the account may have been removed.
        </p>
        <Link
          href="/"
          className="mt-5 inline-block text-sm font-semibold text-[#0095F6]"
        >
          Go back to {process.env.NEXT_PUBLIC_APP_NAME || "GramOSS"}
        </Link>
      </div>
    );
  }

  const displayedPosts =
    tab === "reels"
      ? posts.filter((p) => p.isReel)
      : tab === "saved"
        ? savedPosts
        : tab === "tagged"
          ? []
          : posts;

  const isLockedPrivate =
    profile.isPrivate && !profile.isOwnProfile && !profile.isFollowing;

  return (
    <div className="mx-auto max-w-[935px] px-4 py-6 md:px-5 md:py-8">
      {/* Header */}
      <header className="mb-10 flex flex-col gap-6 md:flex-row md:items-start md:gap-16">
        <div className="flex justify-center md:w-[290px]">
          <StoryRingAvatar
            src={profile.avatarUrl}
            username={profile.username}
            size={150}
            className="hidden md:inline-flex"
          />
          <StoryRingAvatar
            src={profile.avatarUrl}
            username={profile.username}
            size={77}
            className="inline-flex md:hidden"
          />
        </div>

        <div className="flex-1 space-y-5">
          {/* Row 1: Username + Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-xl font-normal">
              <h1>{profile.username}</h1>
              {profile.isVerified && <VerifiedBadge className="h-4 w-4" />}
            </div>

            {profile.isOwnProfile ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/accounts/edit"
                  className="rounded-lg px-4 py-1.5 text-sm font-semibold"
                  style={{ backgroundColor: "var(--ig-bg-elevated)" }}
                >
                  Edit profile
                </Link>
                <Link
                  href="/accounts/edit?tab=security"
                  className="rounded-lg px-4 py-1.5 text-sm font-semibold"
                  style={{ backgroundColor: "var(--ig-bg-elevated)" }}
                >
                  Security
                </Link>
                <Link href="/accounts/edit" aria-label="Settings" className="p-1.5">
                  <Settings className="h-5 w-5" />
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleFollow}
                  className={`rounded-lg px-5 py-1.5 text-sm font-semibold ${
                    profile.isFollowing || profile.followStatus === "PENDING"
                      ? "bg-[var(--ig-bg-elevated)] text-[var(--ig-text-primary)]"
                      : "bg-[#0095F6] text-white hover:bg-[#1877F2]"
                  }`}
                >
                  {profile.isFollowing
                    ? "Following"
                    : profile.followStatus === "PENDING"
                      ? "Requested"
                      : "Follow"}
                </button>
                <button
                  type="button"
                  onClick={handleMessage}
                  className="rounded-lg px-4 py-1.5 text-sm font-semibold"
                  style={{ backgroundColor: "var(--ig-bg-elevated)" }}
                >
                  Message
                </button>
                <button
                  type="button"
                  onClick={handleBlock}
                  title={profile.isBlocked ? "Unblock user" : "Block user"}
                  className="rounded-lg p-1.5 hover:bg-[var(--ig-hover-surface)]"
                >
                  <MoreHorizontal className="h-5 w-5" />
                </button>
              </div>
            )}
          </div>

          {/* Row 2: Stats */}
          <div className="flex gap-8 text-base">
            <div>
              <span className="font-semibold">{profile.postsCount}</span> posts
            </div>
            <div>
              <span className="font-semibold">
                {formatCompactCount(profile.followersCount)}
              </span>{" "}
              followers
            </div>
            <div>
              <span className="font-semibold">
                {formatCompactCount(profile.followingCount)}
              </span>{" "}
              following
            </div>
          </div>

          {/* Row 3: Bio */}
          <div className="space-y-1 text-sm">
            <div className="font-semibold">{profile.displayName}</div>
            {profile.bio && (
              <p className="whitespace-pre-line">{profile.bio}</p>
            )}
            {profile.website && (
              <a
                href={profile.website}
                target="_blank"
                rel="noreferrer"
                className="font-semibold hover:underline"
                style={{ color: "var(--ig-text-link)" }}
              >
                {profile.website.replace(/^https?:\/\//, "")}
              </a>
            )}
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div
        className="flex justify-center gap-12 border-t text-xs font-semibold tracking-widest uppercase"
        style={{ borderColor: "var(--ig-border)" }}
      >
        <button
          type="button"
          onClick={() => setTab("posts")}
          className={`flex items-center gap-1.5 border-t py-4 -mt-[1px] ${
            tab === "posts"
              ? "border-[var(--ig-text-primary)] text-[var(--ig-text-primary)]"
              : "border-transparent text-[var(--ig-text-secondary)]"
          }`}
        >
          <Grid className="h-3.5 w-3.5" /> Posts
        </button>

        <button
          type="button"
          onClick={() => setTab("reels")}
          className={`flex items-center gap-1.5 border-t py-4 -mt-[1px] ${
            tab === "reels"
              ? "border-[var(--ig-text-primary)] text-[var(--ig-text-primary)]"
              : "border-transparent text-[var(--ig-text-secondary)]"
          }`}
        >
          <Film className="h-3.5 w-3.5" /> Reels
        </button>

        {profile.isOwnProfile && (
          <button
            type="button"
            onClick={() => setTab("saved")}
            className={`flex items-center gap-1.5 border-t py-4 -mt-[1px] ${
              tab === "saved"
                ? "border-[var(--ig-text-primary)] text-[var(--ig-text-primary)]"
                : "border-transparent text-[var(--ig-text-secondary)]"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" /> Saved
          </button>
        )}

        <button
          type="button"
          onClick={() => setTab("tagged")}
          className={`flex items-center gap-1.5 border-t py-4 -mt-[1px] ${
            tab === "tagged"
              ? "border-[var(--ig-text-primary)] text-[var(--ig-text-primary)]"
              : "border-transparent text-[var(--ig-text-secondary)]"
          }`}
        >
          <UserSquare2 className="h-3.5 w-3.5" /> Tagged
        </button>
      </div>

      {/* Content Grid */}
      {isLockedPrivate ? (
        <div
          className="mt-4 flex flex-col items-center justify-center rounded-xl border py-16 text-center"
          style={{ borderColor: "var(--ig-border)" }}
        >
          <div
            className="mb-3 flex h-14 w-14 items-center justify-center rounded-full border-2"
            style={{ borderColor: "var(--ig-text-primary)" }}
          >
            <Lock className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold">This account is private</p>
          <p className="mt-1 text-sm text-[var(--ig-text-secondary)]">
            Follow to see their photos and videos.
          </p>
        </div>
      ) : displayedPosts.length === 0 ? (
        <div className="py-16 text-center text-sm text-[var(--ig-text-secondary)]">
          No {tab} yet.
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-1">
          {displayedPosts.map((post) => {
            const first = post.media[0];
            return (
              <button
                key={post.id}
                type="button"
                onClick={() => setActivePostModal(post)}
                className={`group relative overflow-hidden bg-black ${
                  tab === "reels" ? "aspect-[9/16]" : "aspect-square"
                }`}
              >
                {first && (
                  <img
                    src={first.url}
                    alt={first.altText || post.caption || "Post"}
                    className="h-full w-full object-cover"
                  />
                )}
                {post.media.length > 1 && (
                  <Copy className="absolute right-2.5 top-2.5 h-4 w-4 text-white drop-shadow" />
                )}
                <div className="absolute inset-0 hidden items-center justify-center gap-6 bg-black/45 text-white group-hover:flex">
                  <span className="flex items-center gap-1.5 text-sm font-bold">
                    <Heart className="h-5 w-5 fill-white" />
                    {formatCompactCount(post.likesCount)}
                  </span>
                  <span className="flex items-center gap-1.5 text-sm font-bold">
                    <MessageCircle className="h-5 w-5 fill-white" />
                    {formatCompactCount(post.commentsCount)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
