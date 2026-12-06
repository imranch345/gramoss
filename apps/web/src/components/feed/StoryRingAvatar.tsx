"use client";

import React from "react";

interface StoryRingAvatarProps {
  src: string | null;
  username: string;
  size?: number;
  hasStory?: boolean;
  hasUnviewed?: boolean;
  closeFriends?: boolean;
  onClick?: () => void;
  className?: string;
}

export function StoryRingAvatar({
  src,
  username,
  size = 56,
  hasStory = false,
  hasUnviewed = false,
  closeFriends = false,
  onClick,
  className = "",
}: StoryRingAvatarProps) {
  const ringPad = size >= 100 ? 4 : size >= 50 ? 2.5 : 2;
  const gapPad = size >= 100 ? 4 : 2;

  const ringClass = !hasStory
    ? ""
    : closeFriends
      ? "ig-story-ring-close"
      : hasUnviewed
        ? "ig-story-ring"
        : "ig-story-ring-seen";

  const avatarContent = src ? (
    <img
      src={src}
      alt={username}
      className="h-full w-full rounded-full object-cover"
    />
  ) : (
    <div
      className="flex h-full w-full items-center justify-center rounded-full font-semibold uppercase"
      style={{
        backgroundColor: "var(--ig-bg-elevated)",
        color: "var(--ig-text-primary)",
        fontSize: Math.max(11, Math.round(size * 0.34)),
      }}
    >
      {username.slice(0, 2)}
    </div>
  );

  const outerSize = hasStory ? size + (ringPad + gapPad) * 2 : size;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full ${ringClass} ${
        onClick ? "cursor-pointer" : "cursor-default"
      } ${className}`}
      style={{
        width: outerSize,
        height: outerSize,
        padding: hasStory ? ringPad : 0,
      }}
    >
      <div
        className="flex h-full w-full items-center justify-center rounded-full"
        style={{
          backgroundColor: "var(--ig-bg-primary)",
          padding: hasStory ? gapPad : 0,
        }}
      >
        <div
          className="overflow-hidden rounded-full border"
          style={{
            width: size,
            height: size,
            borderColor: "var(--ig-border-light)",
          }}
        >
          {avatarContent}
        </div>
      </div>
    </button>
  );
}
