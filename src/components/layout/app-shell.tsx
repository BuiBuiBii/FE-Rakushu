"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/sidebar/sidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // 1. Phân hệ Quản trị viên (Admin) và Kiểm định ngôn ngữ (Curator):
  // Sử dụng Layout & Sidebar riêng biệt trong src/app/admin và src/app/curator
  if (pathname.startsWith("/admin") || pathname.startsWith("/curator")) {
    return <div className="min-h-screen w-full">{children}</div>;
  }

  // 2. Các trang Xác thực (Auth) & Thiết lập hồ sơ (Onboarding): Giao diện sạch không có Sidebar
  const isAuthOrOnboardingPage =
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/verify-email") ||
    pathname.startsWith("/create-profile") ||
    pathname.startsWith("/reset-password");

  if (isAuthOrOnboardingPage) {
    if (pathname.startsWith("/create-profile")) {
      return (
        <div className="min-h-screen w-full bg-[#f8fafc]">
          <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </main>
        </div>
      );
    }
    return <div className="min-h-screen w-full">{children}</div>;
  }

  // 3. Trang xem Video: Cần Sidebar + Khung Full màn hình tràn viền, tắt scroll ngoài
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

  // 4. Flashcards Studio: Cần Sidebar + Khung tràn viền cho 2-column immersion studio
  if (pathname.startsWith("/srs/flashcards")) {
    return (
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <main className="flex-1 min-w-0 h-screen overflow-y-auto p-0 bg-slate-100/70 dark:bg-slate-950">
          {children}
        </main>
      </div>
    );
  }

  // 5. MẶC ĐỊNH cho TẤT CẢ các trang học viên còn lại (Trang chủ, Kho video, Quản lý video, SRS Hub, Quiz, Profile, Subscription...):
  // Luôn có Sidebar + Khung cuộn tiêu chuẩn max-w-7xl
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <main className="flex-1 min-w-0 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
