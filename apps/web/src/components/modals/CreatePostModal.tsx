"use client";

import React, { useState } from "react";
import { ArrowLeft, Film, ImagePlus, Sparkles, X } from "lucide-react";
import { MEDIA_FILTERS } from "@gramoss/shared";
import { useApp } from "../providers/AppProvider";

type Step = "SELECT" | "FILTER" | "DETAILS";
type PublishTarget = "POST" | "REEL" | "STORY";

export function CreatePostModal() {
  const { createModalOpen, setCreateModalOpen, user, bumpFeedVersion } = useApp();
  const [step, setStep] = useState<Step>("SELECT");
  const [target, setTarget] = useState<PublishTarget>("POST");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaType, setMediaType] = useState<"IMAGE" | "VIDEO">("IMAGE");
  const [aspectRatio, setAspectRatio] = useState<"1:1" | "4:5" | "16:9" | "9:16">("1:1");
  const [filterName, setFilterName] = useState<string>("normal");
  const [caption, setCaption] = useState("");
  const [location, setLocation] = useState("");
  const [altText, setAltText] = useState("");
  const [hideLikes, setHideLikes] = useState(false);
  const [disableComments, setDisableComments] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!createModalOpen) return null;

  const resetAndClose = () => {
    setStep("SELECT");
    setMediaUrl("");
    setCaption("");
    setLocation("");
    setAltText("");
    setFilterName("normal");
    setError(null);
    setCreateModalOpen(false);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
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
      setMediaUrl(data.url);
      setMediaType(data.mediaType ?? "IMAGE");
      setStep("FILTER");
    } catch {
      setError("Failed to upload file");
    } finally {
      setUploading(false);
    }
  };

  const handleShare = async () => {
    if (!user) {
      window.location.href = "/accounts/login";
      return;
    }
    setSharing(true);
    setError(null);
    try {
      if (target === "STORY") {
        const res = await fetch("/api/stories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mediaUrl,
            mediaType,
            caption: caption || undefined,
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
            hideLikeAndViewCounts: hideLikes,
            commentsDisabled: disableComments,
            media: [
              {
                url: mediaUrl,
                type: mediaType,
                filterName,
                altText: altText || undefined,
              },
            ],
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
    MEDIA_FILTERS.find((f) => f.id === filterName)?.cssFilter ?? "none";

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
        className="flex w-full max-w-[780px] flex-col overflow-hidden rounded-xl border"
        style={{
          backgroundColor: "var(--ig-bg-elevated)",
          borderColor: "var(--ig-border)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div
          className="flex h-11 items-center justify-between border-b px-4"
          style={{ borderColor: "var(--ig-border)" }}
        >
          {step === "SELECT" ? (
            <div className="w-12" />
          ) : (
            <button
              type="button"
              onClick={() => setStep(step === "DETAILS" ? "FILTER" : "SELECT")}
              className="p-1"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <h2 className="text-base font-semibold">
            {step === "SELECT"
              ? "Create new post"
              : step === "FILTER"
                ? "Edit & Filters"
                : "Create new post"}
          </h2>
          {step === "FILTER" ? (
            <button
              type="button"
              onClick={() => setStep("DETAILS")}
              className="text-sm font-semibold text-[#0095F6]"
            >
              Next
            </button>
          ) : step === "DETAILS" ? (
            <button
              type="button"
              disabled={sharing}
              onClick={handleShare}
              className="text-sm font-semibold text-[#0095F6] disabled:opacity-50"
            >
              {sharing ? "Sharing..." : "Share"}
            </button>
          ) : (
            <div className="w-12" />
          )}
        </div>

        {/* Body */}
        {step === "SELECT" && (
          <div className="flex min-h-[420px] flex-col items-center justify-center p-8 text-center">
            <div className="mb-4 flex items-center gap-3 text-[var(--ig-text-primary)]">
              <ImagePlus className="h-14 w-14 stroke-[1.3]" />
              <Film className="h-12 w-12 stroke-[1.3]" />
            </div>
            <p className="mb-5 text-xl font-normal">Drag photos and videos here</p>

            <label className="cursor-pointer rounded-lg bg-[#0095F6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1877F2]">
              {uploading ? "Uploading..." : "Select from computer"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,video/mp4"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            <div className="mt-6 w-full max-w-sm">
              <p className="mb-2 text-xs" style={{ color: "var(--ig-text-secondary)" }}>
                Or paste a verified image URL
              </p>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={mediaUrl}
                  onChange={(e) => setMediaUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="flex-1 rounded-md border bg-transparent px-3 py-1.5 text-sm focus:outline-none"
                  style={{ borderColor: "var(--ig-border)" }}
                />
                <button
                  type="button"
                  disabled={!mediaUrl.trim()}
                  onClick={() => setStep("FILTER")}
                  className="rounded-md bg-[#0095F6] px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-40"
                >
                  Continue
                </button>
              </div>
            </div>

            {error && <p className="mt-4 text-sm text-[#ED4956]">{error}</p>}
          </div>
        )}

        {step === "FILTER" && (
          <div className="flex flex-col md:flex-row">
            <div className="flex h-[380px] flex-1 items-center justify-center bg-black p-2">
              <img
                src={mediaUrl}
                alt="Preview"
                className="max-h-full max-w-full object-contain"
                style={{ filter: activeFilterCss }}
              />
            </div>
            <div
              className="w-full border-t p-4 md:w-[300px] md:border-l md:border-t-0"
              style={{ borderColor: "var(--ig-border)" }}
            >
              <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--ig-text-secondary)]">
                <Sparkles className="h-3.5 w-3.5" /> Filters
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {MEDIA_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilterName(f.id)}
                    className={`flex flex-col items-center gap-1 rounded-md border p-1 ${
                      filterName === f.id
                        ? "border-[#0095F6]"
                        : "border-transparent"
                    }`}
                  >
                    <img
                      src={mediaUrl}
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
                        target === t
                          ? "border-[#0095F6] bg-[#0095F6]/15 text-[#0095F6]"
                          : ""
                      }`}
                      style={{
                        borderColor:
                          target === t ? "#0095F6" : "var(--ig-border)",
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
                        className={`rounded-md border py-1.5 ${
                          aspectRatio === ratio
                            ? "border-[#0095F6] text-[#0095F6]"
                            : ""
                        }`}
                        style={{
                          borderColor:
                            aspectRatio === ratio ? "#0095F6" : "var(--ig-border)",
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

        {step === "DETAILS" && (
          <div className="flex flex-col md:flex-row">
            <div className="flex h-[360px] flex-1 items-center justify-center bg-black p-2">
              <img
                src={mediaUrl}
                alt="Preview"
                className="max-h-full max-w-full object-contain"
                style={{ filter: activeFilterCss }}
              />
            </div>
            <div
              className="w-full space-y-3 border-t p-4 md:w-[320px] md:border-l md:border-t-0"
              style={{ borderColor: "var(--ig-border)" }}
            >
              <textarea
                rows={4}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Write a caption... (#hashtags, @mentions)"
                className="w-full resize-none bg-transparent text-sm focus:outline-none"
              />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Add location"
                className="w-full border-t bg-transparent pt-2.5 text-sm focus:outline-none"
                style={{ borderColor: "var(--ig-border)" }}
              />
              <input
                type="text"
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
                placeholder="Accessibility alt text"
                className="w-full border-t bg-transparent pt-2.5 text-sm focus:outline-none"
                style={{ borderColor: "var(--ig-border)" }}
              />

              {target !== "STORY" && (
                <div
                  className="space-y-2 border-t pt-3 text-xs"
                  style={{ borderColor: "var(--ig-border)" }}
                >
                  <label className="flex items-center justify-between">
                    <span>Hide like and view counts</span>
                    <input
                      type="checkbox"
                      checked={hideLikes}
                      onChange={(e) => setHideLikes(e.target.checked)}
                    />
                  </label>
                  <label className="flex items-center justify-between">
                    <span>Turn off commenting</span>
                    <input
                      type="checkbox"
                      checked={disableComments}
                      onChange={(e) => setDisableComments(e.target.checked)}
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
