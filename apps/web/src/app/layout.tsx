import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/components/providers/AppProvider";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: `${process.env.NEXT_PUBLIC_APP_NAME || "GramOSS"} — Open Source Photo & Video Sharing`,
  description:
    "Open-source, pixel-accurate social photo and short-video platform built with Next.js, Expo, PostgreSQL, and Redis.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body>
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}
