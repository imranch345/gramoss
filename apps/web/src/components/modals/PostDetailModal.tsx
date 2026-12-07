"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Repeat2, Smile, X } from "lucide-react";
import {
  formatCompactCount,
  formatRelativeTime,
  MEDIA_FILTERS,
  type CommentDTO,
  type PostDTO,
} from "@gramoss/shared";
import { useApp } from "../providers/AppProvider";
import { SharePostModal } from "./SharePostModal";
import {
  BookmarkIcon,
  CommentIcon,
  HeartIcon,
  ShareIcon,
  VerifiedBadge,
} from "../icons/InstagramIcons";
import { StoryRingAvatar } from "../feed/StoryRingAvatar";

export function PostDetailModal() {
  const { activePostModal, setActivePostModal, user } = useApp();
  const [post, setPost] = useState<PostDTO | null>(null);
  const [comments, setComments] = useState<CommentDTO[]>([]);
  const [slideIdx, setSlideIdx] = useState(0);
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    if (!activePostModal) {
      setPost(null);
      setComments([]);
      setSlideIdx(0);
      return;
    }
    setPost(activePostModal);
    setComments(activePostModal.previewComments);
    setSlideIdx(0);

    void fetch(`/api/posts/${activePostModal.id}/comments`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { comments?: CommentDTO[] } | null) => {
        if (data?.comments) setComments(data.comments);
      })
      .catch(() => {});
  }, [activePostModal]);

  if (!activePostModal || !post) return null;

  const media = post.media[slideIdx] ?? post.media[0];
  const filterCss =
    MEDIA_FILTERS.find((f) => f.id === media?.filterName)?.cssFilter ?? "none";

  const toggleLike = async () => {
    if (!user) {
      window.location.href = "/accounts/login";
      return;
    }
    const res = await fetch(`/api/posts/${post.id}/like`, { method: "POST" });
    if (res.ok) {
      const data = (await res.json()) as { isLiked: boolean; likesCount: number };
      setPost((p) => (p ? { ...p, isLiked: data.isLiked, likesCount: data.likesCount } : p));
    }
  };

  const toggleSave = async () => {
    if (!user) {
      window.location.href = "/accounts/login";
      return;
    }
    const res = await fetch(`/api/posts/${post.id}/save`, { method: "POST" });
    if (res.ok) {
      const data = (await res.json()) as { isSaved: boolean };
      setPost((p) => (p ? { ...p, isSaved: data.isSaved } : p));
    }
  };

  const toggleRepost = async () => {
    if (!user) {
      window.location.href = "/accounts/login";
      return;
    }
    const res = await fetch(`/api/posts/${post.id}/repost`, { method: "POST" });
    if (res.ok) {
      const data = (await res.json()) as { isReposted: boolean; repostsCount: number };
      setPost((p) =>
        p ? { ...p, isReposted: data.isReposted, repostsCount: data.repostsCount } : p
      );
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      window.location.href = "/accounts/login";
      return;
    }
    if (!text.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/posts/${post.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (res.ok) {
        const data = (await res.json()) as { comment: CommentDTO };
        setComments((prev) => [data.comment, ...prev]);
        setPost((p) => (p ? { ...p, commentsCount: p.commentsCount + 1 } : p));
        setText("");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 md:p-8"
      onClick={() => setActivePostModal(null)}
    >
      <button
        type="button"
        onClick={() => setActivePostModal(null)}
        aria-label="Close post"
        className="absolute right-4 top-4 rounded-full p-2 text-white hover:bg-white/10"
      >
        <X className="h-7 w-7" />
      </button>

      {/* 16px outer rounded corners matching Instagram Web Post Detail Modal */}
      <div
        className="flex h-full max-h-[min(calc(100vh-40px),795px)] w-full max-w-[min(calc(100%-32px),1130px)] flex-col overflow-hidden rounded-[16px] md:flex-row"
        style={{ backgroundColor: "var(--ig-bg-primary)" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Media */}
        <div className="relative flex min-h-[300px] flex-1 items-center justify-center bg-black md:min-h-[450px]">
          {media && media.type === "VIDEO" ? (
            <video
              src={media.url}
              controls
              autoPlay
              loop
              playsInline
              className="max-h-full w-full object-contain"
              style={{ filter: filterCss }}
            />
          ) : media ? (
            <img
              src={media.url}
              alt={media.altText || post.caption || post.author.username}
              className="max-h-full w-full object-contain"
              style={{ filter: filterCss }}
            />
          ) : null}
          {post.media.length > 1 && (
            <>
              {slideIdx > 0 && (
                <button
                  type="button"
                  onClick={() => setSlideIdx((i) => i - 1)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/85 p-1.5 text-black"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              )}
              {slideIdx < post.media.length - 1 && (
                <button
                  type="button"
                  onClick={() => setSlideIdx((i) => i + 1)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/85 p-1.5 text-black"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </>
          )}
        </div>

        {/* Right Details & Comments (460-500px wide) */}
        <div
          className="flex w-full flex-col border-l md:w-[460px] lg:w-[500px]"
          style={{ borderColor: "var(--ig-border-light)" }}
        >
          {/* Author Header (60px tall, 32px avatar, 14px/18px/600 username) */}
          <div
            className="flex h-[60px] shrink-0 items-center gap-3 border-b px-4"
            style={{ borderColor: "var(--ig-border-light)" }}
          >
            <StoryRingAvatar
              src={post.author.avatarUrl}
              username={post.author.username}
              size={32}
            />
            <div className="flex-1 leading-[18px]">
              <div className="flex items-center gap-1">
                <Link
                  href={`/${post.author.username}`}
                  onClick={() => setActivePostModal(null)}
                  className="text-[14px] font-semibold leading-[18px] hover:opacity-70"
                >
                  {post.author.username}
                </Link>
                {post.author.isVerified && <VerifiedBadge className="h-3.5 w-3.5" />}
              </div>
              {post.location && (
                <div
                  className="text-[12px] leading-[16px]"
                  style={{ color: "var(--ig-text-secondary)" }}
                >
                  {post.location}
                </div>
              )}
            </div>
          </div>

          {/* Scrollable Caption + Comments (14px/18px) */}
          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            {post.caption && (
              <div className="flex gap-3 text-[14px] leading-[18px]">
                <StoryRingAvatar
                  src={post.author.avatarUrl}
                  username={post.author.username}
                  size={32}
                />
                <div>
                  <Link
                    href={`/${post.author.username}`}
                    onClick={() => setActivePostModal(null)}
                    className="mr-1.5 font-semibold"
                  >
                    {post.author.username}
                  </Link>
                  <span>{post.caption}</span>
                  <div
                    className="mt-1.5 text-[12px] leading-[16px]"
                    style={{ color: "var(--ig-text-secondary)" }}
                  >
                    {formatRelativeTime(post.createdAt)}
                  </div>
                </div>
              </div>
            )}

            {comments.map((c) => (
              <div key={c.id} className="flex gap-3 text-[14px] leading-[18px]">
                <StoryRingAvatar
                  src={c.author.avatarUrl}
                  username={c.author.username}
                  size={32}
                />
                <div className="flex-1">
                  <div>
                    <Link
                      href={`/${c.author.username}`}
                      onClick={() => setActivePostModal(null)}
                      className="mr-1.5 font-semibold"
                    >
                      {c.author.username}
                    </Link>
                    <span>{c.text}</span>
                  </div>
                  <div
                    className="mt-1 text-[12px] leading-[16px]"
                    style={{ color: "var(--ig-text-secondary)" }}
                  >
                    {formatRelativeTime(c.createdAt)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Bottom Actions + Likes (40px icon bar, #efefef / #dbdfe4 border, 14px/18px likes) */}
          <div
            className="border-t px-4 py-2.5"
            style={{ borderColor: "var(--ig-border-light)" }}
          >
            <div className="mb-1.5 flex h-[36px] items-center justify-between">
              <div className="flex items-center gap-4">
                <button type="button" onClick={toggleLike} className="hover:opacity-70">
                  <HeartIcon filled={post.isLiked} className="h-6 w-6" />
                </button>
                <CommentIcon className="h-6 w-6" />
                <button
                  type="button"
                  onClick={toggleRepost}
                  aria-label="Repost"
                  className="flex items-center gap-1 hover:opacity-70"
                  style={post.isReposted ? { color: "var(--ig-accent-blue)" } : undefined}
                >
                  <Repeat2 className="h-6 w-6 stroke-[1.75]" />
                  {!post.hideLikeAndViewCounts && post.repostsCount > 0 && (
                    <span className="text-[13px] font-semibold">
                      {formatCompactCount(post.repostsCount)}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShareOpen(true)}
                  aria-label="Share"
                  className="hover:opacity-70"
                >
                  <ShareIcon className="h-6 w-6" />
                </button>
              </div>
              <button type="button" onClick={toggleSave} className="hover:opacity-70">
                <BookmarkIcon filled={post.isSaved} className="h-6 w-6" />
              </button>
            </div>
            {!post.hideLikeAndViewCounts && (
              <div className="text-[14px] font-semibold leading-[18px]">
                {post.likesCount.toLocaleString()} {post.likesCount === 1 ? "like" : "likes"}
              </div>
            )}
            <div
              className="mt-0.5 text-[11px] uppercase tracking-wide"
              style={{ color: "var(--ig-text-secondary)" }}
            >
              {formatRelativeTime(post.createdAt)}
            </div>
          </div>

          {/* Comment Input Bar (44px tall, Emoji icon left, 14px/18px input) */}
          {!post.commentsDisabled && (
            <form
              onSubmit={handleComment}
              className="flex h-[46px] items-center gap-3 border-t px-4"
              style={{ borderColor: "var(--ig-border-light)" }}
            >
              <button
                type="button"
                aria-label="Add emoji"
                onClick={() => setText((t) => `${t}❤️`)}
                className="shrink-0 hover:opacity-70"
              >
                <Smile className="h-6 w-6" />
              </button>
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 bg-transparent text-[14px] leading-[18px] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!text.trim() || submitting}
                className="text-[14px] font-semibold leading-[18px] disabled:opacity-40"
                style={{ color: "var(--ig-accent-blue)" }}
              >
                Post
              </button>
            </form>
          )}
        </div>
      </div>
      <SharePostModal post={post} open={shareOpen} onClose={() => setShareOpen(false)} />
    </div>
  );
}
