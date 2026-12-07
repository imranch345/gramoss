"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bookmark,
  LogOut,
  Menu,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
} from "lucide-react";
import {
  BrandGlyph,
  BrandWordmark,
  CreateIcon,
  ExploreIcon,
  HeartIcon,
  HomeIcon,
  MessengerIcon,
  ReelsIcon,
  SearchIcon,
} from "../icons/InstagramIcons";
import { useApp } from "../providers/AppProvider";
import { StoryRingAvatar } from "../feed/StoryRingAvatar";
import { SearchDrawer } from "./SearchDrawer";
import { NotificationsDrawer } from "./NotificationsDrawer";
import { CreatePostModal } from "../modals/CreatePostModal";
import { PostDetailModal } from "../modals/PostDetailModal";
import { StoryViewerModal } from "../feed/StoryViewerModal";

function NavTooltip({ label, show }: { label: string; show: boolean }) {
  if (!show) return null;
  return (
    <span
      className="pointer-events-none absolute left-[62px] z-50 hidden whitespace-nowrap rounded-lg border px-3 py-1.5 text-sm font-medium opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100 md:inline-block 2xl:hidden"
      style={{
        backgroundColor: "var(--ig-bg-elevated)",
        borderColor: "var(--ig-border-light)",
        color: "var(--ig-text-primary)",
        boxShadow: "var(--ig-shadow)",
      }}
    >
      {label}
    </span>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    user,
    theme,
    toggleTheme,
    activeDrawer,
    setActiveDrawer,
    openCreateModal,
    logout,
    unreadNotifications,
    refreshUnreadNotifications,
  } = useApp();
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    if (activeDrawer === "notifications" && user) {
      void refreshUnreadNotifications();
    }
  }, [activeDrawer, user, refreshUnreadNotifications]);

  const isAuthRoute =
    pathname.startsWith("/accounts/login") ||
    pathname.startsWith("/accounts/emailsignup");

  if (isAuthRoute) {
    return <main className="min-h-screen">{children}</main>;
  }

  const collapsed = activeDrawer !== "none" || pathname.startsWith("/direct");
  const showFloatingMessages =
    Boolean(user) && !pathname.startsWith("/direct") && !pathname.startsWith("/reels");

  const toggleDrawer = (drawer: "search" | "notifications") => {
    setMoreOpen(false);
    setActiveDrawer(activeDrawer === drawer ? "none" : drawer);
  };

  return (
    <div className="min-h-screen">
      {/* Desktop / Tablet Left Navigation Rail (72px narrow rail matching live IG 1470px viewport, 244px on 2xl) */}
      <aside
        className={`hidden md:flex fixed inset-y-0 left-0 z-30 flex-col justify-between border-r px-3 pb-5 pt-7 transition-all duration-200 ${
          collapsed ? "w-[72px]" : "w-[72px] 2xl:w-[244px]"
        }`}
        style={{
          backgroundColor: "var(--ig-bg-primary)",
          borderColor: "var(--ig-border)",
        }}
      >
        <div>
          <Link
            href="/"
            onClick={() => setActiveDrawer("none")}
            className="mb-5 flex h-12 items-center justify-center 2xl:justify-start px-3"
          >
            {collapsed ? (
              <BrandGlyph className="h-6 w-6" />
            ) : (
              <>
                <span className="hidden 2xl:inline-flex">
                  <BrandWordmark />
                </span>
                <span className="inline-flex 2xl:hidden">
                  <BrandGlyph className="h-6 w-6" />
                </span>
              </>
            )}
          </Link>

          <nav className="space-y-1">
            <Link
              href="/"
              onClick={() => setActiveDrawer("none")}
              className="group relative flex h-12 items-center justify-center 2xl:justify-start gap-4 rounded-[8px] px-3 text-[16px] leading-5 transition-colors hover:bg-[var(--ig-hover-surface)]"
            >
              <HomeIcon filled={pathname === "/" && activeDrawer === "none"} className="h-6 w-6 shrink-0" />
              <NavTooltip label="Home" show />
              {!collapsed && (
                <span
                  className={`hidden 2xl:inline ${
                    pathname === "/" && activeDrawer === "none" ? "font-bold" : "font-normal"
                  }`}
                >
                  Home
                </span>
              )}
            </Link>

            <Link
              href="/reels"
              onClick={() => setActiveDrawer("none")}
              className="group relative flex h-12 items-center justify-center 2xl:justify-start gap-4 rounded-[8px] px-3 text-[16px] leading-5 transition-colors hover:bg-[var(--ig-hover-surface)]"
            >
              <ReelsIcon filled={pathname === "/reels"} className="h-6 w-6 shrink-0" />
              <NavTooltip label="Reels" show />
              {!collapsed && (
                <span
                  className={`hidden 2xl:inline ${
                    pathname === "/reels" ? "font-bold" : "font-normal"
                  }`}
                >
                  Reels
                </span>
              )}
            </Link>

            <Link
              href="/direct/inbox"
              onClick={() => setActiveDrawer("none")}
              className="group relative flex h-12 items-center justify-center 2xl:justify-start gap-4 rounded-[8px] px-3 text-[16px] leading-5 transition-colors hover:bg-[var(--ig-hover-surface)]"
            >
              <MessengerIcon filled={pathname.startsWith("/direct")} className="h-6 w-6 shrink-0" />
              <NavTooltip label="Messages" show />
              {!collapsed && (
                <span
                  className={`hidden 2xl:inline ${
                    pathname.startsWith("/direct") ? "font-bold" : "font-normal"
                  }`}
                >
                  Messages
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => toggleDrawer("search")}
              className="group relative flex h-12 w-full items-center justify-center 2xl:justify-start gap-4 rounded-[8px] px-3 text-[16px] leading-5 transition-colors hover:bg-[var(--ig-hover-surface)]"
            >
              <SearchIcon filled={activeDrawer === "search"} className="h-6 w-6 shrink-0" />
              <NavTooltip label="Search" show />
              {!collapsed && <span className="hidden 2xl:inline font-normal">Search</span>}
            </button>

            <Link
              href="/explore"
              onClick={() => setActiveDrawer("none")}
              className="group relative flex h-12 items-center justify-center 2xl:justify-start gap-4 rounded-[8px] px-3 text-[16px] leading-5 transition-colors hover:bg-[var(--ig-hover-surface)]"
            >
              <ExploreIcon filled={pathname === "/explore"} className="h-6 w-6 shrink-0" />
              <NavTooltip label="Explore" show />
              {!collapsed && (
                <span
                  className={`hidden 2xl:inline ${
                    pathname === "/explore" ? "font-bold" : "font-normal"
                  }`}
                >
                  Explore
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => toggleDrawer("notifications")}
              className="group relative flex h-12 w-full items-center justify-center 2xl:justify-start gap-4 rounded-[8px] px-3 text-[16px] leading-5 transition-colors hover:bg-[var(--ig-hover-surface)]"
            >
              <span className="relative inline-flex shrink-0">
                <HeartIcon filled={activeDrawer === "notifications"} className="h-6 w-6" />
                {unreadNotifications > 0 && activeDrawer !== "notifications" && (
                  <span
                    className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 bg-[#FF3040]"
                    style={{ borderColor: "var(--ig-bg-primary)" }}
                  />
                )}
              </span>
              <NavTooltip label="Notifications" show />
              {!collapsed && (
                <span className="hidden 2xl:inline font-normal">Notifications</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => openCreateModal("POST")}
              className="group relative flex h-12 w-full items-center justify-center 2xl:justify-start gap-4 rounded-[8px] px-3 text-[16px] leading-5 transition-colors hover:bg-[var(--ig-hover-surface)]"
            >
              <CreateIcon className="h-6 w-6 shrink-0" />
              <NavTooltip label="Create" show />
              {!collapsed && <span className="hidden 2xl:inline">Create</span>}
            </button>

            <Link
              href={user ? `/${user.username}` : "/accounts/login"}
              onClick={() => setActiveDrawer("none")}
              className="group relative flex h-12 items-center justify-center 2xl:justify-start gap-4 rounded-[8px] px-3 text-[16px] leading-5 transition-colors hover:bg-[var(--ig-hover-surface)]"
            >
              <span
                className={`inline-flex shrink-0 rounded-full ${
                  user && pathname === `/${user.username}`
                    ? "ring-2 ring-[var(--ig-text-primary)]"
                    : ""
                }`}
              >
                <StoryRingAvatar
                  src={user?.avatarUrl ?? null}
                  username={user?.username ?? "guest"}
                  size={24}
                />
              </span>
              <NavTooltip label="Profile" show />
              {!collapsed && (
                <span
                  className={`hidden 2xl:inline ${
                    user && pathname === `/${user.username}` ? "font-bold" : "font-normal"
                  }`}
                >
                  Profile
                </span>
              )}
            </Link>
          </nav>
        </div>

        {/* Bottom More Menu */}
        <div className="relative">
          {moreOpen && (
            <div
              className="absolute bottom-14 left-0 w-[266px] overflow-hidden rounded-2xl border p-2"
              style={{
                backgroundColor: "var(--ig-bg-elevated)",
                borderColor: "var(--ig-border)",
                boxShadow: "var(--ig-shadow)",
              }}
            >
              <Link
                href="/accounts/edit"
                onClick={() => setMoreOpen(false)}
                className="flex items-center gap-3 rounded-lg px-3.5 py-3 text-sm hover:bg-[var(--ig-hover-surface)]"
              >
                <Settings className="h-4 w-4" /> Settings
              </Link>
              <Link
                href="/accounts/edit?tab=security"
                onClick={() => setMoreOpen(false)}
                className="flex items-center gap-3 rounded-lg px-3.5 py-3 text-sm hover:bg-[var(--ig-hover-surface)]"
              >
                <ShieldCheck className="h-4 w-4" /> Security &amp; 2FA
              </Link>
              {user && (
                <Link
                  href={`/${user.username}?tab=saved`}
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3.5 py-3 text-sm hover:bg-[var(--ig-hover-surface)]"
                >
                  <Bookmark className="h-4 w-4" /> Saved
                </Link>
              )}
              <button
                type="button"
                onClick={toggleTheme}
                className="flex w-full items-center gap-3 rounded-lg px-3.5 py-3 text-left text-sm hover:bg-[var(--ig-hover-surface)]"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
                Switch appearance ({theme === "dark" ? "Light" : "Dark"})
              </button>
              <div
                className="my-1.5 border-t"
                style={{ borderColor: "var(--ig-border)" }}
              />
              {user ? (
                <button
                  type="button"
                  onClick={logout}
                  className="flex w-full items-center gap-3 rounded-lg px-3.5 py-3 text-left text-sm text-[#ED4956] hover:bg-[var(--ig-hover-surface)]"
                >
                  <LogOut className="h-4 w-4" /> Log out
                </button>
              ) : (
                <Link
                  href="/accounts/login"
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3.5 py-3 text-sm font-semibold hover:bg-[var(--ig-hover-surface)]"
                  style={{ color: "var(--ig-accent-blue)" }}
                >
                  Log in
                </Link>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setMoreOpen((o) => !o)}
            className="group relative flex h-12 w-full items-center justify-center 2xl:justify-start gap-4 rounded-[8px] px-3 text-[16px] leading-5 transition-colors hover:bg-[var(--ig-hover-surface)]"
          >
            <Menu className="h-6 w-6 shrink-0" />
            <NavTooltip label="More" show />
            {!collapsed && <span className="hidden 2xl:inline">More</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header
        className="fixed inset-x-0 top-0 z-30 flex h-[60px] items-center justify-between border-b px-4 md:hidden"
        style={{
          backgroundColor: "var(--ig-bg-primary)",
          borderColor: "var(--ig-border)",
        }}
      >
        <Link href="/">
          <BrandWordmark />
        </Link>
        <div className="flex items-center gap-4">
          <button
            type="button"
            aria-label="Search"
            onClick={() => toggleDrawer("search")}
          >
            <SearchIcon filled={activeDrawer === "search"} />
          </button>
          <button
            type="button"
            aria-label="Notifications"
            className="relative"
            onClick={() => toggleDrawer("notifications")}
          >
            <HeartIcon filled={activeDrawer === "notifications"} />
            {unreadNotifications > 0 && activeDrawer !== "notifications" && (
              <span
                className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 bg-[#FF3040]"
                style={{ borderColor: "var(--ig-bg-primary)" }}
              />
            )}
          </button>
          <Link href="/direct/inbox" aria-label="Messages">
            <MessengerIcon filled={pathname.startsWith("/direct")} />
          </Link>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 flex h-[49px] items-center justify-around border-t md:hidden"
        style={{
          backgroundColor: "var(--ig-bg-primary)",
          borderColor: "var(--ig-border)",
        }}
      >
        <Link href="/" onClick={() => setActiveDrawer("none")}>
          <HomeIcon filled={pathname === "/"} />
        </Link>
        <Link href="/explore" onClick={() => setActiveDrawer("none")}>
          <ExploreIcon filled={pathname === "/explore"} />
        </Link>
        <button type="button" onClick={() => openCreateModal("POST")}>
          <CreateIcon />
        </button>
        <Link href="/reels" onClick={() => setActiveDrawer("none")}>
          <ReelsIcon filled={pathname === "/reels"} />
        </Link>
        <Link href={user ? `/${user.username}` : "/accounts/login"}>
          <StoryRingAvatar
            src={user?.avatarUrl ?? null}
            username={user?.username ?? "guest"}
            size={24}
          />
        </Link>
      </nav>

      {/* Floating Desktop Messages Pill (251x56px, 44px radius, exact Instagram Prism spec) */}
      {showFloatingMessages && (
        <Link
          href="/direct/inbox"
          className="hidden md:flex fixed bottom-5 right-6 z-20 h-[56px] w-[251px] items-center justify-between rounded-[44px] border px-4 text-[16px] font-semibold transition-transform hover:scale-[1.01]"
          style={{
            backgroundColor: "var(--ig-bg-elevated)",
            borderColor: "rgba(12, 16, 20, 0.05)",
            boxShadow: "var(--ig-pill-shadow)",
          }}
        >
          <span className="flex items-center gap-3">
            <MessengerIcon className="h-6 w-6" />
            <span>Messages</span>
          </span>
          <span
            className="inline-flex rounded-full border-2"
            style={{ borderColor: "var(--ig-bg-elevated)" }}
          >
            <StoryRingAvatar
              src={user?.avatarUrl ?? null}
              username={user?.username ?? "user"}
              size={28}
            />
          </span>
        </Link>
      )}

      {/* Drawers & Global Modals */}
      <SearchDrawer />
      <NotificationsDrawer />
      <CreatePostModal />
      <PostDetailModal />
      <StoryViewerModal />

      {/* Main Content */}
      <div
        className={`min-h-screen pb-16 pt-[60px] md:pb-0 md:pt-0 ${
          collapsed ? "md:pl-[72px]" : "md:pl-[72px] 2xl:pl-[244px]"
        }`}
      >
        {children}
      </div>
    </div>
  );
}
