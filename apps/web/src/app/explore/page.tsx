"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Copy, Film, Search, X } from "lucide-react";
import type { PostDTO } from "@gramoss/shared";
import { useApp } from "@/components/providers/AppProvider";

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTag = searchParams.get("tag") || "";
  const { setActivePostModal, setActiveDrawer } = useApp();
  const [posts, setPosts] = useState<PostDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const url = activeTag
      ? `/api/explore?tag=${encodeURIComponent(activeTag)}`
      : "/api/explore";
    void fetch(url, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { posts: [] }))
      .then((data: { posts: PostDTO[] }) => setPosts(data.posts || []))
      .finally(() => setLoading(false));
  }, [activeTag]);

  return (
    <div className="mx-auto w-full max-w-[1457px] px-2 pt-6 pb-10 md:w-[74%] md:px-5">
      {/* Centered 609x40px Pill Search Bar matching Instagram Web Explore */}
      <div className="mx-auto mb-6 flex max-w-[609px] items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveDrawer("search")}
          className="flex h-[40px] w-full items-center gap-2.5 rounded-[25px] px-4 text-left text-[16px] leading-[18px]"
          style={{
            backgroundColor: "var(--ig-bg-secondary)",
            color: "var(--ig-text-secondary)",
          }}
        >
          <Search className="h-4 w-4 shrink-0 text-[#8e8e8e]" />
          <span>Search</span>
        </button>

        {activeTag && (
          <button
            type="button"
            onClick={() => router.push("/explore")}
            className="ig-btn-secondary flex h-[40px] shrink-0 items-center gap-1.5 rounded-[25px] px-4 text-sm font-semibold"
          >
            <span>#{activeTag}</span>
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-3 gap-[1px] md:grid-cols-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="aspect-[3/4] animate-pulse bg-[var(--ig-bg-surface)]"
            />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="py-20 text-center text-sm text-[var(--ig-text-secondary)]">
          {activeTag
            ? `No explore posts found for #${activeTag}.`
            : "No explore posts yet."}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-[1px] md:grid-cols-4">
          {posts.map((post) => {
            const firstMedia = post.media[0];
            return (
              <button
                key={post.id}
                type="button"
                onClick={() => setActivePostModal(post)}
                className="group relative aspect-[3/4] cursor-pointer overflow-hidden bg-black"
              >
                {firstMedia && firstMedia.type === "VIDEO" ? (
                  <video
                    src={firstMedia.url}
                    muted
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                ) : firstMedia ? (
                  <img
                    src={firstMedia.url}
                    alt={firstMedia.altText || post.caption || "Explore media"}
                    className="h-full w-full object-cover"
                  />
                ) : null}

                {/* Corner Type Indicator (24x24px, 15px offset) */}
                {(post.isReel || post.media.length > 1) && (
                  <div
                    className="absolute right-[15px] top-[15px] text-white"
                    style={{
                      filter:
                        "drop-shadow(0 0 0.75px rgba(0,0,0,0.42)) drop-shadow(0 1px 0.5px rgba(0,0,0,0.18)) drop-shadow(0 2px 3px rgba(0,0,0,0.2))",
                    }}
                  >
                    {post.isReel ? (
                      <Film className="h-6 w-6" />
                    ) : (
                      <Copy className="h-6 w-6" />
                    )}
                  </div>
                )}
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
