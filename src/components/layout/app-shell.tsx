"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Sidebar } from "@/components/sidebar/sidebar";
import { getAccessToken, profileApi } from "@/api";
import { LearnerProfileResponse } from "@/types/profile";
import { ArrowRight, AlertTriangle, X } from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Toaster } from "react-hot-toast";
import {
  UserRole,
  getStoredUserRole,
  resolveCurrentUserRole,
  getRoleDefaultRedirect,
} from "@/lib/role-auth";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  // 1. Phân loại Route
  const isLandingPage = pathname === "/";
  const isAdminRoute = pathname.startsWith("/admin");
  const isCuratorRoute = pathname.startsWith("/curator");
  const isAuthPage =
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/verify-email") ||
    pathname.startsWith("/reset-password");
  const isCreateProfilePage = pathname.startsWith("/create-profile");

  // 2. State xác thực và phân quyền
  const [isMounted, setIsMounted] = useState(false);
  const [authStatus, setAuthStatus] = useState<"checking" | "authorized" | "redirecting">("checking");
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [hasIncompleteProfile, setHasIncompleteProfile] = useState(false);
  const [isBannerDismissed, setIsBannerDismissed] = useState(false);

  // 3. Effect kiểm tra quyền truy cập theo vai trò (RBAC)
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
    const token = getAccessToken();

    // Trang Landing Page (/) công khai cho mọi đối tượng truy cập
    if (isLandingPage) {
      setAuthStatus("authorized");
      if (!token) {
        setUserRole(null);
      } else {
        setUserRole(getStoredUserRole());
      }
      return;
    }

    // Trường hợp 1: Người dùng CHƯA ĐĂNG NHẬP
    if (!token) {
      if (isAuthPage) {
        setAuthStatus("authorized");
        setUserRole(null);
        return;
      }
      // Chưa đăng nhập mà truy cập các trang nội bộ -> chuyển về trang Landing Page (/)
      setAuthStatus("redirecting");
      router.replace("/");
      return;
    }

    // Trường hợp 2: Người dùng ĐÃ ĐĂNG NHẬP -> Xác định vai trò
    const enforceRolePermission = async () => {
      let role = getStoredUserRole();
      if (!role) {
        role = await resolveCurrentUserRole();
      }
      setUserRole(role);

      // Nếu đã đăng nhập mà vào các trang Auth (/login, /register...) -> Chuyển về đúng phân hệ của vai trò
      if (isAuthPage) {
        setAuthStatus("redirecting");
        const destination = role ? getRoleDefaultRedirect(role) : "/video_library";
        router.replace(destination);
        return;
      }

      // QUYỀN ADMIN: Chỉ được phép ở các route /admin
      if (role === "admin") {
        if (!isAdminRoute) {
          // Admin KHÔNG ĐƯỢC PHÉP vào trang của learner hay curator -> ĐIỀU HƯỚNG VỀ /admin
          setAuthStatus("redirecting");
          router.replace("/admin");
          return;
        }
        setAuthStatus("authorized");
        return;
      }

      // QUYỀN CURATOR: Chỉ được phép ở các route /curator
      if (role === "curator") {
        if (!isCuratorRoute) {
          // Curator KHÔNG ĐƯỢC PHÉP vào trang của learner hay admin -> ĐIỀU HƯỚNG VỀ /curator/dashboard
          setAuthStatus("redirecting");
          router.replace("/curator/dashboard");
          return;
        }
        setAuthStatus("authorized");
        return;
      }

      // QUYỀN LEARNER (hoặc người học thông thường):
      if (role === "learner" || !role) {
        if (isAdminRoute || isCuratorRoute) {
          // Learner KHÔNG ĐƯỢC PHÉP vào admin hoặc curator -> ĐIỀU HƯỚNG VỀ /video_library
          setAuthStatus("redirecting");
          router.replace("/video_library");
          return;
        }
        setAuthStatus("authorized");
        return;
      }
    };

    enforceRolePermission();
  }, [pathname, isLandingPage, isAuthPage, isAdminRoute, isCuratorRoute, router]);

  // Kiểm tra trạng thái hồ sơ học viên (chỉ áp dụng cho Learner đã đăng nhập)
  useEffect(() => {
    if (isLandingPage || authStatus !== "authorized" || userRole !== "learner" || isCreateProfilePage) return;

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
  }, [authStatus, userRole, isCreateProfilePage, pathname]);

  // 0. Trang Landing Page công khai (/)
  if (isLandingPage) {
    return (
      <div className="min-h-screen w-full bg-[#f8fafc] dark:bg-slate-950 text-[#2d3436] dark:text-slate-100">
        {children}
        <ThemeToggle />
        <Toaster position="top-center" containerStyle={{ zIndex: 10000 }} />
      </div>
    );
  }

  // Chưa mount hoặc đang xác thực / chuyển hướng -> Hiển thị màn hình chờ bảo vệ
  if (!isMounted || authStatus !== "authorized") {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-white dark:bg-slate-950 text-xs font-semibold text-slate-400 gap-2.5 select-none">
        <span className="w-5 h-5 border-2 border-[#5B8267] border-t-transparent rounded-full animate-spin" />
        <span>Đang kiểm tra quyền truy cập...</span>
      </div>
    );
  }

  // 1. Phân hệ Quản trị viên (Admin)
  if (isAdminRoute && userRole === "admin") {
    return (
      <div className="min-h-screen w-full bg-[#f8fafc] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        {children}
        <Toaster position="top-center" containerStyle={{ zIndex: 10000 }} />
      </div>
    );
  }

  // 2. Phân hệ Kiểm định ngôn ngữ (Curator)
  if (isCuratorRoute) {
    return (
      <div className="h-screen w-full overflow-hidden bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-slate-100">
        {children}
        <Toaster position="top-center" containerStyle={{ zIndex: 10000 }} />
      </div>
    );
  }

  // 3. Các trang Xác thực (Auth)
  if (isAuthPage) {
    return (
      <div className="min-h-screen w-full bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        {children}
        <Toaster position="top-center" containerStyle={{ zIndex: 10000 }} />
      </div>
    );
  }

  // 4. Trang tạo hồ sơ học viên (Onboarding)
  if (isCreateProfilePage) {
    return (
      <div className="min-h-screen w-full bg-[#f8fafc] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        <main className="learner-portal w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-4 sm:py-6">
          {children}
        </main>
        <ThemeToggle />
        <Toaster position="top-center" containerStyle={{ zIndex: 10000 }} />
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
    if (!hasIncompleteProfile || isBannerDismissed || pathname.startsWith("/create-profile") || pathname.startsWith("/srs/quiz") || pathname.startsWith("/srs/flashcards")) return null;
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
          <main className="learner-portal flex-1 min-w-0 h-full overflow-hidden p-0 bg-[#f8fafc] dark:bg-slate-950">
            {children}
          </main>
        </div>
      </div>
    );
  }

  // 5. Flashcards Studio: Focus Mode — ẩn Sidebar trái để tránh thoát nhầm phiên SRS
  if (pathname.startsWith("/srs/flashcards")) {
    return (
      <div className="flex flex-col h-screen overflow-hidden bg-slate-100/70 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        <div className="flex flex-1 min-h-0 overflow-hidden bg-slate-100/70 dark:bg-slate-950">
          <main className="learner-portal flex-1 min-w-0 h-full overflow-hidden p-0 bg-slate-100/70 dark:bg-slate-950">
            {children}
          </main>
        </div>
        <ThemeToggle />
      </div>
    );
  }

  // 6. Trang Upload video (Studio layout): Cần Sidebar + Khung Full màn hình tràn viền nền sáng #f8fafc, không chừa khoảng trắng
  // 5b. Trang Ôn tập Quiz: Focus Mode — ẩn Sidebar khi làm bài để tập trung tối đa
  if (pathname.startsWith("/srs/quiz")) {
    return (
      <div className="flex flex-col h-screen overflow-hidden bg-[#f8fafc] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        <div className="flex flex-1 min-h-0 overflow-hidden bg-[#f8fafc] dark:bg-slate-950">
          <main className="learner-portal flex-1 min-w-0 h-full overflow-y-auto px-2 sm:px-3 lg:px-4 py-2 bg-[#f8fafc] dark:bg-slate-950">
            <div className="w-full h-full flex flex-col min-h-0">
              {children}
            </div>
          </main>
        </div>
        <ThemeToggle />
      </div>
    );
  }

  if (pathname.startsWith("/upload")) {
    return (
      <div className="flex flex-col h-screen overflow-hidden bg-[#f8fafc] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        {renderIncompleteProfileBanner()}
        <div className="flex flex-1 min-h-0 overflow-hidden bg-[#f8fafc] dark:bg-slate-950">
          <Sidebar />
          <main className="learner-portal flex-1 min-w-0 h-full overflow-y-auto p-0 bg-[#f8fafc] dark:bg-slate-950">
            {children}
          </main>
        </div>
        <Toaster position="top-center" containerStyle={{ zIndex: 10000 }} />
      </div>
    );
  }

  // 6c. Trang Shadowing: Cần Khung tràn viền p-0 để Header dính sát mép trên không bị lộ nội dung cuộn (ngoại trừ trang lịch sử chi tiết shadowing-sessions)
  if (pathname.startsWith("/shadowing") && !pathname.startsWith("/shadowing-sessions")) {
    return (
      <div className="flex flex-col h-screen overflow-hidden bg-[#f8fafc] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        {renderIncompleteProfileBanner()}
        <div className="flex flex-1 min-h-0 overflow-hidden bg-[#f8fafc] dark:bg-slate-950">
          <Sidebar />
          <main className="learner-portal flex-1 min-w-0 h-full overflow-y-auto p-0 bg-[#f8fafc] dark:bg-slate-950">
            {children}
          </main>
        </div>
        <Toaster position="top-center" containerStyle={{ zIndex: 10000 }} />
      </div>
    );
  }

  // Trang thanh toán: để document bên ngoài chịu trách nhiệm cuộn,
  // tránh tạo thêm một thanh cuộn bên trong khu vực nội dung.
  if (pathname.startsWith("/payment")) {
    return (
      <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        {renderIncompleteProfileBanner()}
        <div className="min-h-screen flex bg-[#f8fafc] dark:bg-slate-950">
          <Sidebar />
          <main className="learner-portal flex-1 min-w-0 w-full min-h-screen px-4 sm:px-6 lg:px-8 xl:px-10 py-3 bg-[#f8fafc] dark:bg-slate-950">
            <div className="w-full">{children}</div>
          </main>
        </div>
        <Toaster position="top-center" containerStyle={{ zIndex: 10000 }} />
      </div>
    );
  }

  // 7. MẶC ĐỊNH cho TẤT CẢ các trang học viên còn lại: Mở rộng tràn toàn màn hình, không bị thừa khoảng trắng 2 bên
  return (
    <div className="flex flex-col h-screen overflow-hidden bg-[#f8fafc] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {renderIncompleteProfileBanner()}
      <div className="flex flex-1 min-h-0 overflow-hidden bg-[#f8fafc] dark:bg-slate-950">
        <Sidebar />
        <main className="learner-portal flex-1 min-w-0 w-full h-full px-4 sm:px-6 lg:px-8 xl:px-10 py-3 overflow-y-auto scroll-smooth bg-[#f8fafc] dark:bg-slate-950 flex flex-col">
          <div className="w-full flex-1 flex flex-col min-h-0">
            {children}
          </div>
        </main>
      </div>
      {!pathname.startsWith("/srs") && <Toaster position="top-center" containerStyle={{ zIndex: 10000 }} />}
    </div>
  );
}
