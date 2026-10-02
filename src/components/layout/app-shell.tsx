"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/sidebar/sidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // 1. Trang xem Video: Cần Sidebar + Khung Full màn hình tràn viền, tắt scroll ngoài
  if (pathname.startsWith("/watch")) {
    return (
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <main className="flex-1 min-w-0 h-screen overflow-hidden p-0 bg-[#f8fafc]">
          {children}
        </main>
      </div>
    );
  }

  // 2. Danh sách các trang học viên CÓ Sidebar + Khung kích thước tiêu chuẩn (max-w-7xl)
  const isPageWithSidebar =
    pathname === "/" ||
    pathname.startsWith("/video_library") ||
    pathname.startsWith("/subscription") ||
    pathname.startsWith("/profile") ||
    pathname.startsWith("/my-videos");

  if (isPageWithSidebar) {
    return (
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <main className="flex-1 min-w-0 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 overflow-y-auto">
          {children}
        </main>
      </div>
    );
  }

  // 3. Khung riêng cho các trang học tập SRS (Flashcards & Quiz)
  if (pathname.startsWith("/srs/flashcards")) {
    return (
      <div className="min-h-screen w-full bg-slate-100/70 dark:bg-slate-950">
        {children}
      </div>
    );
  }

  if (pathname.startsWith("/srs")) {
    return (
      <div className="min-h-screen w-full bg-[#f8fafc]">
        <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-8">
          {children}
        </main>
      </div>
    );
  }

  // 4. MẶC ĐỊNH cho tất cả các trang còn lại (Auth, Admin, Curator và các trang MỚI sau này):
  // Hiển thị giao diện sạch, không bị dính Sidebar, kích thước tự do theo từng trang
  return <div className="min-h-screen w-full">{children}</div>;
}
