"use client";

import React, { useRef } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import type { StoryGroupDTO } from "@gramoss/shared";
import { StoryRingAvatar } from "./StoryRingAvatar";
import { useApp } from "../providers/AppProvider";

export function StoriesBar({ groups }: { groups: StoryGroupDTO[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const { user, setActiveStoryModal, openCreateModal } = useApp();

  const ownGroupIndex = user
    ? groups.findIndex((g) => g.author.id === user.id)
    : -1;
  const ownGroup = ownGroupIndex >= 0 ? groups[ownGroupIndex] : null;
  const otherGroups = groups.filter((g) => !user || g.author.id !== user.id);

  if (!user && groups.length === 0) return null;

  const scrollBy = (offset: number) => {
    scrollRef.current?.scrollBy({ left: offset, behavior: "smooth" });
  };

  return (
    <div className="relative mx-auto mb-4 w-full max-w-[630px]">
      <div
        ref={scrollRef}
        className="no-scrollbar flex items-center gap-4 overflow-x-auto px-2 py-2"
      >
        {/* Own "Your story" tile */}
        {user && (
          <div className="flex w-[68px] shrink-0 flex-col items-center gap-1.5">
            <div className="relative">
              <StoryRingAvatar
                src={user.avatarUrl}
                username={user.username}
                size={56}
                hasStory={Boolean(ownGroup)}
                hasUnviewed={ownGroup?.hasUnviewed ?? false}
                onClick={() => {
                  if (ownGroup) {
                    setActiveStoryModal({ groups, startIndex: ownGroupIndex });
                  } else {
                    openCreateModal("STORY");
                  }
                }}
              />
              <button
                type="button"
                aria-label="Add to story"
                onClick={(e) => {
                  e.stopPropagation();
                  openCreateModal("STORY");
                }}
                className="absolute bottom-0 right-0 flex h-5 w-5 items-center justify-center rounded-full border-2 bg-[#0095F6] text-white hover:bg-[#1877F2]"
                style={{ borderColor: "var(--ig-bg-primary)" }}
              >
                <Plus className="h-3 w-3 stroke-[3]" />
              </button>
            </div>
            <span
              className="w-full truncate text-center text-xs"
              style={{ color: "var(--ig-text-secondary)" }}
            >
              Your story
            </span>
          </div>
        )}

        {otherGroups.map((group) => {
          const idx = groups.findIndex((g) => g.author.id === group.author.id);
          return (
            <div
              key={group.author.id}
              className="flex w-[68px] shrink-0 flex-col items-center gap-1.5"
            >
              <StoryRingAvatar
                src={group.author.avatarUrl}
                username={group.author.username}
                size={56}
                hasStory
                hasUnviewed={group.hasUnviewed}
                onClick={() =>
                  setActiveStoryModal({ groups, startIndex: idx >= 0 ? idx : 0 })
                }
              />
              <span
                className="w-full truncate text-center text-xs"
                style={{
                  color: group.hasUnviewed
                    ? "var(--ig-text-primary)"
                    : "var(--ig-text-secondary)",
                }}
              >
                {group.author.username}
              </span>
            </div>
          );
        })}
      </div>

      {groups.length > 6 && (
        <>
          <button
            type="button"
            onClick={() => scrollBy(-260)}
            aria-label="Scroll stories left"
            className="hidden md:flex absolute left-2 top-7 h-6 w-6 items-center justify-center rounded-full bg-white/90 text-black shadow-md hover:bg-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(260)}
            aria-label="Scroll stories right"
            className="hidden md:flex absolute right-2 top-7 h-6 w-6 items-center justify-center rounded-full bg-white/90 text-black shadow-md hover:bg-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </>
      )}
    </div>
  );
}
