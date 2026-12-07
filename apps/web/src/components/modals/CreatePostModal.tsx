"use client";

import React, { useEffect, useState } from "react";
import { ArrowLeft, Film, ImagePlus, Sparkles, Trash2, X } from "lucide-react";
import { MEDIA_FILTERS, sanitizeMediaUrl } from "@gramoss/shared";
import { useApp, type PublishTarget } from "../providers/AppProvider";
import { StoryRingAvatar } from "../feed/StoryRingAvatar";

type Step = "SELECT" | "FILTER" | "DETAILS";

interface StagedMedia {
  url: string;
  mediaType: "IMAGE" | "VIDEO";
  filterName: string;
  altText: string;
}

function MediaPreview({
  item,
  alt,
  className,
  style,
  controls = false,
}: {
  item: StagedMedia;
  alt: string;
  className: string;
  style?: React.CSSProperties;
  controls?: boolean;
}) {
  const safeSrc = sanitizeMediaUrl(item.url);
  if (!safeSrc) return null;
  if (item.mediaType === "VIDEO") {
    return (
      <video
        src={safeSrc}
        controls={controls}
        playsInline
        className={className}
        style={style}
      />
    );
  }
  return <img src={safeSrc} alt={alt} className={className} style={style} />;
}

export function CreatePostModal() {
  const {
    createModalOpen,
    createTarget,
    setCreateModalOpen,
    user,
    bumpFeedVersion,
  } = useApp();
  const [step, setStep] = useState<Step>("SELECT");
  const [target, setTarget] = useState<PublishTarget>("POST");
  const [items, setItems] = useState<StagedMedia[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [urlInput, setUrlInput] = useState("");
  const [aspectRatio, setAspectRatio] = useState<"1:1" | "4:5" | "16:9" | "9:16">("1:1");
  const [caption, setCaption] = useState("");
  const [location, setLocation] = useState("");
  const [taggedPeople, setTaggedPeople] = useState("");
  const [audioName, setAudioName] = useState("");
  const [closeFriends, setCloseFriends] = useState(false);
  const [hideLikes, setHideLikes] = useState(false);
  const [disableComments, setDisableComments] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (createModalOpen) {
      setTarget(createTarget);
      if (createTarget === "REEL" || createTarget === "STORY") {
        setAspectRatio("9:16");
      } else {
        setAspectRatio("1:1");
      }
    }
  }, [createModalOpen, createTarget]);

  if (!createModalOpen) return null;

  const currentItem = items[activeIdx] ?? items[0];

  const resetAndClose = () => {
    setStep("SELECT");
    setItems([]);
    setActiveIdx(0);
    setUrlInput("");
    setCaption("");
    setLocation("");
    setTaggedPeople("");
    setAudioName("");
    setCloseFriends(false);
    setHideLikes(false);
    setDisableComments(false);
    setError(null);
    setCreateModalOpen(false);
  };

  const uploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).slice(0, 10 - items.length);
    if (files.length === 0) return;

    setUploading(true);
    setError(null);
    try {
      const uploaded: StagedMedia[] = [];
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/upload", { method: "POST", body: formData });
        const data = (await res.json()) as {
          url?: string;
          mediaType?: "IMAGE" | "VIDEO";
          error?: string;
        };
        if (!res.ok || !data.url) {
          setError(data.error || "Upload failed");
          return;
        }
        uploaded.push({
          url: data.url,
          mediaType: data.mediaType === "VIDEO" ? "VIDEO" : "IMAGE",
          filterName: "normal",
          altText: "",
        });
      }
      if (uploaded.length > 0) {
        setItems((prev) => [...prev, ...uploaded].slice(0, 10));
        if (uploaded[0]?.mediaType === "VIDEO" && target === "POST") {
          setTarget("REEL");
          setAspectRatio("9:16");
        }
        setStep("FILTER");
      }
    } catch {
      setError("Failed to upload file");
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) void uploadFiles(e.target.files);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files?.length) {
      void uploadFiles(e.dataTransfer.files);
    }
  };

  const addUrlItem = () => {
    const safeUrl = sanitizeMediaUrl(urlInput);
    if (!safeUrl) {
      setError("Enter a valid http:// or https:// media URL");
      return;
    }
    setError(null);
    const isVideo = /\.(mp4|mov|webm)(\?|$)/i.test(safeUrl);
    setItems((prev) => [
      ...prev,
      {
        url: safeUrl,
        mediaType: isVideo ? "VIDEO" : "IMAGE",
        filterName: "normal",
        altText: "",
      },
    ]);
    setUrlInput("");
    setStep("FILTER");
  };

  const updateCurrentItem = (patch: Partial<StagedMedia>) => {
    setItems((prev) =>
      prev.map((item, idx) => (idx === activeIdx ? { ...item, ...patch } : item))
    );
  };

  const removeItem = (idx: number) => {
    const next = items.filter((_, i) => i !== idx);
    setItems(next);
    if (next.length === 0) {
      setStep("SELECT");
      setActiveIdx(0);
    } else if (activeIdx >= next.length) {
      setActiveIdx(next.length - 1);
    }
  };

  const handleShare = async () => {
    if (!user) {
      window.location.href = "/accounts/login";
      return;
    }
    if (items.length === 0) return;
    setSharing(true);
    setError(null);
    try {
      if (target === "STORY") {
        const first = items[0]!;
        const res = await fetch("/api/stories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mediaUrl: first.url,
            mediaType: first.mediaType,
            caption: caption || undefined,
            closeFriends,
          }),
        });
        if (!res.ok) {
          const data = (await res.json()) as { error?: string };
          setError(data.error || "Failed to share story");
          return;
        }
      } else {
        const res = await fetch("/api/posts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            caption,
            location: location || undefined,
            aspectRatio: target === "REEL" ? "9:16" : aspectRatio,
            isReel: target === "REEL",
            audioName: target === "REEL" && audioName.trim() ? audioName.trim() : undefined,
            hideLikeAndViewCounts: hideLikes,
            commentsDisabled: disableComments,
            taggedUsernames: taggedPeople
              .split(",")
              .map((u) => u.trim().replace(/^@/, ""))
              .filter(Boolean),
            media: items.map((m) => ({
              url: m.url,
              type: m.mediaType,
              filterName: m.filterName,
              altText: m.altText || undefined,
            })),
          }),
        });
        if (!res.ok) {
          const data = (await res.json()) as { error?: string };
          setError(data.error || "Failed to share post");
          return;
        }
      }

      bumpFeedVersion();
      resetAndClose();
    } finally {
      setSharing(false);
    }
  };

  const activeFilterCss =
    MEDIA_FILTERS.find((f) => f.id === (currentItem?.filterName ?? "normal"))?.cssFilter ??
    "none";

  const targetTitle =
    target === "STORY"
      ? "Create new story"
      : target === "REEL"
        ? "Create new reel"
        : "Create new post";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={resetAndClose}
    >
      <button
        type="button"
        onClick={resetAndClose}
        aria-label="Close"
        className="absolute right-4 top-4 rounded-full p-2 text-white hover:bg-white/10"
      >
        <X className="h-7 w-7" />
      </button>

      <div
        className={`flex w-full flex-col overflow-hidden rounded-[24px] shadow-2xl ${
          step === "SELECT" ? "max-w-[616px]" : "max-w-[860px]"
        }`}
        style={{
          backgroundColor: "var(--ig-bg-elevated)",
          maxHeight: "calc(100vh - 40px)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header (43px tall, 16px/20px/600 title) */}
        <div
          className="flex h-[43px] shrink-0 items-center justify-between border-b px-4"
          style={{ borderColor: "var(--ig-border-light)" }}
        >
          {step === "SELECT" ? (
            <div className="w-12" />
          ) : (
            <button
              type="button"
              onClick={() => setStep(step === "DETAILS" ? "FILTER" : "SELECT")}
              aria-label="Back"
              className="p-1"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <h2 className="text-[16px] font-semibold leading-[20px]">
            {step === "FILTER" ? "Edit & Filters" : targetTitle}
          </h2>
          {step === "FILTER" ? (
            <button
              type="button"
              onClick={() => setStep("DETAILS")}
              className="text-[14px] font-semibold leading-[18px] hover:opacity-75"
              style={{ color: "var(--ig-accent-blue)" }}
            >
              Next
            </button>
          ) : step === "DETAILS" ? (
            <button
              type="button"
              disabled={sharing}
              onClick={handleShare}
              className="text-[14px] font-semibold leading-[18px] hover:opacity-75 disabled:opacity-50"
              style={{ color: "var(--ig-accent-blue)" }}
            >
              {sharing ? "Sharing..." : "Share"}
            </button>
          ) : (
            <div className="w-12" />
          )}
        </div>

        {/* Step 1: Select Media (616x659px target proportions) */}
        {step === "SELECT" && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            className={`flex min-h-[616px] flex-col items-center justify-center p-8 text-center transition-colors ${
              dragActive ? "bg-[#4a5df9]/10" : ""
            }`}
          >
            {/* Publish Target Selector */}
            <div
              className="mb-8 inline-flex rounded-full p-1 text-xs font-semibold"
              style={{ backgroundColor: "var(--ig-bg-surface)" }}
            >
              {(["POST", "REEL", "STORY"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTarget(t);
                    setAspectRatio(t === "POST" ? "1:1" : "9:16");
                  }}
                  className={`rounded-full px-4 py-1.5 transition-colors ${
                    target === t
                      ? "ig-btn-primary"
                      : "text-[var(--ig-text-secondary)] hover:text-[var(--ig-text-primary)]"
                  }`}
                >
                  {t === "POST" ? "Post" : t === "REEL" ? "Reel" : "Story"}
                </button>
              ))}
            </div>

            <div className="mb-4 flex items-center gap-3 text-[var(--ig-text-primary)]">
              <ImagePlus className="h-[72px] w-[72px] stroke-[1.2]" />
              <Film className="h-[60px] w-[60px] stroke-[1.2]" />
            </div>
            <h3 className="mb-5 text-[20px] font-bold leading-[25px]">
              Drag photos and videos here
            </h3>

            <label className="ig-btn-primary inline-flex h-[32px] cursor-pointer items-center rounded-[8px] px-4 text-[14px] font-semibold leading-[18px]">
              {uploading ? "Uploading..." : "Select from computer"}
              <input
                type="file"
                multiple={target === "POST"}
                accept="image/jpeg,image/png,image/webp,video/mp4"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            <div className="mt-7 w-full max-w-sm">
              <p className="mb-2 text-xs" style={{ color: "var(--ig-text-secondary)" }}>
                Or paste a verified image or video URL
              </p>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="flex-1 rounded-[8px] border bg-transparent px-3 py-1.5 text-sm focus:outline-none"
                  style={{ borderColor: "var(--ig-border-light)" }}
                />
                <button
                  type="button"
                  disabled={!urlInput.trim()}
                  onClick={addUrlItem}
                  className="ig-btn-primary h-[32px] rounded-[8px] px-3.5 text-[14px] font-semibold leading-[18px] disabled:opacity-40"
                >
                  Continue
                </button>
              </div>
            </div>

            {error && <p className="mt-4 text-sm text-[#ED4956]">{error}</p>}
          </div>
        )}

        {/* Step 2: Filter & Aspect */}
        {step === "FILTER" && currentItem && (
          <div className="flex flex-col md:flex-row">
            <div className="relative flex h-[440px] flex-1 flex-col items-center justify-center bg-black p-2">
              <MediaPreview
                item={currentItem}
                alt="Preview"
                controls
                className="max-h-full max-w-full object-contain"
                style={{ filter: activeFilterCss }}
              />

              {/* Carousel Slide Strip */}
              {target === "POST" && items.length > 0 && (
                <div className="absolute bottom-3 left-3 right-3 flex items-center gap-2 overflow-x-auto rounded-lg bg-black/70 p-2">
                  {items.map((item, idx) => (
                    <div key={`${item.url}-${idx}`} className="relative shrink-0">
                      <button
                        type="button"
                        onClick={() => setActiveIdx(idx)}
                        className={`h-11 w-11 overflow-hidden rounded border-2 ${
                          idx === activeIdx ? "border-[#4a5df9]" : "border-transparent"
                        }`}
                      >
                        <MediaPreview
                          item={item}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        aria-label="Remove slide"
                        className="absolute -right-1 -top-1 rounded-full bg-black/90 p-0.5 text-white hover:text-[#ED4956]"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                  {items.length < 10 && (
                    <label className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded border border-dashed border-white/40 text-white hover:border-white">
                      <ImagePlus className="h-4 w-4" />
                      <input
                        type="file"
                        multiple
                        accept="image/jpeg,image/png,image/webp,video/mp4"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              )}
            </div>

            <div
              className="w-full border-t p-4 md:w-[320px] md:border-l md:border-t-0"
              style={{ borderColor: "var(--ig-border-light)" }}
            >
              <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--ig-text-secondary)]">
                <Sparkles className="h-3.5 w-3.5" /> Filters
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {MEDIA_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => updateCurrentItem({ filterName: f.id })}
                    className={`flex flex-col items-center gap-1 rounded-md border p-1 ${
                      currentItem.filterName === f.id
                        ? "border-[#4a5df9]"
                        : "border-transparent"
                    }`}
                  >
                    <MediaPreview
                      item={currentItem}
                      alt={f.label}
                      className="h-16 w-full rounded object-cover"
                      style={{ filter: f.cssFilter }}
                    />
                    <span className="text-[11px]">{f.label}</span>
                  </button>
                ))}
              </div>

              <div className="mt-5">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--ig-text-secondary)]">
                  Publish As
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-xs font-medium">
                  {(["POST", "REEL", "STORY"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTarget(t)}
                      className={`rounded-md border py-1.5 ${
                        target === t ? "bg-[#4a5df9]/15" : ""
                      }`}
                      style={{
                        borderColor:
                          target === t ? "var(--ig-accent-blue)" : "var(--ig-border-light)",
                        color: target === t ? "var(--ig-accent-blue)" : undefined,
                      }}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {target === "POST" && (
                <div className="mt-4">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--ig-text-secondary)]">
                    Aspect Ratio
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-xs">
                    {(["1:1", "4:5", "16:9"] as const).map((ratio) => (
                      <button
                        key={ratio}
                        type="button"
                        onClick={() => setAspectRatio(ratio)}
                        className="rounded-md border py-1.5"
                        style={{
                          borderColor:
                            aspectRatio === ratio
                              ? "var(--ig-accent-blue)"
                              : "var(--ig-border-light)",
                          color: aspectRatio === ratio ? "var(--ig-accent-blue)" : undefined,
                        }}
                      >
                        {ratio}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 3: Details & Accessibility */}
        {step === "DETAILS" && currentItem && (
          <div className="flex flex-col md:flex-row">
            <div className="flex h-[440px] flex-1 items-center justify-center bg-black p-2">
              <MediaPreview
                item={currentItem}
                alt="Preview"
                controls
                className="max-h-full max-w-full object-contain"
                style={{ filter: activeFilterCss }}
              />
            </div>
            <div
              className="w-full space-y-3 border-t p-4 md:w-[340px] md:border-l md:border-t-0"
              style={{ borderColor: "var(--ig-border-light)" }}
            >
              {user && (
                <div className="flex items-center gap-2.5 pb-1">
                  <StoryRingAvatar
                    src={user.avatarUrl}
                    username={user.username}
                    size={28}
                  />
                  <span className="text-[14px] font-semibold leading-[18px]">
                    {user.username}
                  </span>
                </div>
              )}

              <div>
                <textarea
                  rows={4}
                  maxLength={2200}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Write a caption... (#hashtags, @mentions)"
                  className="w-full resize-none bg-transparent text-[14px] leading-[18px] focus:outline-none"
                />
                <div className="text-right text-[12px] leading-[16px] text-[var(--ig-text-secondary)]">
                  {caption.length}/2,200
                </div>
              </div>

              {target !== "STORY" && (
                <>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Add location"
                    className="w-full border-t bg-transparent pt-2.5 text-[14px] leading-[18px] focus:outline-none"
                    style={{ borderColor: "var(--ig-border-light)" }}
                  />
                  <input
                    type="text"
                    value={taggedPeople}
                    onChange={(e) => setTaggedPeople(e.target.value)}
                    placeholder="Tag people (comma-separated usernames)"
                    className="w-full border-t bg-transparent pt-2.5 text-[14px] leading-[18px] focus:outline-none"
                    style={{ borderColor: "var(--ig-border-light)" }}
                  />
                  {target === "REEL" && (
                    <input
                      type="text"
                      value={audioName}
                      onChange={(e) => setAudioName(e.target.value)}
                      placeholder="Audio name (optional)"
                      className="w-full border-t bg-transparent pt-2.5 text-[14px] leading-[18px] focus:outline-none"
                      style={{ borderColor: "var(--ig-border-light)" }}
                    />
                  )}
                  <input
                    type="text"
                    value={currentItem.altText}
                    onChange={(e) => updateCurrentItem({ altText: e.target.value })}
                    placeholder="Accessibility alt text"
                    className="w-full border-t bg-transparent pt-2.5 text-[14px] leading-[18px] focus:outline-none"
                    style={{ borderColor: "var(--ig-border-light)" }}
                  />

                  <div
                    className="space-y-2.5 border-t pt-3 text-[12px] leading-[16px]"
                    style={{ borderColor: "var(--ig-border-light)" }}
                  >
                    <label className="flex cursor-pointer items-center justify-between">
                      <span>Hide like and view counts</span>
                      <input
                        type="checkbox"
                        checked={hideLikes}
                        onChange={(e) => setHideLikes(e.target.checked)}
                        className="h-4 w-4 accent-[#4a5df9]"
                      />
                    </label>
                    <label className="flex cursor-pointer items-center justify-between">
                      <span>Turn off commenting</span>
                      <input
                        type="checkbox"
                        checked={disableComments}
                        onChange={(e) => setDisableComments(e.target.checked)}
                        className="h-4 w-4 accent-[#4a5df9]"
                      />
                    </label>
                  </div>
                </>
              )}

              {target === "STORY" && (
                <div
                  className="border-t pt-3 text-[12px] leading-[16px]"
                  style={{ borderColor: "var(--ig-border-light)" }}
                >
                  <label className="flex cursor-pointer items-center justify-between">
                    <span>Close Friends only</span>
                    <input
                      type="checkbox"
                      checked={closeFriends}
                      onChange={(e) => setCloseFriends(e.target.checked)}
                      className="h-4 w-4 accent-[#2cd447]"
                    />
                  </label>
                </div>
              )}

              {error && <p className="text-xs text-[#ED4956]">{error}</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
