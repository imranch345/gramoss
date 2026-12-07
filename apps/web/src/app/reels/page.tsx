"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronUp,
  Disc3,
  MoreHorizontal,
  Repeat2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { formatCompactCount, type PostDTO } from "@gramoss/shared";
import {
  BookmarkIcon,
  CommentIcon,
  HeartIcon,
  ShareIcon,
  VerifiedBadge,
} from "@/components/icons/InstagramIcons";
import { useApp } from "@/components/providers/AppProvider";
import { SharePostModal } from "@/components/modals/SharePostModal";

export default function ReelsPage() {
  const { user, setActivePostModal } = useApp();
  const [reels, setReels] = useState<PostDTO[]>([]);
  const [muted, setMuted] = useState(true);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [shareReel, setShareReel] = useState<PostDTO | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const reelRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    void fetch("/api/reels", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { reels: [] }))
      .then((data: { reels: PostDTO[] }) => setReels(data.reels || []))
      .finally(() => setLoading(false));
  }, []);

  const scrollToIndex = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(reels.length - 1, idx));
      setActiveIndex(clamped);
      reelRefs.current[clamped]?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    },
    [reels.length]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        scrollToIndex(activeIndex + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        scrollToIndex(activeIndex - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, scrollToIndex]);

  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container || reels.length === 0) return;
    const mid = container.scrollTop + container.clientHeight / 2;
    let closest = 0;
    let bestDist = Infinity;
    reelRefs.current.forEach((el, idx) => {
      if (!el) return;
      const center = el.offsetTop + el.offsetHeight / 2;
      const dist = Math.abs(center - mid);
      if (dist < bestDist) {
        bestDist = dist;
        closest = idx;
      }
    });
    setActiveIndex(closest);
  };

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

  const toggleRepost = async (reel: PostDTO) => {
    if (!user) {
      window.location.href = "/accounts/login";
      return;
    }
    const res = await fetch(`/api/posts/${reel.id}/repost`, { method: "POST" });
    if (res.ok) {
      const data = (await res.json()) as { isReposted: boolean; repostsCount: number };
      setReels((prev) =>
        prev.map((r) =>
          r.id === reel.id
            ? { ...r, isReposted: data.isReposted, repostsCount: data.repostsCount }
            : r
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
        <div className="h-[min(86vh,803px)] aspect-[9/16] animate-pulse rounded-[6px] bg-[var(--ig-bg-surface)]" />
      </div>
    );
  }

  return (
    <div className="relative">
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex h-[calc(100vh-110px)] md:h-screen snap-y snap-mandatory flex-col items-center gap-6 overflow-y-auto py-4 no-scrollbar"
      >
        {reels.length === 0 ? (
          <div className="my-auto text-center text-sm text-[var(--ig-text-secondary)]">
            No reels yet. Use Create &rarr; Reel to publish your first vertical video!
          </div>
        ) : (
          reels.map((reel, idx) => {
            const media = reel.media[0];
            const isOwn = user?.id === reel.author.id;
            return (
              <div
                key={reel.id}
                ref={(el) => {
                  reelRefs.current[idx] = el;
                }}
                className="relative flex snap-center items-end shrink-0"
              >
                {/* Left External Info Panel (Desktop lg+, matching Instagram 305px left column) */}
                <div className="hidden lg:flex w-[305px] shrink-0 flex-col justify-end pr-4 pb-1">
                  <div className="flex items-center gap-2.5">
                    <Link
                      href={`/${reel.author.username}`}
                      className="flex min-w-0 items-center gap-2"
                    >
                      <img
                        src={
                          reel.author.avatarUrl ||
                          "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&q=80"
                        }
                        alt={reel.author.username}
                        className="h-8 w-8 shrink-0 rounded-full object-cover"
                      />
                      <span className="truncate text-[14px] font-semibold leading-[18px]">
                        {reel.author.username}
                      </span>
                      {reel.author.isVerified && (
                        <VerifiedBadge className="h-3.5 w-3.5 shrink-0" />
                      )}
                    </Link>
                    {!isOwn && (
                      <button
                        type="button"
                        onClick={() => void toggleFollowAuthor(reel)}
                        className="ml-1 shrink-0 text-[14px] font-semibold leading-[18px] hover:opacity-75"
                        style={{ color: "var(--ig-accent-blue-hover)" }}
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
                    <p className="mt-2 line-clamp-3 text-[14px] leading-[18px]">
                      {reel.caption}
                    </p>
                  )}
                </div>

                {/* Center 9:16 Video Frame (451x803px target on desktop, 6px radius) */}
                <div className="relative h-[calc(100vh-130px)] md:h-[min(88vh,803px)] aspect-[9/16] overflow-hidden rounded-[6px] border border-white/10 bg-black">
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

                  {/* Mute button at bottom-right (28x28px, backdrop blur 16px, 12px icon) */}
                  <button
                    type="button"
                    onClick={() => setMuted((m) => !m)}
                    aria-label={muted ? "Unmute" : "Mute"}
                    className="absolute bottom-4 right-4 z-10 flex h-7 w-7 items-center justify-center rounded-[16px] bg-[#303030]/40 text-white backdrop-blur-[16px] hover:bg-[#303030]/60"
                  >
                    {muted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                  </button>

                  {/* Mobile-only bottom-left overlay */}
                  <div className="lg:hidden absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent p-4 pr-14 text-white">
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
                        <span className="text-[14px] font-semibold leading-[18px]">
                          {reel.author.username}
                        </span>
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
                      <p className="line-clamp-2 text-[14px] leading-[18px]">
                        {reel.caption}
                      </p>
                    )}
                  </div>
                </div>

                {/* Right External Action Rail (60px wide, 20px item spacing, 12px/16px regular counts) */}
                <div className="ml-3 mb-1 flex w-[60px] shrink-0 flex-col items-center justify-end gap-5">
                  <button
                    type="button"
                    onClick={() => toggleLike(reel)}
                    className="flex flex-col items-center gap-1 hover:opacity-70"
                  >
                    <HeartIcon filled={reel.isLiked} className="h-6 w-6" />
                    <span className="text-[12px] font-normal leading-[16px]">
                      {formatCompactCount(reel.likesCount)}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActivePostModal(reel)}
                    className="flex flex-col items-center gap-1 hover:opacity-70"
                  >
                    <CommentIcon className="h-6 w-6" />
                    <span className="text-[12px] font-normal leading-[16px]">
                      {formatCompactCount(reel.commentsCount)}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void toggleRepost(reel)}
                    aria-label={reel.isReposted ? "Undo repost" : "Repost"}
                    className="flex flex-col items-center gap-1 hover:opacity-70"
                    style={reel.isReposted ? { color: "var(--ig-accent-blue)" } : undefined}
                  >
                    <Repeat2 className="h-6 w-6 stroke-[1.75]" />
                    {reel.repostsCount > 0 && (
                      <span className="text-[12px] font-normal leading-[16px]">
                        {formatCompactCount(reel.repostsCount)}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShareReel(reel)}
                    aria-label="Share"
                    className="flex flex-col items-center gap-1 hover:opacity-70"
                  >
                    <ShareIcon className="h-6 w-6" />
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleSave(reel)}
                    aria-label="Save"
                    className="hover:opacity-70"
                  >
                    <BookmarkIcon filled={reel.isSaved} className="h-6 w-6" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setActivePostModal(reel)}
                    aria-label="More options"
                    className="hover:opacity-70"
                  >
                    <MoreHorizontal className="h-6 w-6" />
                  </button>

                  <Link
                    href={`/${reel.author.username}`}
                    aria-label="Audio source"
                    className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-[4px] border border-[var(--ig-border)]"
                  >
                    <Disc3 className="h-4 w-4" />
                  </Link>
                </div>

                {/* Invisible Spacer on lg+ so the 9:16 video stays visually centered */}
                <div className="hidden lg:block w-[233px] shrink-0" />
              </div>
            );
          })
        )}
      </div>

      {/* Fixed Right-Edge Prev / Next Navigation Buttons (44x44px circular white pills) */}
      {reels.length > 1 && (
        <div className="fixed right-6 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-4 md:flex">
          <button
            type="button"
            disabled={activeIndex <= 0}
            onClick={() => scrollToIndex(activeIndex - 1)}
            aria-label="Navigate to previous reel"
            className="flex h-11 w-11 items-center justify-center rounded-full p-2 shadow-[0_4px_12px_rgba(0,0,0,0.15)] transition-opacity disabled:opacity-40"
            style={{
              backgroundColor: "var(--ig-bg-elevated)",
              color: "var(--ig-text-primary)",
            }}
          >
            <ChevronUp className="h-6 w-6" />
          </button>
          <button
            type="button"
            disabled={activeIndex >= reels.length - 1}
            onClick={() => scrollToIndex(activeIndex + 1)}
            aria-label="Navigate to next reel"
            className="flex h-11 w-11 items-center justify-center rounded-full p-2 shadow-[0_4px_12px_rgba(0,0,0,0.15)] transition-opacity disabled:opacity-40"
            style={{
              backgroundColor: "var(--ig-bg-elevated)",
              color: "var(--ig-text-primary)",
            }}
          >
            <ChevronDown className="h-6 w-6" />
          </button>
        </div>
      )}
      {shareReel && (
        <SharePostModal
          post={shareReel}
          open={Boolean(shareReel)}
          onClose={() => setShareReel(null)}
        />
      )}
    </div>
  );
}
