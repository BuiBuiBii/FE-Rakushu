"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Sidebar } from "@/components/sidebar/sidebar";
import { getAccessToken, profileApi } from "@/api";
import { LearnerProfileResponse } from "@/types/profile";
import { ArrowRight, AlertTriangle, X } from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle";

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
  const [hasIncompleteProfile, setHasIncompleteProfile] = useState(false);
  const [isBannerDismissed, setIsBannerDismissed] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    try {
      if (typeof window !== "undefined") {
        const dismissed = localStorage.getItem("rakushu_dismiss_incomplete_profile_banner") === "true";
        if (dismissed) setIsBannerDismissed(true);
      }
    } catch {
      // ignore
    }

    if (isPublicPage) return;

    const token = getAccessToken();
    if (!token) {
      setIsAuthenticated(false);
      router.replace("/login");
    } else {
      setIsAuthenticated(true);
    }
  }, [pathname, isPublicPage, router]);

  // Kiểm tra trạng thái hồ sơ học viên: nếu chưa hoàn tất (do mất mạng hoặc gián đoạn) thì hiển thị nút quay lại
  useEffect(() => {
    if (isPublicPage || !isAuthenticated) return;

    let isSubscribed = true;

    const checkProfileCompletion = async () => {
      try {
        const data = await profileApi.getProfile<LearnerProfileResponse>();
        if (!isSubscribed) return;

        const isCompleted = Boolean(data?.profile?.id && data.profile?.level);
        setHasIncompleteProfile(!isCompleted);
      } catch {
        if (isSubscribed) setHasIncompleteProfile(false);
      }
    };

    checkProfileCompletion();

    const handleProfileUpdated = () => {
      if (isSubscribed) setHasIncompleteProfile(false);
    };

    window.addEventListener("rakushu_profile_updated", handleProfileUpdated);
    return () => {
      isSubscribed = false;
      window.removeEventListener("rakushu_profile_updated", handleProfileUpdated);
    };
  }, [isAuthenticated, isPublicPage, pathname]);

  // Phân hệ Quản trị viên & Curator
  if (isAdminOrCurator) {
    return (
      <div className="min-h-screen w-full bg-[#f8fafc] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        {children}
        <ThemeToggle />
      </div>
    );
  }

  // Các trang Xác thực (Auth)
  if (isAuthOrOnboardingPage) {
    if (pathname.startsWith("/create-profile")) {
      return (
        <div className="min-h-screen w-full bg-[#f8fafc] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
          <main className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-4 sm:py-6">
            {children}
          </main>
          <ThemeToggle />
        </div>
      );
    }
    return (
      <div className="min-h-screen w-full bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        {children}
      </div>
    );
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

  const handleDismissBanner = () => {
    setIsBannerDismissed(true);
    try {
      if (typeof window !== "undefined") {
        localStorage.setItem("rakushu_dismiss_incomplete_profile_banner", "true");
      }
    } catch {
      // ignore
    }
  };

  // Banner nhắc nhở hoàn tất tạo hồ sơ (khi mất mạng hoặc gián đoạn trước đó)
  const renderIncompleteProfileBanner = () => {
    if (!hasIncompleteProfile || isBannerDismissed || pathname.startsWith("/create-profile") || pathname.startsWith("/srs/quiz")) return null;
    return (
      <div className="bg-gradient-to-r from-amber-500 via-[#E8A33D] to-[#5B8267] text-white px-4 md:pl-24 py-2.5 shadow-md flex items-center justify-between gap-3 text-xs shrink-0 z-40 animate-in fade-in slide-in-from-top-2 duration-300">
        <div className="flex items-center gap-2 min-w-0">
          <AlertTriangle className="w-4 h-4 shrink-0 text-white" />
          <div className="truncate">
            <span className="font-extrabold">Bạn chưa hoàn tất tạo hồ sơ học viên</span>
            <span className="hidden sm:inline font-medium opacity-90"> (do gián đoạn kết nối hoặc chưa lưu).</span>
            <span className="hidden md:inline font-medium opacity-90"> Hãy hoàn tất ngay để Rakushu tối ưu lộ trình!</span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0 ml-auto">
          <Link
            href="/create-profile"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 font-extrabold text-xs shadow-xs transition-transform active:scale-95 cursor-pointer"
          >
            <span>Quay lại tạo hồ sơ</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleDismissBanner}
            title="Đóng thông báo"
            aria-label="Đóng thông báo"
            className="p-1 rounded-lg hover:bg-black/10 text-white/90 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  // 4. Trang xem Video: Cần Sidebar + Khung Full màn hình tràn viền, tắt scroll ngoài
  if (pathname.startsWith("/watch")) {
    return (
      <div className="flex flex-col h-screen overflow-hidden bg-[#f8fafc] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        {renderIncompleteProfileBanner()}
        <div className="flex flex-1 min-h-0 overflow-hidden bg-[#f8fafc] dark:bg-slate-950">
          <Sidebar />
          <main className="flex-1 min-w-0 h-full overflow-hidden p-0 bg-[#f8fafc] dark:bg-slate-950">
            {children}
          </main>
        </div>
        <ThemeToggle />
      </div>
    );
  }

  // 5. Flashcards Studio: Cần Sidebar + Khung tràn viền cho 2-column immersion studio
  if (pathname.startsWith("/srs/flashcards")) {
    return (
      <div className="flex flex-col h-screen overflow-hidden bg-slate-100/70 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        {renderIncompleteProfileBanner()}
        <div className="flex flex-1 min-h-0 overflow-hidden bg-slate-100/70 dark:bg-slate-950">
          <Sidebar />
          <main className="flex-1 min-w-0 h-full overflow-y-auto p-0 bg-slate-100/70 dark:bg-slate-950">
            {children}
          </main>
        </div>
        <ThemeToggle />
      </div>
    );
  }

  // 6. Trang Upload video (Studio layout): Cần Sidebar + Khung Full màn hình tràn viền nền sáng #f8fafc, không chừa khoảng trắng
  if (pathname.startsWith("/upload")) {
    return (
      <div className="flex flex-col h-screen overflow-hidden bg-[#f8fafc] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        {renderIncompleteProfileBanner()}
        <div className="flex flex-1 min-h-0 overflow-hidden bg-[#f8fafc] dark:bg-slate-950">
          <Sidebar />
          <main className="flex-1 min-w-0 h-full overflow-y-auto p-0 bg-[#f8fafc] dark:bg-slate-950">
            {children}
          </main>
        </div>
        <ThemeToggle />
      </div>
    );
  }

  // 7. MẶC ĐỊNH cho TẤT CẢ các trang học viên còn lại: Mở rộng tràn toàn màn hình, không bị thừa khoảng trắng 2 bên
  return (
    <div className="flex flex-col h-screen overflow-hidden bg-[#f8fafc] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {renderIncompleteProfileBanner()}
      <div className="flex flex-1 min-h-0 overflow-hidden bg-[#f8fafc] dark:bg-slate-950">
        <Sidebar />
        <main className="flex-1 min-w-0 w-full h-full px-4 sm:px-6 lg:px-8 xl:px-10 py-3 overflow-y-auto scroll-smooth bg-[#f8fafc] dark:bg-slate-950">
          <div className="w-full">
            {children}
          </div>
        </main>
      </div>
      <ThemeToggle />
    </div>
  );
}
