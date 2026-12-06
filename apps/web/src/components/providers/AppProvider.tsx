"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { PostDTO, StoryGroupDTO } from "@gramoss/shared";

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  displayName: string;
  bio: string;
  website: string;
  avatarUrl: string | null;
  isVerified: boolean;
  isPrivate: boolean;
  twoFactorEnabled: boolean;
  hiddenWords: string[];
}

export type ActiveDrawer = "none" | "search" | "notifications";

interface AppContextValue {
  user: AuthUser | null;
  loadingUser: boolean;
  theme: "light" | "dark";
  toggleTheme: () => void;
  activeDrawer: ActiveDrawer;
  setActiveDrawer: (d: ActiveDrawer) => void;
  createModalOpen: boolean;
  setCreateModalOpen: (open: boolean) => void;
  activePostModal: PostDTO | null;
  setActivePostModal: (post: PostDTO | null) => void;
  activeStoryModal: { groups: StoryGroupDTO[]; startIndex: number } | null;
  setActiveStoryModal: (
    val: { groups: StoryGroupDTO[]; startIndex: number } | null
  ) => void;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  feedVersion: number;
  bumpFeedVersion: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [activeDrawer, setActiveDrawer] = useState<ActiveDrawer>("none");
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [activePostModal, setActivePostModal] = useState<PostDTO | null>(null);
  const [activeStoryModal, setActiveStoryModal] = useState<{
    groups: StoryGroupDTO[];
    startIndex: number;
  } | null>(null);
  const [feedVersion, setFeedVersion] = useState(0);

  useEffect(() => {
    const stored = window.localStorage.getItem("gramoss-theme");
    const nextTheme = stored === "light" ? "light" : "dark";
    setTheme(nextTheme);
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      window.localStorage.setItem("gramoss-theme", next);
      document.documentElement.classList.toggle("dark", next === "dark");
      return next;
    });
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { user: AuthUser | null };
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoadingUser(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    window.location.href = "/accounts/login";
  }, []);

  const bumpFeedVersion = useCallback(() => {
    setFeedVersion((v) => v + 1);
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        loadingUser,
        theme,
        toggleTheme,
        activeDrawer,
        setActiveDrawer,
        createModalOpen,
        setCreateModalOpen,
        activePostModal,
        setActivePostModal,
        activeStoryModal,
        setActiveStoryModal,
        refreshUser,
        logout,
        feedVersion,
        bumpFeedVersion,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
