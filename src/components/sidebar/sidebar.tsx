"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { SidebarHeader } from "./sidebar-header";
import { SidebarNav } from "./sidebar-nav";
import { SidebarVipCard } from "./sidebar-vip-card";
import { cn } from "@/lib/utils";
import { authApi, clearAuthTokens, profileApi } from "@/api";
import { LearnerProfileResponse } from "@/types/profile";
import { clearStoredUserRole } from "@/lib/role-auth";
import {
  DEFAULT_AVATAR_URL,
  extractProfileAvatarUrl,
  isUsableAvatarUrl,
  resolveAvatarSrc,
} from "@/lib/avatar";
import { LogoutConfirmDialog } from "@/components/auth/logout-confirm-dialog";

export function Sidebar() {
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isPinned, setIsPinned] = useState<boolean>(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [userProfile, setUserProfile] = useState<{
    name: string;
    level: string;
    email?: string;
    avatarUrl?: string;
  } | null>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("rakushu_user_profile");
        if (cached) {
          const parsed = JSON.parse(cached);
          const safeUrl = isUsableAvatarUrl(parsed?.avatarUrl, false)
            ? parsed.avatarUrl
            : DEFAULT_AVATAR_URL;
          return {
            name: parsed?.name || "Learner One",
            level: parsed?.level || "N5",
            email: parsed?.email,
            avatarUrl: safeUrl,
          };
        }
      } catch {}
    }
    return null;
  });

  useEffect(() => {
    let isMounted = true;

    const fetchProfile = () => {
      profileApi
        .getProfile<LearnerProfileResponse>()
        .then((res) => {
          if (!isMounted || !res) return;
          // Luôn ưu tiên URL ảnh đại diện mới nhất từ backend (tránh dùng presigned URL cũ đã hết hạn trong localStorage)
          const serverAvatarUrl = extractProfileAvatarUrl(res.profile);
          const resolvedUrl = serverAvatarUrl || DEFAULT_AVATAR_URL;
          const data = {
            name: res.fullName || "Learner One",
            level: (res.profile?.level?.code as string) || "N5",
            email: res.email || "",
            avatarUrl: resolvedUrl,
          };
          setUserProfile(data);
          try {
            localStorage.setItem("rakushu_user_profile", JSON.stringify(data));
            localStorage.removeItem("rakushu_custom_avatar");
          } catch {}
        })
        .catch(() => {
          setUserProfile((prev) =>
            prev || {
              name: "Learner One",
              level: "N5",
              avatarUrl: DEFAULT_AVATAR_URL,
            }
          );
        });
    };

    fetchProfile();

    // Lắng nghe sự kiện cập nhật profile từ trang Profile hoặc các component khác
    const handleProfileUpdated = (e?: Event) => {
      const customEvent = e as CustomEvent<{ avatarUrl?: string; name?: string }>;
      const detailAvatar = customEvent?.detail?.avatarUrl;
      if (detailAvatar !== undefined) {
        const nextAvatarUrl = resolveAvatarSrc(detailAvatar, false);
        setUserProfile((prev) => ({
          name: customEvent.detail.name || prev?.name || "Learner One",
          level: prev?.level || "N5",
          email: prev?.email,
          avatarUrl: nextAvatarUrl,
        }));
      }

      fetchProfile();
    };

    if (typeof window !== "undefined") {
      window.addEventListener("rakushu_profile_updated", handleProfileUpdated);
      window.addEventListener("storage", handleProfileUpdated);
    }

    return () => {
      isMounted = false;
      if (typeof window !== "undefined") {
        window.removeEventListener("rakushu_profile_updated", handleProfileUpdated);
        window.removeEventListener("storage", handleProfileUpdated);
      }
    };
  }, []);

  // Khi hover hoặc khi người dùng chủ động ghim (pin) mở
  const isExpanded = isPinned || isHovered;
  const isCollapsed = !isExpanded;

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await authApi.logout();
    } catch {}
    clearAuthTokens();
    clearStoredUserRole();
    window.location.href = "/login";
  };

  return (
    <div className="relative shrink-0 select-none">
      {/* 1. Fixed Spacer giữ chiều rộng cố định vĩnh viễn (80px) trong luồng document
             -> Đảm bảo nội dung trang (video, cards) KHÔNG BAO GIỜ bị co giãn hoặc giật layout khi mở/đóng sidebar */}
      <div className="w-20 h-screen hidden md:block" />

      {/* Backdrop mờ nhẹ khi mở rộng trên mobile */}
      {isExpanded && (
        <div
          onClick={() => {
            setIsPinned(false);
            setIsHovered(false);
          }}
          className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-40 md:hidden animate-in fade-in duration-200"
        />
      )}

      {/* 2. Floating Sidebar: Nền sáng Light mode, mở rộng dạng Overlay nổi lên trên trang, chuẩn 60fps */}
      <aside
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={cn(
          "fixed top-0 left-0 h-screen flex flex-col justify-between bg-white dark:bg-[#0e161e] border-r border-slate-200/90 dark:border-slate-800/80 transition-[width,box-shadow] duration-300 ease-out z-50 overflow-hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden px-[18px] py-3.5",
          isExpanded
            ? "w-[280px] shadow-xl shadow-slate-300/40 dark:shadow-2xl dark:shadow-black/80 ring-1 ring-slate-200/80 dark:ring-slate-800/90 translate-x-0"
            : "w-20 shadow-none -translate-x-full md:translate-x-0"
        )}
      >
        <div className="flex flex-col w-full overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {/* 1. Header (Logo, Brand Name, Toggle) */}
          <SidebarHeader
            isCollapsed={isCollapsed}
            onToggleCollapse={() => setIsPinned((prev) => !prev)}
          />

          {/* 2. Navigation List (Trang chủ, Kho Video, Flashcards...) */}
          <SidebarNav isCollapsed={isCollapsed} />
        </div>

        {/* 3. Footer Area: VIP Upgrade Card + Learner Profile */}
        <div className="w-full pt-3 border-t border-slate-200 dark:border-slate-800/80 flex flex-col gap-2 pb-1 mt-auto shrink-0">
          {/* Bottom VIP Pro Upgrade Card */}
          <SidebarVipCard isCollapsed={isCollapsed} />

          {/* Learner logout */}
          <button
            type="button"
            onClick={() => setShowLogoutConfirm(true)}
            className="flex items-center h-10 w-full rounded-xl text-slate-500 hover:text-red-600 hover:bg-red-50 dark:text-slate-400 dark:hover:text-red-400 dark:hover:bg-red-950/30 transition-colors overflow-hidden cursor-pointer"
            title={isCollapsed ? "Đăng xuất" : undefined}
          >
            <div className="w-11 h-10 flex items-center justify-center shrink-0">
              <LogOut className="w-4 h-4 shrink-0" />
            </div>
            <span
              className={cn(
                "text-xs font-semibold whitespace-nowrap overflow-hidden transition-all duration-300 ease-out",
                !isCollapsed
                  ? "opacity-100 max-w-[160px] translate-x-0 ml-1 pointer-events-auto delay-75"
                  : "opacity-0 max-w-0 -translate-x-2 ml-0 pointer-events-none"
              )}
            >
              Đăng xuất
            </span>
          </button>

          {/* Learner user preview (Avatar giữ nguyên vị trí, text trượt mở êm ru, link sang /profile) */}
          <Link
            href="/profile"
            className={cn(
              "flex items-center rounded-2xl transition-all duration-300 ease-out overflow-hidden hover:bg-slate-100 dark:hover:bg-slate-800/60 cursor-pointer",
              !isCollapsed
                ? "p-2 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800"
                : "p-0 bg-transparent border-transparent justify-center"
            )}
            title={isCollapsed ? `${userProfile?.name || "Learner One"} (${userProfile?.level || "N5"})` : undefined}
          >
            <div className="box-border w-10 h-10 rounded-full border-2 border-[#a3c4ad] dark:border-[#7da78c]/65 bg-[#e2ede5] dark:bg-[#27372e] text-[#395342] dark:text-[#c7dccd] font-bold text-xs flex items-center justify-center shrink-0 shadow-sm mx-0.5 overflow-hidden">
              <img
                src={resolveAvatarSrc(userProfile?.avatarUrl)}
                alt={userProfile?.name || "Learner"}
                className="w-full h-full object-cover"
                onError={(e) => {
                  const img = e.currentTarget;
                  if (!img.src.endsWith(DEFAULT_AVATAR_URL)) {
                    img.src = DEFAULT_AVATAR_URL;
                  }
                }}
              />
            </div>

            <div
              className={cn(
                "flex flex-col min-w-0 whitespace-nowrap overflow-hidden transition-all duration-300 ease-out",
                !isCollapsed
                  ? "opacity-100 max-w-[160px] translate-x-0 ml-2.5 pointer-events-auto delay-75"
                  : "opacity-0 max-w-0 -translate-x-2 ml-0 pointer-events-none"
              )}
            >
              <p className="text-xs font-bold text-slate-800 dark:text-white truncate">
                {userProfile?.name || "Learner One"}
              </p>
              <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase truncate">
                {userProfile?.level ? `${userProfile.level} LEARNER` : "LEARNER"}
              </p>
            </div>
          </Link>
        </div>
      </aside>
      <LogoutConfirmDialog
        open={showLogoutConfirm}
        isLoggingOut={isLoggingOut}
        onCancel={() => setShowLogoutConfirm(false)}
        onConfirm={handleLogout}
      />
    </div>
  );
}

