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
} from "lucide-react";
import { cn } from "@/lib/utils";
import { LogoIcon } from "@/components/ui/logo";
import { authApi, clearAuthTokens } from "@/api";
import { clearStoredUserRole } from "@/lib/role-auth";

export function AdminSidebar() {
  const [isHovered, setIsHovered] = useState<boolean>(false);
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

  // Tự động mở rộng khi di chuột hoặc khi người dùng ghim (pin) mở
  const isExpanded = isPinned || isHovered;

  // Navigation items
  const navItems = [
    {
      id: "analytics",
      label: "Chỉ số & Doanh thu",
      shortLabel: "Doanh thu",
      href: "/admin",
      icon: BarChart3,
      isActive:
        pathname === "/admin" ||
        pathname.startsWith("/admin/analytics"),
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
          "fixed top-0 left-0 h-screen flex flex-col justify-between bg-[#0e161e] border-r border-slate-800/80 transition-[width,box-shadow] duration-300 ease-out z-50 overflow-hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden px-[18px] py-3.5",
          isExpanded
            ? "w-[272px] shadow-2xl shadow-black/80 ring-1 ring-slate-800/90 translate-x-0"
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
                  ? "opacity-100 max-w-[200px] translate-x-0 ml-2.5 pointer-events-auto delay-75"
                  : "opacity-0 max-w-0 -translate-x-2 ml-0 pointer-events-none"
              )}
            >
              <span className="text-base font-extrabold text-white tracking-tight leading-snug truncate">
                Rakushu Admin
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 whitespace-nowrap shrink-0">
                  <ShieldCheck className="w-2.5 h-2.5" />
                  Quản trị viên
                </span>
              </div>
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
            <span className="text-[11px] font-bold text-slate-400 tracking-wider uppercase">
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
                      ? "bg-[#5B8267] text-white shadow-md shadow-[#5B8267]/25"
                      : "text-slate-300 hover:text-white hover:bg-slate-800/60"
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
        <div className="w-full pt-4 border-t border-slate-800/80 flex flex-col gap-2.5 pb-1">
          <button
            type="button"
            onClick={async () => {
              try {
                await authApi.logout();
              } catch {}
              clearAuthTokens();
              clearStoredUserRole();
              window.location.href = "/login";
            }}
            className="flex items-center h-10 w-full rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-950/30 transition-colors overflow-hidden cursor-pointer"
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
          <div
            className={cn(
              "flex items-center rounded-2xl transition-all duration-300 ease-out overflow-hidden",
              isExpanded
                ? "p-2 bg-slate-900/60 border border-slate-800"
                : "p-0 bg-transparent border-transparent"
            )}
          >
            <div
              className="w-10 h-10 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-500 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-md ring-2 ring-slate-800/80 mx-0.5"
              title="Admin Portal (admin@rakushu.io)"
            >
              AD
            </div>

            <div
              className={cn(
                "flex flex-col min-w-0 whitespace-nowrap overflow-hidden transition-all duration-300 ease-out",
                isExpanded
                  ? "opacity-100 max-w-[160px] translate-x-0 ml-2.5 pointer-events-auto delay-75"
                  : "opacity-0 max-w-0 -translate-x-2 ml-0 pointer-events-none"
              )}
            >
              <p className="text-xs font-bold text-white truncate">Admin Portal</p>
              <p className="text-[11px] text-slate-400 truncate">admin@rakushu.io</p>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
