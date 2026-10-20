"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sidebar } from "@/components/sidebar/sidebar";
import { getAccessToken } from "@/api";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  // 1. Phân hệ Quản trị viên (Admin) và Kiểm định ngôn ngữ (Curator):
  const isAdminOrCurator = pathname.startsWith("/admin") || pathname.startsWith("/curator");

  // 2. Các trang Xác thực (Auth) & Thiết lập hồ sơ (Onboarding):
  const isAuthOrOnboardingPage =
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/verify-email") ||
    pathname.startsWith("/create-profile") ||
    pathname.startsWith("/reset-password");

  const isPublicPage = isAdminOrCurator || isAuthOrOnboardingPage;

  // 3. State kiểm tra xác thực (Bảo đảm Server và Client initial render giống nhau 100%, tránh hydration mismatch)
  const [isMounted, setIsMounted] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    if (isPublicPage) return;

    const token = getAccessToken();
    if (!token) {
      setIsAuthenticated(false);
      router.replace("/login");
    } else {
      setIsAuthenticated(true);
    }
  }, [pathname, isPublicPage, router]);

  // Phân hệ Quản trị viên & Curator
  if (isAdminOrCurator) {
    return <div className="min-h-screen w-full">{children}</div>;
  }

  // Các trang Xác thực (Auth)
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

  // Nếu chưa đăng nhập hoặc chưa mount trên client đối với các trang học viên -> Hiển thị màn hình chờ
  if (!isPublicPage && (!isMounted || !isAuthenticated)) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-white dark:bg-slate-950 text-xs font-semibold text-slate-400">
        <span className="w-4 h-4 border-2 border-[#5B8267] border-t-transparent rounded-full animate-spin mr-2" />
        <span>Đang kiểm tra đăng nhập...</span>
      </div>
    );
  }

  // 4. Trang xem Video: Cần Sidebar + Khung Full màn hình tràn viền, tắt scroll ngoài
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

  // 5. Flashcards Studio: Cần Sidebar + Khung tràn viền cho 2-column immersion studio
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

  // 6. MẶC ĐỊNH cho TẤT CẢ các trang học viên còn lại:
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <main className="flex-1 min-w-0 h-screen overflow-y-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2">
          {children}
        </div>
      </main>
    </div>
  );
}
