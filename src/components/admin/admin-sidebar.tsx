"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Users,
  CreditCard,
  BarChart3,
  Receipt,
  LogOut,
  Workflow,
  Settings,
  ShieldCheck,
  LibraryBig,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { LogoIcon } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { authApi, clearAuthTokens } from "@/api";
import { clearStoredUserRole } from "@/lib/role-auth";
import { SidebarUserCard } from "@/components/layout/sidebar-user-card";
import { LogoutConfirmDialog } from "@/components/auth/logout-confirm-dialog";

export function AdminSidebar() {
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isPinned, setIsPinned] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("admin_sidebar_pinned") === "true";
    }
    return false;
  });
  const pathname = usePathname();

  const togglePin = () => {
    setIsPinned((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem("admin_sidebar_pinned", String(next));
      }
      return next;
    });
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await authApi.logout();
    } catch {}
    clearAuthTokens();
    clearStoredUserRole();
    window.location.href = "/login";
  };

  // Tự động mở rộng khi di chuột hoặc khi người dùng ghim (pin) mở
  const isExpanded = isPinned || isHovered;

  // Navigation items
  const navItems = [
    {
      id: "analytics",
      label: "Doanh thu & Tài chính",
      shortLabel: "Doanh thu",
      href: "/admin",
      icon: BarChart3,
      isActive:
        pathname === "/admin" ||
        pathname.startsWith("/admin/analytics") ||
        pathname.startsWith("/admin/finance"),
    },
    {
      id: "payments",
      label: "Lịch sử thanh toán",
      shortLabel: "Thanh toán",
      href: "/admin/payments",
      icon: Receipt,
      isActive: pathname.startsWith("/admin/payments"),
    },
    {
      id: "subscriptions",
      label: "Gói đăng ký & Bảng giá",
      shortLabel: "Bảng giá",
      href: "/admin/subscriptions",
      icon: CreditCard,
      isActive: pathname.startsWith("/admin/subscriptions"),
    },
    {
      id: "account-status",
      label: "Quản lý trạng thái tài khoản",
      shortLabel: "Tài khoản",
      href: "/admin/users",
      icon: Users,
      isActive:
        pathname.startsWith("/admin/users") ||
        pathname.startsWith("/admin/accounts"),
    },
    {
      id: "system",
      label: "Quản lý cấu hình",
      shortLabel: "Cấu hình",
      href: "/admin/system",
      icon: Settings,
      isActive: pathname.startsWith("/admin/system"),
    },
    {
      id: "processing-logs",
      label: "Nhật ký xử lý Job",
      shortLabel: "Job Logs",
      href: "/admin/processing-logs",
      icon: Workflow,
      isActive: pathname.startsWith("/admin/processing-logs"),
    },
  ];

  return (
    <div className="relative shrink-0 select-none">
      {/* 1. Fixed Spacer giữ chiều rộng cố định 80px trong document flow -> nội dung trang không bị co giật */}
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

      {/* 2. Floating Sidebar: Tự động mở rộng khi hover chuột, không đẩy layout */}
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
        <div className="flex flex-col w-full">
          {/* Header: Logo + Admin Badge */}
          <div className="flex items-center w-full h-11 mb-2">
            {/* Logo: Bấm để ghim mở rộng hoặc bỏ ghim thu gọn */}
            <button
              type="button"
              onClick={togglePin}
              className="w-11 h-11 flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer shrink-0 p-0.5"
              title={
                isPinned
                  ? "Bỏ ghim (thu gọn khi rời chuột)"
                  : "Ghim mở rộng thanh điều hướng"
              }
              aria-label="Thanh điều hướng Admin"
            >
              <LogoIcon className="w-10 h-10" />
            </button>

            {/* Brand Title & Role Badge */}
            <div
              className={cn(
                "flex flex-col whitespace-nowrap overflow-hidden transition-all duration-300 ease-out",
                isExpanded
                  ? "opacity-100 max-w-[150px] translate-x-0 ml-2.5 pointer-events-auto delay-75"
                  : "opacity-0 max-w-0 -translate-x-2 ml-0 pointer-events-none"
              )}
            >
              <span className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight leading-snug truncate">
                Rakushu Admin
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/50 whitespace-nowrap shrink-0">
                  <ShieldCheck className="w-2.5 h-2.5" />
                  Quản trị viên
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

          {/* Section Label */}
          <div
            className={cn(
              "px-1 whitespace-nowrap overflow-hidden transition-all duration-300 ease-out",
              isExpanded
                ? "opacity-100 max-h-8 pt-3 pb-1 delay-75"
                : "opacity-0 max-h-0 pt-0 pb-0 pointer-events-none"
            )}
          >
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 tracking-wider uppercase">
              Quản trị hệ thống
            </span>
          </div>

          {/* Navigation List (Icon cố định, chữ trượt mở mượt mà) */}
          <nav className="w-full flex flex-col gap-1.5 mt-1">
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
                  <div className="w-11 h-11 flex items-center justify-center shrink-0 relative">
                    <Icon className="w-5 h-5 shrink-0" />
                  </div>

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
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer Area: Logout & Admin user preview */}
        <div className="w-full pt-4 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-col gap-2.5 pb-1">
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

          {/* Admin user preview */}
          <SidebarUserCard isExpanded={isExpanded} variant="admin" />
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
