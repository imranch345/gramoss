"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  Bookmark,
  Camera,
  Copy,
  Film,
  Grid,
  Heart,
  Link2,
  Lock,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Repeat2,
  Settings,
  Trash2,
  UserSquare2,
  X,
} from "lucide-react";
import {
  formatCompactCount,
  sanitizeMediaUrl,
  type PostDTO,
  type ProfileDetail,
  type StoryGroupDTO,
  type StoryHighlightDTO,
  type StoryItemDTO,
  type UserSummary,
} from "@gramoss/shared";
import { useApp } from "@/components/providers/AppProvider";
import { StoryRingAvatar } from "@/components/feed/StoryRingAvatar";
import { VerifiedBadge } from "@/components/icons/InstagramIcons";

type ProfileTab = "posts" | "reels" | "saved" | "reposts" | "tagged";

export default function ProfilePage() {
  const params = useParams<{ username: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const {
    user,
    setActivePostModal,
    setActiveStoryModal,
    openCreateModal,
    feedVersion,
  } = useApp();

  const username = params.username;
  const initialTab: ProfileTab =
    searchParams.get("tab") === "saved" ? "saved" : "posts";

  const [profile, setProfile] = useState<ProfileDetail | null>(null);
  const [posts, setPosts] = useState<PostDTO[]>([]);
  const [savedPosts, setSavedPosts] = useState<PostDTO[]>([]);
  const [repostedPosts, setRepostedPosts] = useState<PostDTO[]>([]);
  const [taggedPosts, setTaggedPosts] = useState<PostDTO[]>([]);
  const [highlights, setHighlights] = useState<StoryHighlightDTO[]>([]);
  const [storyGroup, setStoryGroup] = useState<StoryGroupDTO | null>(null);
  const [tab, setTab] = useState<ProfileTab>(initialTab);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [connectionsModal, setConnectionsModal] = useState<"followers" | "following" | null>(
    null
  );
  const [connectionsList, setConnectionsList] = useState<UserSummary[]>([]);
  const [connectionsLoading, setConnectionsLoading] = useState(false);

  const [noteText, setNoteText] = useState("");
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");
  const [noteSaving, setNoteSaving] = useState(false);
  const [highlightModalOpen, setHighlightModalOpen] = useState(false);
  const [highlightTitle, setHighlightTitle] = useState("");
  const [availableStories, setAvailableStories] = useState<StoryItemDTO[]>([]);
  const [selectedStoryIds, setSelectedStoryIds] = useState<string[]>([]);
  const [highlightSaving, setHighlightSaving] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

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
          repostedPosts?: PostDTO[];
          taggedPosts?: PostDTO[];
          highlights?: StoryHighlightDTO[];
          storyGroup?: StoryGroupDTO | null;
        };
        setProfile(data.profile);
        setPosts(data.posts);
        setSavedPosts(data.savedPosts);
        setRepostedPosts(data.repostedPosts ?? []);
        setTaggedPosts(data.taggedPosts ?? []);
        setHighlights(data.highlights ?? []);
        setNoteText(data.profile.note?.text ?? "");
        setStoryGroup(data.storyGroup ?? null);
      }
    } finally {
      setLoading(false);
    }
  }, [username]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile, feedVersion]);

  const openConnections = async (type: "followers" | "following") => {
    if (!profile) return;
    setConnectionsModal(type);
    setConnectionsLoading(true);
    try {
      const res = await fetch(
        `/api/users/${encodeURIComponent(username)}/connections?type=${type}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = (await res.json()) as { users: UserSummary[] };
        setConnectionsList(data.users);
      } else {
        setConnectionsList([]);
      }
    } finally {
      setConnectionsLoading(false);
    }
  };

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

  const handleConnectionFollow = async (target: UserSummary) => {
    if (!user) {
      router.push("/accounts/login");
      return;
    }
    const res = await fetch(`/api/users/${encodeURIComponent(target.username)}/follow`, {
      method: "POST",
    });
    if (res.ok) {
      const data = (await res.json()) as {
        isFollowing: boolean;
        followStatus: "ACCEPTED" | "PENDING" | null;
      };
      setConnectionsList((prev) =>
        prev.map((u) =>
          u.id === target.id
            ? { ...u, isFollowing: data.isFollowing, followStatus: data.followStatus }
            : u
        )
      );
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
    setMoreOpen(false);
    await fetch(`/api/users/${encodeURIComponent(username)}/block`, {
      method: "POST",
    });
    void loadProfile();
  };

  const handleMute = async () => {
    if (!user || !profile) return;
    setMoreOpen(false);
    const res = await fetch(`/api/users/${encodeURIComponent(username)}/mute`, {
      method: "POST",
    });
    if (res.ok) {
      const data = (await res.json()) as { isMuted: boolean };
      setProfile((p) => (p ? { ...p, isMuted: data.isMuted } : p));
    }
  };

  const saveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = noteDraft.trim().slice(0, 60);
    setNoteSaving(true);
    try {
      if (!trimmed) {
        const res = await fetch("/api/notes", { method: "DELETE" });
        if (res.ok) setNoteText("");
      } else {
        const res = await fetch("/api/notes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: trimmed }),
        });
        if (res.ok) setNoteText(trimmed);
      }
      setNoteModalOpen(false);
    } finally {
      setNoteSaving(false);
    }
  };

  const openHighlightCreator = async () => {
    setHighlightTitle("");
    setSelectedStoryIds([]);
    setHighlightModalOpen(true);
    const res = await fetch("/api/highlights", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { availableStories?: StoryItemDTO[] };
      setAvailableStories(data.availableStories ?? []);
    }
  };

  const createHighlight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!highlightTitle.trim() || selectedStoryIds.length === 0) return;
    setHighlightSaving(true);
    try {
      const res = await fetch("/api/highlights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: highlightTitle.trim(),
          storyIds: selectedStoryIds,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { highlight: StoryHighlightDTO };
        setHighlights((prev) => [data.highlight, ...prev]);
        setHighlightModalOpen(false);
      }
    } finally {
      setHighlightSaving(false);
    }
  };

  const deleteHighlight = async (id: string) => {
    const res = await fetch(`/api/highlights/${id}`, { method: "DELETE" });
    if (res.ok) {
      setHighlights((prev) => prev.filter((h) => h.id !== id));
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[820px] px-4 py-9">
        <div className="mx-auto h-44 max-w-[680px] animate-pulse rounded-xl bg-[var(--ig-bg-surface)]" />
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
          className="mt-5 inline-block text-sm font-semibold"
          style={{ color: "var(--ig-accent-blue)" }}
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
        : tab === "reposts"
          ? repostedPosts
          : tab === "tagged"
            ? taggedPosts
            : posts;

  const isLockedPrivate =
    profile.isPrivate && !profile.isOwnProfile && !profile.isFollowing;

  const hasActiveStory = Boolean(storyGroup && storyGroup.stories.length > 0);

  return (
    <div className="mx-auto max-w-[820px] px-4 py-6 md:px-0 md:py-9">
      {/* Header matching live Instagram 680px profile header */}
      <header className="mx-auto mb-5 max-w-[680px]">
        <div className="flex items-start gap-6 md:gap-11">
          {/* Avatar + Note Bubble */}
          <div className="relative flex shrink-0 justify-center pt-2">
            {profile.isOwnProfile ? (
              <button
                type="button"
                onClick={() => {
                  setNoteDraft(noteText);
                  setNoteModalOpen(true);
                }}
                className="absolute -top-2 left-1/2 z-10 h-[31px] max-w-[140px] -translate-x-1/2 truncate rounded-2xl px-3 text-[14px] leading-[18px] transition-transform hover:scale-105"
                style={{
                  backgroundColor: "var(--ig-bg-elevated)",
                  color: noteText ? "var(--ig-text-primary)" : "var(--ig-text-secondary)",
                  boxShadow: "0 4px 12px rgba(0, 0, 0, 0.12)",
                  border: "1px solid var(--ig-border-light)",
                }}
              >
                {noteText || "Note..."}
              </button>
            ) : noteText ? (
              <div
                className="absolute -top-2 left-1/2 z-10 h-[31px] max-w-[140px] -translate-x-1/2 truncate rounded-2xl px-3 py-1.5 text-[14px] leading-[18px]"
                style={{
                  backgroundColor: "var(--ig-bg-elevated)",
                  color: "var(--ig-text-primary)",
                  boxShadow: "0 4px 12px rgba(0, 0, 0, 0.12)",
                  border: "1px solid var(--ig-border-light)",
                }}
              >
                {noteText}
              </div>
            ) : null}

            <StoryRingAvatar
              src={profile.avatarUrl}
              username={profile.username}
              size={150}
              hasStory={hasActiveStory}
              hasUnviewed={storyGroup?.hasUnviewed ?? false}
              onClick={
                hasActiveStory && storyGroup
                  ? () => setActiveStoryModal({ groups: [storyGroup], startIndex: 0 })
                  : undefined
              }
              className="hidden md:inline-flex"
            />
            <StoryRingAvatar
              src={profile.avatarUrl}
              username={profile.username}
              size={77}
              hasStory={hasActiveStory}
              hasUnviewed={storyGroup?.hasUnviewed ?? false}
              onClick={
                hasActiveStory && storyGroup
                  ? () => setActiveStoryModal({ groups: [storyGroup], startIndex: 0 })
                  : undefined
              }
              className="inline-flex md:hidden"
            />
          </div>

          {/* Right Info Column */}
          <div className="min-w-0 flex-1 space-y-2">
            {/* Row 1: 24px/30px Bold Username + Verified + 40x40 Gear/More */}
            <div className="flex items-center gap-2">
              <h1 className="truncate text-[24px] font-bold leading-[30px] tracking-normal">
                {profile.username}
              </h1>
              {profile.isVerified && (
                <VerifiedBadge className="h-[18px] w-[18px] shrink-0" />
              )}
              {profile.isOwnProfile ? (
                <Link
                  href="/accounts/edit"
                  aria-label="Settings"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full p-2 hover:bg-[var(--ig-hover-surface)]"
                >
                  <Settings className="h-6 w-6" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setMoreOpen(true)}
                  aria-label="Profile options"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full p-2 hover:bg-[var(--ig-hover-surface)]"
                >
                  <MoreHorizontal className="h-6 w-6" />
                </button>
              )}
            </div>

            {/* Row 2: Display Name */}
            {profile.displayName && (
              <div className="text-[14px] font-semibold leading-[18px]">
                {profile.displayName}
              </div>
            )}

            {/* Row 3: Stats */}
            <div className="flex flex-wrap items-center gap-6 pt-0.5 text-[14px] leading-[18px]">
              <div>
                <span className="font-semibold">{profile.postsCount}</span>{" "}
                <span>{profile.postsCount === 1 ? "post" : "posts"}</span>
              </div>
              <button
                type="button"
                onClick={() => void openConnections("followers")}
                className="hover:opacity-70"
              >
                <span className="font-semibold">
                  {formatCompactCount(profile.followersCount)}
                </span>{" "}
                <span>followers</span>
              </button>
              <button
                type="button"
                onClick={() => void openConnections("following")}
                className="hover:opacity-70"
              >
                <span className="font-semibold">
                  {formatCompactCount(profile.followingCount)}
                </span>{" "}
                <span>following</span>
              </button>
            </div>

            {/* Row 4: Bio & Website */}
            {(profile.bio || profile.website) && (
              <div className="space-y-1 pt-1 text-[14px] leading-[18px]">
                {profile.bio && (
                  <p className="whitespace-pre-line">{profile.bio}</p>
                )}
                {profile.website && (
                  <a
                    href={profile.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold hover:underline"
                    style={{ color: "var(--ig-text-link)" }}
                  >
                    <Link2 className="h-4 w-4 shrink-0" />
                    <span className="truncate">
                      {profile.website.replace(/^https?:\/\//, "")}
                    </span>
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Full-Width 44px / 12px-radius Action Buttons */}
        <div className="mt-6 grid grid-cols-2 gap-2.5">
          {profile.isOwnProfile ? (
            <>
              <Link
                href="/accounts/edit"
                className="ig-btn-secondary flex h-[44px] items-center justify-center rounded-[12px] px-5 text-[14px] font-semibold leading-[18px]"
              >
                Edit profile
              </Link>
              <Link
                href="/accounts/edit?tab=security"
                className="ig-btn-secondary flex h-[44px] items-center justify-center rounded-[12px] px-5 text-[14px] font-semibold leading-[18px]"
              >
                Security center
              </Link>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleFollow}
                className={`flex h-[44px] items-center justify-center rounded-[12px] px-5 text-[14px] font-semibold leading-[18px] ${
                  profile.isFollowing || profile.followStatus === "PENDING"
                    ? "ig-btn-secondary"
                    : "ig-btn-primary"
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
                className="ig-btn-secondary flex h-[44px] items-center justify-center rounded-[12px] px-5 text-[14px] font-semibold leading-[18px]"
              >
                Message
              </button>
            </>
          )}
        </div>

        {/* Story Highlights Strip */}
        {(profile.isOwnProfile || highlights.length > 0) && !isLockedPrivate && (
          <div className="no-scrollbar mt-7 flex items-center gap-5 overflow-x-auto pb-1">
            {highlights.map((h) => {
              const safeCover = sanitizeMediaUrl(
                h.coverUrl || h.stories[0]?.mediaUrl
              );
              return (
                <div key={h.id} className="group relative flex w-[85px] shrink-0 flex-col items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (h.stories.length > 0) {
                        setActiveStoryModal({
                          groups: [{ author: profile, hasUnviewed: false, stories: h.stories }],
                          startIndex: 0,
                        });
                      }
                    }}
                    className="flex h-[77px] w-[77px] items-center justify-center rounded-full border p-1 transition-transform hover:scale-105"
                    style={{ borderColor: "var(--ig-border)" }}
                  >
                    <div
                      className="h-full w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: "var(--ig-bg-surface)" }}
                    >
                      {safeCover && (
                        <img
                          src={safeCover}
                          alt={h.title}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                  </button>
                  {profile.isOwnProfile && (
                    <button
                      type="button"
                      onClick={() => void deleteHighlight(h.id)}
                      aria-label={`Delete highlight ${h.title}`}
                      className="absolute right-0 top-0 hidden h-6 w-6 items-center justify-center rounded-full bg-black/75 text-white group-hover:flex"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <span className="w-full truncate text-center text-[12px] font-semibold leading-4">
                    {h.title}
                  </span>
                </div>
              );
            })}

            {profile.isOwnProfile && (
              <button
                type="button"
                onClick={() => void openHighlightCreator()}
                className="group flex w-[85px] shrink-0 flex-col items-center gap-1.5"
              >
                <div
                  className="flex h-[77px] w-[77px] items-center justify-center rounded-full border p-1 transition-colors"
                  style={{ borderColor: "var(--ig-border)" }}
                >
                  <div
                    className="flex h-full w-full items-center justify-center rounded-full transition-colors group-hover:opacity-80"
                    style={{ backgroundColor: "var(--ig-bg-surface)" }}
                  >
                    <Plus className="h-8 w-8 stroke-[1.5] text-[var(--ig-text-secondary)]" />
                  </div>
                </div>
                <span className="text-[12px] font-semibold leading-4">New</span>
              </button>
            )}
          </div>
        )}
      </header>

      {/* Modern Icon-Only Profile Tabs (64x44px, 24px icons, 2px bottom active indicator) */}
      <div
        className="flex justify-center gap-8 border-b sm:gap-12"
        style={{ borderColor: "var(--ig-border-light)" }}
      >
        <button
          type="button"
          onClick={() => setTab("posts")}
          aria-label="Posts"
          className={`flex h-[44px] w-[64px] items-center justify-center border-b-2 -mb-[1px] transition-colors ${
            tab === "posts"
              ? "border-[var(--ig-text-primary)] text-[var(--ig-text-primary)]"
              : "border-transparent text-[var(--ig-text-secondary)] hover:text-[var(--ig-text-primary)]"
          }`}
        >
          <Grid className="h-6 w-6" />
        </button>

        <button
          type="button"
          onClick={() => setTab("reels")}
          aria-label="Reels"
          className={`flex h-[44px] w-[64px] items-center justify-center border-b-2 -mb-[1px] transition-colors ${
            tab === "reels"
              ? "border-[var(--ig-text-primary)] text-[var(--ig-text-primary)]"
              : "border-transparent text-[var(--ig-text-secondary)] hover:text-[var(--ig-text-primary)]"
          }`}
        >
          <Film className="h-6 w-6" />
        </button>

        {profile.isOwnProfile && (
          <button
            type="button"
            onClick={() => setTab("saved")}
            aria-label="Saved"
            className={`flex h-[44px] w-[64px] items-center justify-center border-b-2 -mb-[1px] transition-colors ${
              tab === "saved"
                ? "border-[var(--ig-text-primary)] text-[var(--ig-text-primary)]"
                : "border-transparent text-[var(--ig-text-secondary)] hover:text-[var(--ig-text-primary)]"
            }`}
          >
            <Bookmark className="h-6 w-6" />
          </button>
        )}

        <button
          type="button"
          onClick={() => setTab("reposts")}
          aria-label="Reposts"
          className={`flex h-[44px] w-[64px] items-center justify-center border-b-2 -mb-[1px] transition-colors ${
            tab === "reposts"
              ? "border-[var(--ig-text-primary)] text-[var(--ig-text-primary)]"
              : "border-transparent text-[var(--ig-text-secondary)] hover:text-[var(--ig-text-primary)]"
          }`}
        >
          <Repeat2 className="h-6 w-6" />
        </button>

        <button
          type="button"
          onClick={() => setTab("tagged")}
          aria-label="Tagged"
          className={`flex h-[44px] w-[64px] items-center justify-center border-b-2 -mb-[1px] transition-colors ${
            tab === "tagged"
              ? "border-[var(--ig-text-primary)] text-[var(--ig-text-primary)]"
              : "border-transparent text-[var(--ig-text-secondary)] hover:text-[var(--ig-text-primary)]"
          }`}
        >
          <UserSquare2 className="h-6 w-6" />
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
        profile.isOwnProfile && tab === "posts" ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div
              className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border-2"
              style={{ borderColor: "var(--ig-text-primary)" }}
            >
              <Camera className="h-8 w-8 stroke-[1.5]" />
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight">Share Photos</h2>
            <p className="mt-2 max-w-xs text-sm text-[var(--ig-text-secondary)]">
              When you share photos, they will appear on your profile.
            </p>
            <button
              type="button"
              onClick={() => openCreateModal("POST")}
              className="mt-4 text-sm font-semibold hover:opacity-75"
              style={{ color: "var(--ig-accent-blue)" }}
            >
              Share your first photo
            </button>
          </div>
        ) : (
          <div className="py-16 text-center text-sm text-[var(--ig-text-secondary)]">
            No {tab} yet.
          </div>
        )
      ) : (
        <div className="mt-0.5 grid grid-cols-3 gap-1">
          {displayedPosts.map((post) => {
            const first = post.media[0];
            return (
              <button
                key={post.id}
                type="button"
                onClick={() => setActivePostModal(post)}
                className={`group relative overflow-hidden bg-black ${
                  tab === "reels" ? "aspect-[9/16]" : "aspect-[3/4]"
                }`}
              >
                {first && first.type === "VIDEO" ? (
                  <video
                    src={first.url}
                    muted
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                ) : first ? (
                  <img
                    src={first.url}
                    alt={first.altText || post.caption || "Post"}
                    className="h-full w-full object-cover"
                  />
                ) : null}

                {post.isReel ? (
                  <Film className="absolute right-2.5 top-2.5 h-5 w-5 text-white drop-shadow" />
                ) : post.media.length > 1 ? (
                  <Copy className="absolute right-2.5 top-2.5 h-5 w-5 text-white drop-shadow" />
                ) : null}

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

      {/* Followers / Following Modal */}
      {connectionsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          onClick={() => setConnectionsModal(null)}
        >
          <div
            className="flex max-h-[420px] w-full max-w-[400px] flex-col overflow-hidden rounded-xl border"
            style={{
              backgroundColor: "var(--ig-bg-elevated)",
              borderColor: "var(--ig-border)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex h-11 items-center justify-between border-b px-4"
              style={{ borderColor: "var(--ig-border)" }}
            >
              <div className="w-6" />
              <h3 className="text-base font-semibold capitalize">{connectionsModal}</h3>
              <button
                type="button"
                onClick={() => setConnectionsModal(null)}
                aria-label="Close"
                className="p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              {connectionsLoading ? (
                <div className="py-8 text-center text-sm text-[var(--ig-text-secondary)]">
                  Loading...
                </div>
              ) : connectionsList.length === 0 ? (
                <div className="py-8 text-center text-sm text-[var(--ig-text-secondary)]">
                  No {connectionsModal} yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {connectionsList.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3">
                      <Link
                        href={`/${item.username}`}
                        onClick={() => setConnectionsModal(null)}
                        className="flex min-w-0 items-center gap-3"
                      >
                        <StoryRingAvatar
                          src={item.avatarUrl}
                          username={item.username}
                          size={44}
                        />
                        <div className="min-w-0 leading-tight">
                          <div className="flex items-center gap-1 text-sm font-semibold">
                            <span className="truncate">{item.username}</span>
                            {item.isVerified && (
                              <VerifiedBadge className="h-3.5 w-3.5 shrink-0" />
                            )}
                          </div>
                          <div className="truncate text-xs text-[var(--ig-text-secondary)]">
                            {item.displayName}
                          </div>
                        </div>
                      </Link>
                      {user && user.id !== item.id && (
                        <button
                          type="button"
                          onClick={() => void handleConnectionFollow(item)}
                          className={`shrink-0 rounded-lg px-4 py-1.5 text-xs font-semibold ${
                            item.isFollowing || item.followStatus === "PENDING"
                              ? "ig-btn-secondary"
                              : "ig-btn-primary"
                          }`}
                        >
                          {item.isFollowing
                            ? "Following"
                            : item.followStatus === "PENDING"
                              ? "Requested"
                              : "Follow"}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Quick Note Modal */}
      {noteModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          onClick={() => setNoteModalOpen(false)}
        >
          <form
            onSubmit={saveNote}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[360px] rounded-2xl border p-5"
            style={{
              backgroundColor: "var(--ig-bg-elevated)",
              borderColor: "var(--ig-border)",
            }}
          >
            <h3 className="mb-3 text-center text-base font-semibold">New note</h3>
            <input
              type="text"
              autoFocus
              maxLength={60}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Share a thought..."
              className="mb-3 w-full rounded-lg border bg-transparent px-3.5 py-2.5 text-sm focus:outline-none"
              style={{ borderColor: "var(--ig-border)" }}
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setNoteModalOpen(false)}
                className="ig-btn-secondary flex-1 rounded-lg py-2 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={noteSaving}
                className="ig-btn-primary flex-1 rounded-lg py-2 text-sm font-semibold disabled:opacity-50"
              >
                {noteSaving ? "Saving..." : "Share"}
              </button>
            </div>
            <p className="mt-2.5 text-center text-[11px] text-[var(--ig-text-secondary)]">
              Notes disappear after 24 hours. Leave empty to clear.
            </p>
          </form>
        </div>
      )}

      {/* New Story Highlight Modal */}
      {highlightModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          onClick={() => setHighlightModalOpen(false)}
        >
          <form
            onSubmit={createHighlight}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[520px] w-full max-w-[420px] flex-col overflow-hidden rounded-2xl border p-5"
            style={{
              backgroundColor: "var(--ig-bg-elevated)",
              borderColor: "var(--ig-border)",
            }}
          >
            <h3 className="mb-3 text-center text-base font-semibold">New highlight</h3>
            <input
              type="text"
              required
              maxLength={40}
              value={highlightTitle}
              onChange={(e) => setHighlightTitle(e.target.value)}
              placeholder="Highlight name"
              className="mb-3 w-full rounded-lg border bg-transparent px-3.5 py-2.5 text-sm focus:outline-none"
              style={{ borderColor: "var(--ig-border)" }}
            />
            {availableStories.length === 0 ? (
              <div className="py-6 text-center text-sm text-[var(--ig-text-secondary)]">
                <p>No stories available yet.</p>
                <button
                  type="button"
                  onClick={() => {
                    setHighlightModalOpen(false);
                    openCreateModal("STORY");
                  }}
                  className="mt-2 font-semibold"
                  style={{ color: "var(--ig-accent-blue)" }}
                >
                  Create a story first
                </button>
              </div>
            ) : (
              <div className="mb-4 grid max-h-[260px] grid-cols-3 gap-2 overflow-y-auto">
                {availableStories.map((s) => {
                  const safeUrl = sanitizeMediaUrl(s.mediaUrl);
                  const checked = selectedStoryIds.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() =>
                        setSelectedStoryIds((prev) =>
                          prev.includes(s.id)
                            ? prev.filter((id) => id !== s.id)
                            : [...prev, s.id]
                        )
                      }
                      className={`relative aspect-[9/16] overflow-hidden rounded-lg border-2 ${
                        checked ? "border-[#0095F6]" : "border-transparent"
                      }`}
                    >
                      {safeUrl && s.mediaType === "VIDEO" ? (
                        <video src={safeUrl} className="h-full w-full object-cover" />
                      ) : safeUrl ? (
                        <img src={safeUrl} alt="Story" className="h-full w-full object-cover" />
                      ) : null}
                      {checked && (
                        <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#0095F6] text-[11px] font-bold text-white">
                          ✓
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setHighlightModalOpen(false)}
                className="ig-btn-secondary flex-1 rounded-lg py-2 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={highlightSaving || !highlightTitle.trim() || selectedStoryIds.length === 0}
                className="ig-btn-primary flex-1 rounded-lg py-2 text-sm font-semibold disabled:opacity-50"
              >
                {highlightSaving ? "Creating..." : "Done"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Other Profile Options Modal */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full max-w-[380px] overflow-hidden rounded-xl text-center text-sm"
            style={{ backgroundColor: "var(--ig-bg-elevated)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={handleBlock}
              className="w-full border-b py-3.5 font-bold text-[#ED4956]"
              style={{ borderColor: "var(--ig-border)" }}
            >
              {profile.isBlocked ? "Unblock" : "Block"}
            </button>
            <button
              type="button"
              onClick={handleMute}
              className="w-full border-b py-3.5 font-semibold"
              style={{ borderColor: "var(--ig-border)" }}
            >
              {profile.isMuted ? "Unmute" : "Mute"}
            </button>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(window.location.href);
                setMoreOpen(false);
              }}
              className="w-full border-b py-3.5"
              style={{ borderColor: "var(--ig-border)" }}
            >
              Copy profile URL
            </button>
            <button
              type="button"
              onClick={() => setMoreOpen(false)}
              className="w-full py-3.5"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
