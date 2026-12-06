"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { formatRelativeTime, type NotificationDTO } from "@gramoss/shared";
import { useApp } from "../providers/AppProvider";
import { StoryRingAvatar } from "../feed/StoryRingAvatar";

export function NotificationsDrawer() {
  const { activeDrawer, setActiveDrawer, user } = useApp();
  const [items, setItems] = useState<NotificationDTO[]>([]);
  const [loading, setLoading] = useState(false);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { notifications: NotificationDTO[] };
        setItems(data.notifications);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (activeDrawer === "notifications") {
      void loadNotifications();
    }
  }, [activeDrawer, loadNotifications]);

  if (activeDrawer !== "notifications") return null;

  const handleFollowRequest = async (
    action: "APPROVE_FOLLOW" | "DECLINE_FOLLOW",
    n: NotificationDTO
  ) => {
    await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        actorId: n.actor.id,
        notificationId: n.id,
      }),
    });
    setItems((prev) => prev.filter((item) => item.id !== n.id));
  };

  return (
    <aside
      className="fixed inset-y-0 left-0 z-40 w-full border-r md:left-[72px] md:w-[397px] md:rounded-r-2xl"
      style={{
        backgroundColor: "var(--ig-bg-primary)",
        borderColor: "var(--ig-border)",
        boxShadow: "var(--ig-shadow)",
      }}
    >
      <div
        className="flex items-center justify-between border-b p-5"
        style={{ borderColor: "var(--ig-border)" }}
      >
        <h2 className="text-2xl font-semibold">Notifications</h2>
        <button
          type="button"
          onClick={() => setActiveDrawer("none")}
          className="md:hidden p-1"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="h-[calc(100%-73px)] overflow-y-auto p-3">
        {!user ? (
          <div className="p-6 text-center text-sm text-[var(--ig-text-secondary)]">
            <Link href="/accounts/login" className="font-semibold text-[#0095F6]">
              Log in
            </Link>{" "}
            to see your notifications.
          </div>
        ) : loading ? (
          <div className="p-4 text-sm text-[var(--ig-text-secondary)]">Loading...</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--ig-text-secondary)]">
            Activity on your posts and follow requests will appear here.
          </div>
        ) : (
          <div className="space-y-1">
            {items.map((n) => (
              <div
                key={n.id}
                className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 hover:bg-[var(--ig-hover-surface)]"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Link
                    href={`/${n.actor.username}`}
                    onClick={() => setActiveDrawer("none")}
                  >
                    <StoryRingAvatar
                      src={n.actor.avatarUrl}
                      username={n.actor.username}
                      size={44}
                    />
                  </Link>
                  <div className="min-w-0 text-sm">
                    <Link
                      href={`/${n.actor.username}`}
                      onClick={() => setActiveDrawer("none")}
                      className="mr-1 font-semibold"
                    >
                      {n.actor.username}
                    </Link>
                    <span>{n.message}</span>{" "}
                    <span className="text-xs text-[var(--ig-text-secondary)]">
                      {formatRelativeTime(n.createdAt)}
                    </span>
                  </div>
                </div>

                {n.type === "FOLLOW_REQUEST" ? (
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleFollowRequest("APPROVE_FOLLOW", n)}
                      className="rounded-lg bg-[#0095F6] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFollowRequest("DECLINE_FOLLOW", n)}
                      className="rounded-lg px-3 py-1.5 text-xs font-semibold"
                      style={{ backgroundColor: "var(--ig-bg-elevated)" }}
                    >
                      Delete
                    </button>
                  </div>
                ) : n.postThumbnailUrl ? (
                  <img
                    src={n.postThumbnailUrl}
                    alt="Post"
                    className="h-11 w-11 shrink-0 rounded object-cover"
                  />
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
