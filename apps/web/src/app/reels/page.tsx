"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Disc3, MoreHorizontal, Music2, Volume2, VolumeX } from "lucide-react";
import { formatCompactCount, type PostDTO } from "@gramoss/shared";
import {
  BookmarkIcon,
  CommentIcon,
  HeartIcon,
  ShareIcon,
  VerifiedBadge,
} from "@/components/icons/InstagramIcons";
import { useApp } from "@/components/providers/AppProvider";

export default function ReelsPage() {
  const { user, setActivePostModal } = useApp();
  const [reels, setReels] = useState<PostDTO[]>([]);
  const [muted, setMuted] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void fetch("/api/reels", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { reels: [] }))
      .then((data: { reels: PostDTO[] }) => setReels(data.reels || []))
      .finally(() => setLoading(false));
  }, []);

  const toggleLike = async (reel: PostDTO) => {
    if (!user) {
      window.location.href = "/accounts/login";
      return;
    }
    const res = await fetch(`/api/posts/${reel.id}/like`, { method: "POST" });
    if (res.ok) {
      const data = (await res.json()) as { isLiked: boolean; likesCount: number };
      setReels((prev) =>
        prev.map((r) =>
          r.id === reel.id ? { ...r, isLiked: data.isLiked, likesCount: data.likesCount } : r
        )
      );
    }
  };

  const toggleSave = async (reel: PostDTO) => {
    if (!user) {
      window.location.href = "/accounts/login";
      return;
    }
    const res = await fetch(`/api/posts/${reel.id}/save`, { method: "POST" });
    if (res.ok) {
      const data = (await res.json()) as { isSaved: boolean };
      setReels((prev) =>
        prev.map((r) => (r.id === reel.id ? { ...r, isSaved: data.isSaved } : r))
      );
    }
  };

  const toggleFollowAuthor = async (reel: PostDTO) => {
    if (!user) {
      window.location.href = "/accounts/login";
      return;
    }
    const res = await fetch(`/api/users/${encodeURIComponent(reel.author.username)}/follow`, {
      method: "POST",
    });
    if (res.ok) {
      const data = (await res.json()) as {
        isFollowing: boolean;
        followStatus: "ACCEPTED" | "PENDING" | null;
      };
      setReels((prev) =>
        prev.map((r) =>
          r.author.id === reel.author.id
            ? {
                ...r,
                author: {
                  ...r.author,
                  isFollowing: data.isFollowing,
                  followStatus: data.followStatus,
                },
              }
            : r
        )
      );
    }
  };

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-80px)] items-center justify-center">
        <div className="h-[82vh] w-[380px] animate-pulse rounded-xl bg-[var(--ig-bg-surface)]" />
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-110px)] md:h-screen snap-y snap-mandatory flex-col items-center overflow-y-auto py-4 gap-6 no-scrollbar">
      {reels.length === 0 ? (
        <div className="my-auto text-center text-sm text-[var(--ig-text-secondary)]">
          No reels yet. Use Create &rarr; Reel to publish your first vertical video!
        </div>
      ) : (
        reels.map((reel) => {
          const media = reel.media[0];
          const isOwn = user?.id === reel.author.id;
          return (
            <div
              key={reel.id}
              className="flex snap-center items-end gap-4 shrink-0"
            >
              {/* 9:16 Video/Media Frame */}
              <div className="relative h-[calc(100vh-130px)] md:h-[86vh] aspect-[9/16] overflow-hidden rounded-lg bg-black shadow-2xl">
                {media?.type === "VIDEO" ? (
                  <video
                    src={media.url}
                    autoPlay
                    loop
                    muted={muted}
                    playsInline
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <img
                    src={media?.url}
                    alt={reel.caption || "Reel"}
                    className="h-full w-full object-cover"
                  />
                )}

                {/* Mute button */}
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted ? "Unmute" : "Mute"}
                  className="absolute right-3 top-3 rounded-full bg-black/50 p-2 text-white hover:bg-black/75"
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>

                {/* Bottom-left metadata overlay */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent p-4 text-white">
                  <div className="mb-2 flex items-center gap-2.5">
                    <Link
                      href={`/${reel.author.username}`}
                      className="flex items-center gap-2"
                    >
                      <img
                        src={
                          reel.author.avatarUrl ||
                          "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&q=80"
                        }
                        alt={reel.author.username}
                        className="h-8 w-8 rounded-full object-cover"
                      />
                      <span className="text-sm font-semibold">{reel.author.username}</span>
                      {reel.author.isVerified && <VerifiedBadge className="h-3.5 w-3.5" />}
                    </Link>
                    {!isOwn && (
                      <button
                        type="button"
                        onClick={() => void toggleFollowAuthor(reel)}
                        className="rounded-md border border-white/60 px-2.5 py-0.5 text-xs font-semibold hover:bg-white/15"
                      >
                        {reel.author.isFollowing
                          ? "Following"
                          : reel.author.followStatus === "PENDING"
                            ? "Requested"
                            : "Follow"}
                      </button>
                    )}
                  </div>

                  {reel.caption && (
                    <p className="mb-2 line-clamp-2 text-sm">{reel.caption}</p>
                  )}

                  <div className="flex items-center gap-1.5 text-xs text-white/90">
                    <Music2 className="h-3.5 w-3.5" />
                    <span className="truncate">
                      {reel.audioName || `Original Audio · ${reel.author.username}`}
                    </span>
                  </div>
                </div>
              </div>

              {/* Floating Right Action Rail */}
              <div className="flex flex-col items-center gap-5 pb-3">
                <button
                  type="button"
                  onClick={() => toggleLike(reel)}
                  className="flex flex-col items-center gap-1"
                >
                  <HeartIcon filled={reel.isLiked} className="h-6 w-6" />
                  <span className="text-xs font-medium">
                    {formatCompactCount(reel.likesCount)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActivePostModal(reel)}
                  className="flex flex-col items-center gap-1"
                >
                  <CommentIcon className="h-6 w-6" />
                  <span className="text-xs font-medium">
                    {formatCompactCount(reel.commentsCount)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    void navigator.clipboard?.writeText(
                      `${window.location.origin}/${reel.author.username}`
                    )
                  }
                >
                  <ShareIcon className="h-6 w-6" />
                </button>

                <button type="button" onClick={() => toggleSave(reel)}>
                  <BookmarkIcon filled={reel.isSaved} className="h-6 w-6" />
                </button>

                <button type="button" onClick={() => setActivePostModal(reel)}>
                  <MoreHorizontal className="h-6 w-6" />
                </button>

                <div className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--ig-border)]">
                  <Disc3 className="h-4 w-4 animate-spin" style={{ animationDuration: "6s" }} />
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
