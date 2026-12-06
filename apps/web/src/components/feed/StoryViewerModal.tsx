"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";
import { formatRelativeTime } from "@gramoss/shared";
import { useApp } from "../providers/AppProvider";
import { HeartIcon, ShareIcon, VerifiedBadge } from "../icons/InstagramIcons";

export function StoryViewerModal() {
  const { activeStoryModal, setActiveStoryModal, user } = useApp();
  const [groupIdx, setGroupIdx] = useState(0);
  const [storyIdx, setStoryIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [replyText, setReplyText] = useState("");
  const [liked, setLiked] = useState(false);
  const [sentNotice, setSentNotice] = useState<string | null>(null);

  useEffect(() => {
    if (activeStoryModal) {
      setGroupIdx(activeStoryModal.startIndex);
      setStoryIdx(0);
      setProgress(0);
      setPaused(false);
      setLiked(false);
    }
  }, [activeStoryModal]);

  const currentGroup = activeStoryModal?.groups[groupIdx];
  const currentStory = currentGroup?.stories[storyIdx];

  const goNext = useCallback(() => {
    if (!activeStoryModal || !currentGroup) return;
    if (storyIdx < currentGroup.stories.length - 1) {
      setStoryIdx((i) => i + 1);
      setProgress(0);
    } else if (groupIdx < activeStoryModal.groups.length - 1) {
      setGroupIdx((g) => g + 1);
      setStoryIdx(0);
      setProgress(0);
    } else {
      setActiveStoryModal(null);
    }
  }, [activeStoryModal, currentGroup, storyIdx, groupIdx, setActiveStoryModal]);

  const goPrev = useCallback(() => {
    if (!activeStoryModal) return;
    if (storyIdx > 0) {
      setStoryIdx((i) => i - 1);
      setProgress(0);
    } else if (groupIdx > 0) {
      const prevGroup = activeStoryModal.groups[groupIdx - 1];
      setGroupIdx((g) => g - 1);
      setStoryIdx(Math.max(0, (prevGroup?.stories.length ?? 1) - 1));
      setProgress(0);
    }
  }, [activeStoryModal, storyIdx, groupIdx]);

  useEffect(() => {
    if (!activeStoryModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveStoryModal(null);
      else if (e.key === "ArrowRight") goNext();
      else if (e.key === "ArrowLeft") goPrev();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeStoryModal, goNext, goPrev, setActiveStoryModal]);

  useEffect(() => {
    if (!currentStory || !user) return;
    void fetch(`/api/stories/${currentStory.id}/view`, { method: "POST" }).catch(() => {});
  }, [currentStory, user]);

  useEffect(() => {
    if (!activeStoryModal || paused) return;
    const interval = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          goNext();
          return 0;
        }
        return p + 2;
      });
    }, 100);
    return () => clearInterval(interval);
  }, [activeStoryModal, paused, goNext]);

  if (!activeStoryModal || !currentGroup || !currentStory) return null;

  const isOwnStory = user?.id === currentGroup.author.id;

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = replyText.trim();
    if (!trimmed) return;
    if (!user) {
      window.location.href = "/accounts/login";
      return;
    }
    setReplyText("");
    try {
      const convoRes = await fetch("/api/direct/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientUsername: currentGroup.author.username }),
      });
      if (convoRes.ok) {
        const { conversationId } = (await convoRes.json()) as { conversationId: string };
        await fetch(`/api/direct/conversations/${conversationId}/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: `Replied to your story: ${trimmed}` }),
        });
        setSentNotice("Reply sent to Direct");
      } else {
        setSentNotice("Could not send reply");
      }
    } catch {
      setSentNotice("Could not send reply");
    }
    setTimeout(() => setSentNotice(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1a1a1a]/95">
      <button
        type="button"
        onClick={() => setActiveStoryModal(null)}
        aria-label="Close stories"
        className="absolute right-5 top-5 z-20 rounded-full p-2 text-white/90 hover:bg-white/10"
      >
        <X className="h-7 w-7" />
      </button>

      <button
        type="button"
        onClick={goPrev}
        aria-label="Previous story"
        className="hidden md:flex mr-4 h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      <div className="relative h-full max-h-[840px] w-full max-w-[440px] overflow-hidden bg-black md:h-[88vh] md:rounded-lg">
        {currentStory.mediaType === "VIDEO" ? (
          <video
            key={currentStory.id}
            src={currentStory.mediaUrl}
            autoPlay={!paused}
            loop
            playsInline
            className="h-full w-full object-cover"
          />
        ) : (
          <img
            src={currentStory.mediaUrl}
            alt={currentStory.caption || currentGroup.author.username}
            className="h-full w-full object-cover"
          />
        )}

        {/* Top gradient + progress bars */}
        <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/75 via-black/30 to-transparent p-3 pt-3">
          <div className="mb-3 flex gap-1">
            {currentGroup.stories.map((st, idx) => (
              <div key={st.id} className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/30">
                <div
                  className="h-full bg-white transition-all duration-100"
                  style={{
                    width:
                      idx < storyIdx ? "100%" : idx === storyIdx ? `${progress}%` : "0%",
                  }}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between text-white">
            <div className="flex items-center gap-2.5">
              <img
                src={
                  currentGroup.author.avatarUrl ||
                  "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&q=80"
                }
                alt={currentGroup.author.username}
                className="h-8 w-8 rounded-full object-cover"
              />
              <span className="text-sm font-semibold">{currentGroup.author.username}</span>
              {currentGroup.author.isVerified && <VerifiedBadge className="h-3.5 w-3.5" />}
              <span className="text-xs text-white/70">
                {formatRelativeTime(currentStory.createdAt)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Play story" : "Pause story"}
              className="rounded-full p-1 text-white/90 hover:bg-white/10"
            >
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Left/Right tap navigation zones */}
        <div className="absolute inset-y-20 inset-x-0 flex">
          <button
            type="button"
            aria-label="Previous"
            onClick={goPrev}
            className="h-full w-1/3 cursor-pointer bg-transparent"
          />
          <div className="h-full w-1/3" onClick={() => setPaused((p) => !p)} />
          <button
            type="button"
            aria-label="Next"
            onClick={goNext}
            className="h-full w-1/3 cursor-pointer bg-transparent"
          />
        </div>

        {/* Caption & Reply Bar */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4">
          {currentStory.caption && (
            <p className="mb-3 text-center text-sm text-white drop-shadow">
              {currentStory.caption}
            </p>
          )}
          {sentNotice && (
            <div className="mb-2 text-center text-xs font-medium text-[#0095F6]">
              {sentNotice}
            </div>
          )}
          {isOwnStory ? (
            <div className="text-center text-xs text-white/80">
              Seen by {currentStory.viewsCount}
            </div>
          ) : (
            <form onSubmit={sendReply} className="flex items-center gap-3">
              <input
                type="text"
                value={replyText}
                onFocus={() => setPaused(true)}
                onBlur={() => setPaused(false)}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={`Reply to ${currentGroup.author.username}...`}
                className="flex-1 rounded-full border border-white/40 bg-black/30 px-4 py-2 text-sm text-white placeholder:text-white/70 focus:border-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setLiked((l) => !l)}
                aria-label="Like story"
                className="text-white transition-transform active:scale-125"
              >
                <HeartIcon filled={liked} className="h-6 w-6" />
              </button>
              <button type="submit" aria-label="Send reply" className="text-white">
                <ShareIcon className="h-6 w-6" />
              </button>
            </form>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={goNext}
        aria-label="Next story"
        className="hidden md:flex ml-4 h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
}
