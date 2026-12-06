"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import {
  formatRelativeTime,
  MEDIA_FILTERS,
  type CommentDTO,
  type PostDTO,
} from "@gramoss/shared";
import { useApp } from "../providers/AppProvider";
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

      <div
        className="flex h-full max-h-[820px] w-full max-w-[1060px] flex-col overflow-hidden rounded-sm md:flex-row"
        style={{ backgroundColor: "var(--ig-bg-primary)" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Media */}
        <div className="relative flex flex-1 items-center justify-center bg-black">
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

        {/* Right Details & Comments */}
        <div
          className="flex w-full flex-col border-l md:w-[420px]"
          style={{ borderColor: "var(--ig-border)" }}
        >
          {/* Author Header */}
          <div
            className="flex items-center gap-3 border-b px-4 py-3.5"
            style={{ borderColor: "var(--ig-border)" }}
          >
            <StoryRingAvatar
              src={post.author.avatarUrl}
              username={post.author.username}
              size={32}
            />
            <div className="flex-1 leading-tight">
              <div className="flex items-center gap-1">
                <Link
                  href={`/${post.author.username}`}
                  onClick={() => setActivePostModal(null)}
                  className="text-sm font-semibold hover:opacity-70"
                >
                  {post.author.username}
                </Link>
                {post.author.isVerified && <VerifiedBadge className="h-3.5 w-3.5" />}
              </div>
              {post.location && (
                <div className="text-xs" style={{ color: "var(--ig-text-secondary)" }}>
                  {post.location}
                </div>
              )}
            </div>
          </div>

          {/* Scrollable Caption + Comments */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {post.caption && (
              <div className="flex gap-3 text-sm">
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
                    className="mt-1.5 text-xs"
                    style={{ color: "var(--ig-text-secondary)" }}
                  >
                    {formatRelativeTime(post.createdAt)}
                  </div>
                </div>
              </div>
            )}

            {comments.map((c) => (
              <div key={c.id} className="flex gap-3 text-sm">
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
                    className="mt-1 text-xs"
                    style={{ color: "var(--ig-text-secondary)" }}
                  >
                    {formatRelativeTime(c.createdAt)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Bottom Actions + Input */}
          <div
            className="border-t px-4 py-3"
            style={{ borderColor: "var(--ig-border)" }}
          >
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button type="button" onClick={toggleLike}>
                  <HeartIcon filled={post.isLiked} className="h-6 w-6" />
                </button>
                <CommentIcon className="h-6 w-6" />
                <ShareIcon className="h-6 w-6" />
              </div>
              <button type="button" onClick={toggleSave}>
                <BookmarkIcon filled={post.isSaved} className="h-6 w-6" />
              </button>
            </div>
            {!post.hideLikeAndViewCounts && (
              <div className="text-sm font-semibold">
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

          {!post.commentsDisabled && (
            <form
              onSubmit={handleComment}
              className="flex items-center gap-2 border-t px-4 py-3"
              style={{ borderColor: "var(--ig-border)" }}
            >
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 bg-transparent text-sm focus:outline-none"
              />
              <button
                type="submit"
                disabled={!text.trim() || submitting}
                className="text-sm font-semibold text-[#0095F6] disabled:opacity-40"
              >
                Post
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
