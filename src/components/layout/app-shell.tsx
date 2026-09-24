"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/sidebar/sidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthPage =
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/forgot-password" ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/reset-password");
  const isSrsPage = pathname.startsWith("/srs");
  const isAdminPage = pathname.startsWith("/admin");
  const isCuratorPage = pathname.startsWith("/curator");

  // No learner sidebar on Auth pages, Admin pages, or Curator portal (each has its own dedicated shell)
  if (isAuthPage || isAdminPage || isCuratorPage) {
    return <div className="min-h-screen w-full">{children}</div>;
  }

  const isFlashcardPage = pathname.startsWith("/srs/flashcards");
  if (isFlashcardPage) {
    return <div className="min-h-screen w-full bg-slate-100/70 dark:bg-slate-950">{children}</div>;
  }

  // No sidebar on Flashcard / SRS study pages (Immersive full-screen mode)
  if (isSrsPage) {
    return (
      <div className="min-h-screen w-full bg-[#f8fafc]">
        <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-8">
          {children}
        </main>
      </div>
    );
  }

  const isWatchPage = pathname.startsWith("/watch");

  // Standard app layout with Sidebar
  return (
    <div className="flex h-screen overflow-hidden">
      {/* Main App Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <main
        className={
          isWatchPage
            ? "flex-1 min-w-0 h-screen overflow-hidden p-0 bg-[#f8fafc]"
            : "flex-1 min-w-0 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 overflow-y-auto"
        }
      >
        {children}
      </main>
    </div>
  );
}
