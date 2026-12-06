import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/components/providers/AppProvider";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: `${process.env.NEXT_PUBLIC_APP_NAME || "GramOSS"} — Open Source Photo & Video Sharing`,
  description:
    "Open-source, pixel-accurate social photo and short-video platform built with Next.js, Expo, PostgreSQL, and Redis.",
};

const themeInitScript = `
(function(){
  try {
    var stored = localStorage.getItem('gramoss-theme');
    var dark = stored ? stored === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.classList.toggle('dark', dark);
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}
