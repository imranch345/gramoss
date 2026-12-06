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
  Settings,
  UserSquare2,
  X,
} from "lucide-react";
import {
  formatCompactCount,
  type PostDTO,
  type ProfileDetail,
  type StoryGroupDTO,
  type UserSummary,
} from "@gramoss/shared";
import { useApp } from "@/components/providers/AppProvider";
import { StoryRingAvatar } from "@/components/feed/StoryRingAvatar";
import { VerifiedBadge } from "@/components/icons/InstagramIcons";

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
  const initialTab = searchParams.get("tab") === "saved" ? "saved" : "posts";

  const [profile, setProfile] = useState<ProfileDetail | null>(null);
  const [posts, setPosts] = useState<PostDTO[]>([]);
  const [savedPosts, setSavedPosts] = useState<PostDTO[]>([]);
  const [storyGroup, setStoryGroup] = useState<StoryGroupDTO | null>(null);
  const [tab, setTab] = useState<"posts" | "reels" | "saved" | "tagged">(initialTab);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Connections modal (followers / following)
  const [connectionsModal, setConnectionsModal] = useState<"followers" | "following" | null>(
    null
  );
  const [connectionsList, setConnectionsList] = useState<UserSummary[]>([]);
  const [connectionsLoading, setConnectionsLoading] = useState(false);

  // Profile Note bubble state (local quick status)
  const [noteText, setNoteText] = useState("");
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");

  // More actions menu on other profiles
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    try {
      const savedNote = window.localStorage.getItem(`gramoss-note:${username.toLowerCase()}`);
      setNoteText(savedNote || "");
    } catch {
      // ignore
    }
  }, [username]);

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
          storyGroup?: StoryGroupDTO | null;
        };
        setProfile(data.profile);
        setPosts(data.posts);
        setSavedPosts(data.savedPosts);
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

  const saveNote = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = noteDraft.trim().slice(0, 60);
    setNoteText(trimmed);
    try {
      if (trimmed) {
        window.localStorage.setItem(`gramoss-note:${username.toLowerCase()}`, trimmed);
      } else {
        window.localStorage.removeItem(`gramoss-note:${username.toLowerCase()}`);
      }
    } catch {
      // ignore
    }
    setNoteModalOpen(false);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[935px] px-4 py-8">
        <div className="h-44 animate-pulse rounded-xl bg-[var(--ig-bg-surface)]" />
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

  const hasActiveStory = Boolean(storyGroup && storyGroup.stories.length > 0);

  return (
    <div className="mx-auto max-w-[935px] px-4 py-6 md:px-6 md:py-9">
      {/* Header matching modern Instagram Web layout */}
      <header className="mx-auto mb-6 max-w-[700px]">
        <div className="flex items-start gap-6 md:gap-12">
          {/* Avatar + Note Bubble */}
          <div className="relative flex shrink-0 justify-center pt-2">
            {profile.isOwnProfile && (
              <button
                type="button"
                onClick={() => {
                  setNoteDraft(noteText);
                  setNoteModalOpen(true);
                }}
                className="absolute -top-2 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-2xl border px-2.5 py-1 text-[11px] font-normal shadow-sm transition-transform hover:scale-105"
                style={{
                  backgroundColor: "var(--ig-bg-elevated)",
                  borderColor: "var(--ig-border)",
                  color: noteText ? "var(--ig-text-primary)" : "var(--ig-text-secondary)",
                }}
              >
                {noteText || "Note..."}
              </button>
            )}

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
          <div className="min-w-0 flex-1 space-y-2.5">
            {/* Row 1: Username + Verified + Settings / More */}
            <div className="flex items-center gap-2.5">
              <h1 className="truncate text-[20px] font-bold tracking-tight">
                {profile.username}
              </h1>
              {profile.isVerified && <VerifiedBadge className="h-[18px] w-[18px] shrink-0" />}
              {profile.isOwnProfile ? (
                <Link
                  href="/accounts/edit"
                  aria-label="Settings"
                  className="rounded-full p-1 hover:bg-[var(--ig-hover-surface)]"
                >
                  <Settings className="h-5 w-5" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setMoreOpen(true)}
                  aria-label="Profile options"
                  className="rounded-full p-1 hover:bg-[var(--ig-hover-surface)]"
                >
                  <MoreHorizontal className="h-5 w-5" />
                </button>
              )}
            </div>

            {/* Row 2: Display Name */}
            {profile.displayName && (
              <div className="text-sm font-semibold">{profile.displayName}</div>
            )}

            {/* Row 3: Stats */}
            <div className="flex flex-wrap items-center gap-6 pt-0.5 text-sm">
              <div>
                <span className="font-semibold">{profile.postsCount}</span>{" "}
                <span className="text-[var(--ig-text-secondary)]">
                  {profile.postsCount === 1 ? "post" : "posts"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void openConnections("followers")}
                className="hover:opacity-70"
              >
                <span className="font-semibold">
                  {formatCompactCount(profile.followersCount)}
                </span>{" "}
                <span className="text-[var(--ig-text-secondary)]">followers</span>
              </button>
              <button
                type="button"
                onClick={() => void openConnections("following")}
                className="hover:opacity-70"
              >
                <span className="font-semibold">
                  {formatCompactCount(profile.followingCount)}
                </span>{" "}
                <span className="text-[var(--ig-text-secondary)]">following</span>
              </button>
            </div>

            {/* Row 4: Bio & Website */}
            {(profile.bio || profile.website) && (
              <div className="space-y-1 pt-1 text-sm leading-[19px]">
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
                    <Link2 className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {profile.website.replace(/^https?:\/\//, "")}
                    </span>
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Full-Width 2-Button Action Bar */}
        <div className="mt-6 grid grid-cols-2 gap-2.5">
          {profile.isOwnProfile ? (
            <>
              <Link
                href="/accounts/edit"
                className="ig-btn-secondary flex h-10 items-center justify-center rounded-lg text-sm font-semibold"
              >
                Edit profile
              </Link>
              <Link
                href="/accounts/edit?tab=security"
                className="ig-btn-secondary flex h-10 items-center justify-center rounded-lg text-sm font-semibold"
              >
                Security center
              </Link>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleFollow}
                className={`flex h-10 items-center justify-center rounded-lg text-sm font-semibold ${
                  profile.isFollowing || profile.followStatus === "PENDING"
                    ? "ig-btn-secondary"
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
                className="ig-btn-secondary flex h-10 items-center justify-center rounded-lg text-sm font-semibold"
              >
                Message
              </button>
            </>
          )}
        </div>

        {/* Story Highlights Strip */}
        {profile.isOwnProfile && (
          <div className="mt-7 flex items-center gap-5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => openCreateModal("STORY")}
              className="flex flex-col items-center gap-1.5 group"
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
              <span className="text-xs font-semibold">New</span>
            </button>
          </div>
        )}
      </header>

      {/* Profile Content Tabs */}
      <div
        className="flex justify-center gap-14 border-t text-xs font-semibold tracking-widest uppercase"
        style={{ borderColor: "var(--ig-border)" }}
      >
        <button
          type="button"
          onClick={() => setTab("posts")}
          aria-label="Posts"
          className={`flex items-center gap-1.5 border-t py-3.5 -mt-[1px] ${
            tab === "posts"
              ? "border-[var(--ig-text-primary)] text-[var(--ig-text-primary)]"
              : "border-transparent text-[var(--ig-text-secondary)] hover:text-[var(--ig-text-primary)]"
          }`}
        >
          <Grid className="h-4 w-4" />
          <span className="hidden sm:inline">Posts</span>
        </button>

        <button
          type="button"
          onClick={() => setTab("reels")}
          aria-label="Reels"
          className={`flex items-center gap-1.5 border-t py-3.5 -mt-[1px] ${
            tab === "reels"
              ? "border-[var(--ig-text-primary)] text-[var(--ig-text-primary)]"
              : "border-transparent text-[var(--ig-text-secondary)] hover:text-[var(--ig-text-primary)]"
          }`}
        >
          <Film className="h-4 w-4" />
          <span className="hidden sm:inline">Reels</span>
        </button>

        {profile.isOwnProfile && (
          <button
            type="button"
            onClick={() => setTab("saved")}
            aria-label="Saved"
            className={`flex items-center gap-1.5 border-t py-3.5 -mt-[1px] ${
              tab === "saved"
                ? "border-[var(--ig-text-primary)] text-[var(--ig-text-primary)]"
                : "border-transparent text-[var(--ig-text-secondary)] hover:text-[var(--ig-text-primary)]"
            }`}
          >
            <Bookmark className="h-4 w-4" />
            <span className="hidden sm:inline">Saved</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setTab("tagged")}
          aria-label="Tagged"
          className={`flex items-center gap-1.5 border-t py-3.5 -mt-[1px] ${
            tab === "tagged"
              ? "border-[var(--ig-text-primary)] text-[var(--ig-text-primary)]"
              : "border-transparent text-[var(--ig-text-secondary)] hover:text-[var(--ig-text-primary)]"
          }`}
        >
          <UserSquare2 className="h-4 w-4" />
          <span className="hidden sm:inline">Tagged</span>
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
              className="mt-4 text-sm font-semibold text-[#0095F6] hover:text-[#1877F2]"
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
        <div className="grid grid-cols-3 gap-1">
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
                  <Film className="absolute right-2.5 top-2.5 h-4 w-4 text-white drop-shadow" />
                ) : post.media.length > 1 ? (
                  <Copy className="absolute right-2.5 top-2.5 h-4 w-4 text-white drop-shadow" />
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
                            {item.isVerified && <VerifiedBadge className="h-3.5 w-3.5 shrink-0" />}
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
                              : "bg-[#0095F6] text-white hover:bg-[#1877F2]"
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
                className="flex-1 rounded-lg bg-[#0095F6] py-2 text-sm font-semibold text-white hover:bg-[#1877F2]"
              >
                Share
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
