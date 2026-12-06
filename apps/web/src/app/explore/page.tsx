"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Copy, Film, Heart, MessageCircle } from "lucide-react";
import { formatCompactCount, type PostDTO } from "@gramoss/shared";
import { useApp } from "@/components/providers/AppProvider";

const FEATURED_TAGS = ["all", "tokyo", "minimalism", "architecture", "cinematography", "landscape"];

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTag = searchParams.get("tag") || "all";
  const { setActivePostModal } = useApp();
  const [posts, setPosts] = useState<PostDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const url =
      activeTag === "all"
        ? "/api/explore"
        : `/api/explore?tag=${encodeURIComponent(activeTag)}`;
    void fetch(url, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { posts: [] }))
      .then((data: { posts: PostDTO[] }) => setPosts(data.posts || []))
      .finally(() => setLoading(false));
  }, [activeTag]);

  return (
    <div className="mx-auto max-w-[975px] px-1 py-4 md:px-5 md:py-6">
      {/* Filter Tag Bar */}
      <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto px-2 md:px-0">
        {FEATURED_TAGS.map((tag) => {
          const selected = activeTag === tag;
          return (
            <button
              key={tag}
              type="button"
              onClick={() =>
                router.push(tag === "all" ? "/explore" : `/explore?tag=${encodeURIComponent(tag)}`)
              }
              className={`shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                selected
                  ? "bg-[var(--ig-text-primary)] text-[var(--ig-bg-primary)]"
                  : "bg-[var(--ig-bg-elevated)] hover:opacity-80"
              }`}
            >
              {tag === "all" ? "For You" : `#${tag}`}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid grid-cols-3 gap-1">
          {Array.from({ length: 9 }).map((_, i) => (
            <div
              key={i}
              className="aspect-square animate-pulse bg-[var(--ig-bg-elevated)]"
            />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="py-20 text-center text-sm text-[var(--ig-text-secondary)]">
          No explore posts found for #{activeTag}.
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-[3px] md:gap-1">
          {posts.map((post, idx) => {
            const firstMedia = post.media[0];
            // Classic Instagram Explore mosaic: every 3rd/10th reel item spans 2 rows
            const isTallTile = post.isReel || idx % 10 === 2;
            return (
              <button
                key={post.id}
                type="button"
                onClick={() => setActivePostModal(post)}
                className={`group relative overflow-hidden bg-black ${
                  isTallTile ? "row-span-2 aspect-[1/2]" : "aspect-square"
                }`}
              >
                {firstMedia && (
                  <img
                    src={firstMedia.url}
                    alt={firstMedia.altText || post.caption || "Explore media"}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                )}

                {/* Corner Type Indicator */}
                <div className="absolute right-2.5 top-2.5 text-white drop-shadow">
                  {post.isReel ? (
                    <Film className="h-5 w-5" />
                  ) : post.media.length > 1 ? (
                    <Copy className="h-5 w-5" />
                  ) : null}
                </div>

                {/* Hover Overlay */}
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

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading Explore...</div>}>
      <ExploreContent />
    </Suspense>
  );
}
