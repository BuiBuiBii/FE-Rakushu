"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Film,
  FolderKanban,
  Tag,
  Sliders,
  BookOpen,
  Languages,
  ArrowLeft,
  ShieldCheck,
  MessageSquareQuote,
  Users,
  LogOut,
  HelpCircle,
  Users2,
  LayoutDashboard,
  Workflow,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { LogoIcon } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { authApi, clearAuthTokens, getAccessToken, profileApi } from "@/api";
import { curatorAnalyticsApi } from "@/api/curator-analytics.api";
import { clearStoredUserRole, decodeJwtPayload } from "@/lib/role-auth";
import { LogoutConfirmDialog } from "@/components/auth/logout-confirm-dialog";

interface CuratorUserSummary {
  displayName: string;
  email: string;
  roleLabel: string;
  initials: string;
}

function buildInitials(nameOrEmail: string): string {
  const cleaned = nameOrEmail.trim();
  if (!cleaned) return "CU";
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

function resolveUserFromToken(): CuratorUserSummary {
  const token = getAccessToken();
  const payload = token ? decodeJwtPayload(token) : null;
  const email =
    (payload?.email as string) ||
    (payload?.["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress"] as string) ||
    "";
  const rawName =
    (payload?.fullName as string) ||
    (payload?.name as string) ||
    (payload?.["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name"] as string) ||
    (email ? email.split("@")[0] : "Curator");
  const rawRole =
    (payload?.role as string) ||
    (payload?.["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] as string) ||
    "";
  const roleLabel = rawRole.toLowerCase().includes("admin")
    ? "System Administrator"
    : "Linguistic Curator";

  return {
    displayName: rawName,
    email,
    roleLabel,
    initials: buildInitials(rawName || email),
  };
}

export function CuratorSidebar() {
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isPinned, setIsPinned] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("curator_sidebar_pinned") === "true";
    }
    return false;
  });
  const [pendingReportsCount, setPendingReportsCount] = useState<number | null>(
    null
  );
  const [currentUser, setCurrentUser] = useState<CuratorUserSummary>(() =>
    typeof window !== "undefined"
      ? resolveUserFromToken()
      : {
          displayName: "Curator",
          email: "",
          roleLabel: "Linguistic Curator",
          initials: "CU",
        }
  );
  const pathname = usePathname();

  const fetchPendingReportsCount = useCallback(async () => {
    try {
      const summary = await curatorAnalyticsApi.getSummary();
      const unresolvedCount =
        summary.reports.unresolvedReportsCount ??
        summary.reports.pendingCount + summary.reports.inReviewCount;
      setPendingReportsCount(unresolvedCount);
    } catch {
      // Bỏ qua nếu chưa tải được số vé chờ xử lý
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    profileApi
      .getProfile<{ fullName?: string; name?: string; email?: string; role?: string }>()
      .then((profile) => {
        if (!mounted || !profile) return;
        const fallback = resolveUserFromToken();
        const email = profile.email || fallback.email;
        const displayName =
          profile.fullName || profile.name || (email ? email.split("@")[0] : fallback.displayName);
        const roleLabel =
          profile.role && profile.role.toLowerCase().includes("admin")
            ? "System Administrator"
            : fallback.roleLabel;
        setCurrentUser({
          displayName,
          email,
          roleLabel,
          initials: buildInitials(displayName || email),
        });
      })
      .catch(() => {
        if (mounted) {
          setCurrentUser(resolveUserFromToken());
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    fetchPendingReportsCount();
  }, [fetchPendingReportsCount, pathname]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleReportsUpdated = () => {
      fetchPendingReportsCount();
    };
    window.addEventListener(
      "rakushu:curator-reports-updated",
      handleReportsUpdated
    );
    return () => {
      window.removeEventListener(
        "rakushu:curator-reports-updated",
        handleReportsUpdated
      );
    };
  }, [fetchPendingReportsCount]);

  const togglePin = () => {
    setIsPinned((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem("curator_sidebar_pinned", String(next));
      }
      return next;
    });
  };

  // Khi hover hoặc khi người dùng chủ động ghim (pin) mở
  const isExpanded = isPinned || isHovered;

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await authApi.logout();
    } catch {}
    clearAuthTokens();
    clearStoredUserRole();
    window.location.href = "/login";
  };

  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const handleSidebarWheel = (e: React.WheelEvent) => {
    if (!scrollContainerRef.current) return;
    if (!scrollContainerRef.current.contains(e.target as Node)) {
      scrollContainerRef.current.scrollTop += e.deltaY;
    }
  };

  const navItems: Array<{
    id: string;
    label: string;
    shortLabel: string;
    href: string;
    icon: any;
    badge?: string;
    isActive: boolean;
  }> = [
    {
      id: "videos",
      label: "Video & Phụ đề",
      shortLabel: "Video",
      href: "/curator/videos",
      icon: Film,
      isActive:
        pathname.startsWith("/curator/videos") ||
        pathname.startsWith("/curator/studio"),
    },
    {
      id: "series",
      label: "Chuỗi bài học (Series)",
      shortLabel: "Series",
      href: "/curator/series",
      icon: FolderKanban,
      isActive: pathname.startsWith("/curator/series"),
    },
    {
      id: "speakers",
      label: "Người nói & Nhân vật",
      shortLabel: "Nhân vật",
      href: "/curator/speakers",
      icon: Users,
      isActive: pathname.startsWith("/curator/speakers"),
    },
    {
      id: "shadowing",
      label: "Quản lý phòng luyện nói",
      shortLabel: "Luyện nói",
      href: "/curator/shadowing",
      icon: Users2,
      isActive: pathname.startsWith("/curator/shadowing"),
    },
    {
      id: "reports",
      label: "Báo cáo từ học viên",
      shortLabel: "Báo cáo",
      href: "/curator/reports",
      icon: MessageSquareQuote,
      badge:
        pendingReportsCount !== null && pendingReportsCount > 0
          ? pendingReportsCount > 99
            ? "99+"
            : String(pendingReportsCount)
          : undefined,
      isActive: pathname.startsWith("/curator/reports"),
    },
    {
      id: "categories",
      label: "Thể loại nội dung",
      shortLabel: "Thể loại",
      href: "/curator/categories",
      icon: Tag,
      isActive: pathname.startsWith("/curator/categories"),
    },
    {
      id: "knowledge",
      label: "Kho Tri thức & Từ điển",
      shortLabel: "Tri thức",
      href: "/curator/knowledge",
      icon: BookOpen,
      isActive:
        pathname.startsWith("/curator/knowledge") ||
        pathname.startsWith("/curator/oov-queue") ||
        pathname.startsWith("/curator/dictionary"),
    },
    {
      id: "question-bank",
      label: "Ngân hàng Câu hỏi SRS",
      shortLabel: "Câu hỏi",
      href: "/curator/question-bank",
      icon: HelpCircle,
      isActive: pathname.startsWith("/curator/question-bank"),
    },
    {
      id: "linguistics",
      label: "Tiêu chuẩn Ngôn ngữ",
      shortLabel: "Ngôn ngữ",
      href: "/curator/linguistics",
      icon: Languages,
      isActive: pathname.startsWith("/curator/linguistics"),
    },
    {
      id: "processing-logs",
      label: "Nhật ký xử lý Job",
      shortLabel: "Job Logs",
      href: "/curator/processing-logs",
      icon: Workflow,
      isActive: pathname.startsWith("/curator/processing-logs"),
    },
    {
      id: "dashboard",
      label: "Tổng quan",
      shortLabel: "Tổng quan",
      href: "/curator/dashboard",
      icon: LayoutDashboard,
      isActive: pathname === "/curator" || pathname.startsWith("/curator/dashboard"),
    },
  ];

  return (
    <div className="relative shrink-0 select-none">
      {/* 1. Fixed Spacer giữ chiều rộng cố định vĩnh viễn (80px) trong luồng document
             -> Đảm bảo nội dung trang (cards, table, kpis) KHÔNG BAO GIỜ bị co giãn hoặc giật layout khi mở/đóng sidebar */}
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

      {/* 2. Floating Sidebar: Mở rộng dạng Overlay nổi lên trên trang, không đẩy layout */}
      <aside
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onWheel={handleSidebarWheel}
        className={cn(
          "fixed top-0 left-0 h-screen flex flex-col justify-between bg-white dark:bg-[#0e161e] border-r border-slate-200/90 dark:border-slate-800/80 transition-[width,box-shadow] duration-300 ease-out z-50 overflow-hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden px-[18px] py-3.5",
          isExpanded
            ? "w-[320px] shadow-xl shadow-slate-300/40 dark:shadow-2xl dark:shadow-black/80 ring-1 ring-slate-200/80 dark:ring-slate-800/90 translate-x-0"
            : "w-20 shadow-none -translate-x-full md:translate-x-0"
        )}
      >
        {/* Header: Logo + Role Badge (Cố định ở đỉnh sidebar) */}
        <div className="flex items-center w-full h-11 mb-2 shrink-0">
          {/* Logo: Bấm để mở rộng & ghim / thu gọn */}
          <button
            type="button"
            onClick={togglePin}
            className="w-11 h-11 flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer shrink-0 p-0.5"
            title={isPinned ? "Thu gọn thanh điều hướng" : "Mở rộng & ghim thanh điều hướng"}
            aria-label="Thanh điều hướng"
          >
            <LogoIcon className="w-10 h-10" />
          </button>

          {/* Brand Title & Role Badge (Trượt mở mượt mà, không rớt dòng) */}
          <div
            className={cn(
              "flex flex-col whitespace-nowrap overflow-hidden transition-all duration-300 ease-out",
              isExpanded
                ? "opacity-100 max-w-[190px] translate-x-0 ml-2.5 mr-1.5 pointer-events-auto delay-75"
                : "opacity-0 max-w-0 -translate-x-2 ml-0 mr-0 pointer-events-none"
            )}
          >
            <span className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight leading-snug truncate">
              Rakushu Curator
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase tracking-wide bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/50 whitespace-nowrap shrink-0">
                <ShieldCheck className="w-2.5 h-2.5 shrink-0" />
                Chuyên viên ngôn ngữ
              </span>
            </div>
          </div>

          {/* Light / Dark Mode Switch */}
          <div
            className={cn(
              "ml-auto shrink-0 overflow-hidden transition-all duration-300 ease-out flex items-center",
              isExpanded
                ? "opacity-100 max-w-[56px] p-0.5 translate-x-0 pointer-events-auto delay-75"
                : "opacity-0 max-w-0 p-0 -translate-x-1 pointer-events-none"
            )}
          >
            <ThemeToggle variant="inline" />
          </div>
        </div>

        {/* Scrollable Navigation Area (Cuộn mượt mà bằng con lăn chuột, ẩn thanh cuộn) */}
        <div
          ref={scrollContainerRef}
          className="flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden overscroll-contain [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden flex flex-col"
        >
          {/* Section Label (Chỉ hiện khi mở rộng, không rớt dòng) */}
          <div
            className={cn(
              "px-1 whitespace-nowrap overflow-hidden transition-all duration-300 ease-out",
              isExpanded
                ? "opacity-100 max-h-8 pt-3 pb-1 delay-75"
                : "opacity-0 max-h-0 pt-0 pb-0 pointer-events-none"
            )}
          >
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 tracking-wider uppercase">
              Kiểm định ngôn ngữ
            </span>
          </div>

          {/* Navigation List (Cố định vị trí Icon, chữ lướt ra mượt mà) */}
          <nav className="w-full flex flex-col gap-1.5 mt-1 pb-2">
            {navItems.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className={cn(
                    "group relative flex items-center h-11 rounded-2xl transition-colors duration-200 overflow-hidden",
                    item.isActive
                      ? "bg-[#5B8267] dark:bg-[#5B8267] text-white shadow-md shadow-[#5B8267]/25 dark:shadow-[#5B8267]/35 dark:ring-1 dark:ring-[#a3c4ad]/45"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/60"
                  )}
                  title={!isExpanded ? item.label : undefined}
                >
                  {/* Icon container luôn cố định vị trí, không xê dịch */}
                  <div className="w-11 h-11 flex items-center justify-center shrink-0 relative">
                    <Icon className="w-5 h-5 shrink-0" />
                    {/* Badge nhỏ ở dạng thu gọn */}
                    {item.badge && !isExpanded && (
                      <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#E8A33D] text-[9px] font-bold text-slate-900 flex items-center justify-center ring-2 ring-white dark:ring-[#0e161e]">
                        {item.badge}
                      </span>
                    )}
                  </div>

                  {/* Chữ và Badge mở rộng (whitespace-nowrap khóa cứng dòng ngang) */}
                  <div
                    className={cn(
                      "flex items-center justify-between flex-1 min-w-0 pr-3 whitespace-nowrap overflow-hidden transition-all duration-300 ease-out",
                      isExpanded
                        ? "opacity-100 max-w-[180px] translate-x-0 ml-1 pointer-events-auto delay-75"
                        : "opacity-0 max-w-0 -translate-x-2 ml-0 pointer-events-none"
                    )}
                  >
                    <span className="text-sm font-semibold truncate select-none">
                      {item.label}
                    </span>
                    {item.badge && (
                      <span
                        className={cn(
                          "ml-2 px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0",
                          item.isActive
                            ? "bg-white/20 text-white"
                            : "bg-amber-500/10 text-amber-700 border border-amber-500/25 dark:bg-amber-500/15 dark:text-[#E8A33D] dark:border-amber-500/25"
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer Area: Curator Info & Return to learner app (Cố định ở đáy sidebar, không bị che) */}
        <div className="w-full pt-3 border-t border-slate-200 dark:border-slate-800/80 flex flex-col gap-2.5 pb-1 mt-auto shrink-0">
          {/* Đăng xuất khỏi phân hệ Curator */}
          <button
            type="button"
            onClick={() => setShowLogoutConfirm(true)}
            className="flex items-center h-10 w-full rounded-xl text-slate-500 hover:text-red-600 hover:bg-red-50 dark:text-slate-400 dark:hover:text-red-400 dark:hover:bg-red-950/30 transition-colors overflow-hidden cursor-pointer"
            title={!isExpanded ? "Đăng xuất" : undefined}
          >
            <div className="w-11 h-10 flex items-center justify-center shrink-0">
              <LogOut className="w-4 h-4 shrink-0" />
            </div>
            <span
              className={cn(
                "text-xs font-semibold whitespace-nowrap overflow-hidden transition-all duration-300 ease-out",
                isExpanded
                  ? "opacity-100 max-w-[160px] translate-x-0 ml-1 pointer-events-auto delay-75"
                  : "opacity-0 max-w-0 -translate-x-2 ml-0 pointer-events-none"
              )}
            >
              Đăng xuất
            </span>
          </button>

          {/* Curator user preview (Avatar giữ nguyên vị trí, text trượt mở êm ru) */}
          <div
            className={cn(
              "flex items-center rounded-2xl transition-all duration-300 ease-out overflow-hidden",
              isExpanded
                ? "p-2 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800"
                : "p-0 bg-transparent border-transparent"
            )}
          >
            <div
              className="box-border w-10 h-10 rounded-full border-2 border-[#a3c4ad] dark:border-[#7da78c]/65 bg-[#e2ede5] dark:bg-[#27372e] text-[#395342] dark:text-[#c7dccd] font-bold text-xs flex items-center justify-center shrink-0 shadow-sm mx-0.5"
              title={
                currentUser.email
                  ? `${currentUser.displayName} (${currentUser.email})`
                  : currentUser.displayName
              }
            >
              {currentUser.initials}
            </div>

            <div
              className={cn(
                "flex flex-col min-w-0 whitespace-nowrap overflow-hidden transition-all duration-300 ease-out",
                isExpanded
                  ? "opacity-100 max-w-[160px] translate-x-0 ml-2.5 pointer-events-auto delay-75"
                  : "opacity-0 max-w-0 -translate-x-2 ml-0 pointer-events-none"
              )}
            >
              <p className="text-xs font-bold text-slate-800 dark:text-white truncate">
                {currentUser.displayName}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {currentUser.email || currentUser.roleLabel}
              </p>
            </div>
          </div>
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
