"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Edit, Heart, Info, Send } from "lucide-react";
import {
  formatRelativeTime,
  type ConversationDTO,
  type MessageDTO,
} from "@gramoss/shared";
import { useApp } from "@/components/providers/AppProvider";
import { StoryRingAvatar } from "@/components/feed/StoryRingAvatar";
import { MessengerIcon, VerifiedBadge } from "@/components/icons/InstagramIcons";

export default function DirectInboxPage() {
  const { user } = useApp();
  const [conversations, setConversations] = useState<ConversationDTO[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageDTO[]>([]);
  const [tab, setTab] = useState<"primary" | "general" | "requests">("primary");
  const [draft, setDraft] = useState("");
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [recipientInput, setRecipientInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const loadConversations = useCallback(async () => {
    if (!user) return;
    const res = await fetch("/api/direct/conversations", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { conversations: ConversationDTO[] };
      setConversations(data.conversations);
      if (!activeId && data.conversations[0]) {
        setActiveId(data.conversations[0].id);
      }
    }
  }, [user, activeId]);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!activeId || !user) return;
    void fetch(`/api/direct/conversations/${activeId}/messages`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { messages: [] }))
      .then((data: { messages: MessageDTO[] }) => setMessages(data.messages || []));
  }, [activeId, user]);

  if (!user) {
    return (
      <div className="flex h-[80vh] flex-col items-center justify-center gap-3 p-6 text-center">
        <MessengerIcon className="h-14 w-14" />
        <h1 className="text-xl font-semibold">Your Messages</h1>
        <p className="text-sm text-[var(--ig-text-secondary)]">
          Log in to send private photos and messages to friends.
        </p>
        <Link
          href="/accounts/login"
          className="rounded-lg bg-[#0095F6] px-5 py-2 text-sm font-semibold text-white"
        >
          Log in
        </Link>
      </div>
    );
  }

  const filteredConversations = conversations.filter((c) => {
    if (tab === "requests") return !c.isAccepted;
    if (tab === "general") return c.isAccepted && c.isGeneral;
    return c.isAccepted && !c.isGeneral;
  });

  const activeConvo = conversations.find((c) => c.id === activeId) ?? null;
  const activePeer = activeConvo?.participants[0];

  const handleSend = async (e?: React.FormEvent, quickText?: string) => {
    e?.preventDefault();
    const text = (quickText ?? draft).trim();
    if (!text || !activeId) return;
    if (!quickText) setDraft("");

    const res = await fetch(`/api/direct/conversations/${activeId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (res.ok) {
      const data = (await res.json()) as { message: MessageDTO };
      setMessages((prev) => [...prev, data.message]);
      void loadConversations();
    }
  };

  const handleReact = async (msgId: string) => {
    if (!activeId) return;
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId ? { ...m, reaction: m.reaction ? null : "❤️" } : m
      )
    );
    await fetch(`/api/direct/conversations/${activeId}/messages`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messageId: msgId, reaction: "❤️" }),
    });
  };

  const handleStartChat = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/direct/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipientUsername: recipientInput.trim() }),
    });
    const data = (await res.json()) as { conversationId?: string; error?: string };
    if (!res.ok || !data.conversationId) {
      setError(data.error || "User not found");
      return;
    }
    setNewChatOpen(false);
    setRecipientInput("");
    setActiveId(data.conversationId);
    void loadConversations();
  };

  return (
    <div className="flex h-[calc(100vh-109px)] md:h-screen overflow-hidden">
      {/* Left Thread List */}
      <section
        className={`flex w-full flex-col border-r md:w-[350px] shrink-0 ${
          activeConvo ? "hidden md:flex" : "flex"
        }`}
        style={{ borderColor: "var(--ig-border)" }}
      >
        <div className="flex items-center justify-between px-5 pb-3 pt-6">
          <div className="flex items-center gap-1.5 text-xl font-bold">
            <span>{user.username}</span>
          </div>
          <button
            type="button"
            onClick={() => setNewChatOpen(true)}
            aria-label="New message"
            className="p-1.5 hover:opacity-70"
          >
            <Edit className="h-5 w-5" />
          </button>
        </div>

        {/* Primary / General / Requests Tabs */}
        <div
          className="flex border-b px-4 text-sm font-semibold"
          style={{ borderColor: "var(--ig-border)" }}
        >
          {(["primary", "general", "requests"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`flex-1 py-2.5 capitalize border-b-2 transition-colors ${
                tab === t
                  ? "border-[var(--ig-text-primary)] text-[var(--ig-text-primary)]"
                  : "border-transparent text-[var(--ig-text-secondary)]"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto py-2">
          {filteredConversations.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--ig-text-secondary)]">
              No messages in {tab}.
            </div>
          ) : (
            filteredConversations.map((c) => {
              const peer = c.participants[0];
              const isSelected = c.id === activeId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveId(c.id)}
                  className={`flex w-full items-center gap-3 px-5 py-2.5 text-left transition-colors ${
                    isSelected
                      ? "bg-[var(--ig-hover-surface)]"
                      : "hover:bg-[var(--ig-hover-surface)]"
                  }`}
                >
                  <StoryRingAvatar
                    src={peer?.avatarUrl ?? null}
                    username={peer?.username ?? "chat"}
                    size={56}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">
                      {c.title || peer?.displayName || peer?.username || "Direct Chat"}
                    </div>
                    <div className="flex items-center gap-1 truncate text-xs text-[var(--ig-text-secondary)]">
                      <span className="truncate">
                        {c.lastMessage?.text ||
                          (c.lastMessage?.sharedPostId ? "Shared a post" : "Active now")}
                      </span>
                      <span>· {formatRelativeTime(c.lastMessageAt)}</span>
                    </div>
                  </div>
                  {c.unreadCount > 0 && (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#0095F6]" />
                  )}
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Right Active Chat Pane */}
      <section className="flex flex-1 flex-col">
        {!activeConvo ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
            <div
              className="flex h-24 w-24 items-center justify-center rounded-full border-2"
              style={{ borderColor: "var(--ig-text-primary)" }}
            >
              <MessengerIcon className="h-12 w-12" />
            </div>
            <h2 className="text-xl font-normal">Your messages</h2>
            <p className="text-sm text-[var(--ig-text-secondary)]">
              Send private photos and messages to a friend or group.
            </p>
            <button
              type="button"
              onClick={() => setNewChatOpen(true)}
              className="rounded-lg bg-[#0095F6] px-4 py-2 text-sm font-semibold text-white"
            >
              Send message
            </button>
          </div>
        ) : (
          <>
            {/* Thread Header */}
            <div
              className="flex h-[75px] items-center justify-between border-b px-5"
              style={{ borderColor: "var(--ig-border)" }}
            >
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveId(null)}
                  className="md:hidden text-sm font-semibold text-[#0095F6]"
                >
                  Back
                </button>
                <StoryRingAvatar
                  src={activePeer?.avatarUrl ?? null}
                  username={activePeer?.username ?? "chat"}
                  size={44}
                />
                <Link href={activePeer ? `/${activePeer.username}` : "#"}>
                  <div className="flex items-center gap-1 text-base font-semibold">
                    {activePeer?.displayName || activePeer?.username}
                    {activePeer?.isVerified && <VerifiedBadge className="h-3.5 w-3.5" />}
                  </div>
                  <div className="text-xs text-[var(--ig-text-secondary)]">
                    @{activePeer?.username}
                  </div>
                </Link>
              </div>
              <Info className="h-6 w-6 text-[var(--ig-text-primary)]" />
            </div>

            {!activeConvo.isAccepted && (
              <div
                className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3 text-xs"
                style={{
                  backgroundColor: "var(--ig-bg-secondary)",
                  borderColor: "var(--ig-border)",
                }}
              >
                <span className="text-[var(--ig-text-secondary)]">
                  Accept message request from @{activePeer?.username || "user"}?
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch("/api/direct/conversations", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        conversationId: activeConvo.id,
                        isAccepted: true,
                      }),
                    });
                    setTab("primary");
                    void loadConversations();
                  }}
                  className="rounded-lg bg-[#0095F6] px-3.5 py-1.5 font-semibold text-white hover:bg-[#1877F2]"
                >
                  Accept
                </button>
              </div>
            )}

            {/* Message History */}
            <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
              {messages.map((m) => {
                const isSelf = m.senderId === user.id;
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isSelf ? "items-end" : "items-start"}`}
                  >
                    <button
                      type="button"
                      onDoubleClick={() => handleReact(m.id)}
                      title="Double-click to react"
                      className={`max-w-[70%] rounded-[22px] px-4 py-2.5 text-left text-sm ${
                        isSelf
                          ? "bg-[#3797F0] text-white"
                          : "bg-[var(--ig-bubble-other)] text-[var(--ig-text-primary)]"
                      }`}
                    >
                      {m.text}
                    </button>
                    {m.reaction && (
                      <span className="-mt-2 rounded-full border border-[var(--ig-border)] bg-[var(--ig-bg-elevated)] px-1.5 py-0.5 text-xs">
                        {m.reaction}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Composer */}
            <form onSubmit={(e) => handleSend(e)} className="p-4">
              <div
                className="flex items-center gap-3 rounded-full border px-4 py-2"
                style={{ borderColor: "var(--ig-border)" }}
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Message..."
                  className="flex-1 bg-transparent text-sm focus:outline-none"
                />
                {draft.trim().length > 0 ? (
                  <button
                    type="submit"
                    className="flex items-center gap-1 text-sm font-semibold text-[#0095F6]"
                  >
                    <Send className="h-4 w-4" /> Send
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleSend(undefined, "❤️")}
                    aria-label="Send heart"
                  >
                    <Heart className="h-5 w-5" />
                  </button>
                )}
              </div>
            </form>
          </>
        )}
      </section>

      {/* New Message Modal */}
      {newChatOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          onClick={() => setNewChatOpen(false)}
        >
          <form
            onSubmit={handleStartChat}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[400px] rounded-xl border p-5"
            style={{
              backgroundColor: "var(--ig-bg-elevated)",
              borderColor: "var(--ig-border)",
            }}
          >
            <h3 className="mb-3 text-center text-base font-semibold">New message</h3>
            <input
              type="text"
              value={recipientInput}
              onChange={(e) => setRecipientInput(e.target.value)}
              placeholder="Enter username (e.g. maya.lens)"
              className="mb-3 w-full rounded-lg border bg-transparent px-3 py-2 text-sm focus:outline-none"
              style={{ borderColor: "var(--ig-border)" }}
            />
            {error && <p className="mb-2 text-xs text-[#ED4956]">{error}</p>}
            <button
              type="submit"
              className="w-full rounded-lg bg-[#0095F6] py-2 text-sm font-semibold text-white"
            >
              Chat
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
