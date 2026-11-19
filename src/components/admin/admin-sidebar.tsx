"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Users,
  PanelLeftClose,
  PanelLeftOpen,
  ArrowLeft,
  CreditCard,
  BarChart3,
  Activity,
  Receipt,
  LogOut,
  Workflow,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { LogoIcon } from "@/components/ui/logo";
import { authApi, clearAuthTokens } from "@/api";
import { clearStoredUserRole } from "@/lib/role-auth";

export function AdminSidebar() {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const pathname = usePathname();

  // Navigation items strictly limited to the user's requested features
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
      label: "Sức khỏe hệ thống & Logs",
      shortLabel: "Hệ thống",
      href: "/admin/system",
      icon: Activity,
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
    <aside
      className={cn(
        "h-screen sticky top-0 flex flex-col justify-between shrink-0 bg-[#0e161e] border-r border-slate-800/80 transition-all duration-300 z-40 select-none overflow-y-auto no-scrollbar",
        isCollapsed ? "w-20 px-3 py-5 items-center" : "w-[272px] p-4"
      )}
    >
      <div className="flex flex-col w-full">
        {/* Header (Logo + Admin Badge + Collapse Toggle) */}
        {isCollapsed ? (
          <div className="flex flex-col items-center gap-3 w-full">
            {/* Centered Logo */}
            <div className="w-11 h-11 flex items-center justify-center shrink-0 p-0.5">
              <LogoIcon className="w-10 h-10" />
            </div>
            {/* Centered Expand Button */}
            <button
              onClick={() => setIsCollapsed(false)}
              aria-label="Mở rộng thanh điều hướng"
              className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
              title="Mở rộng thanh điều hướng"
            >
              <PanelLeftOpen className="w-5 h-5" />
            </button>
            {/* Divider */}
            <div className="w-8 h-[1px] bg-slate-800/80 my-1" />
          </div>
        ) : (
          <div className="flex items-center justify-between pb-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 flex items-center justify-center shrink-0 p-0.5">
                <LogoIcon className="w-10 h-10" />
              </div>
              <div className="flex flex-col">
                <span className="text-base font-extrabold text-white tracking-tight leading-snug">
                  Rakushu Admin
                </span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
                    Quản trị viên
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setIsCollapsed(true)}
              aria-label="Thu gọn thanh điều hướng"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
              title="Thu gọn"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Section Label (Only in expanded mode) */}
        {!isCollapsed && (
          <div className="px-1 pt-4 pb-2">
            <span className="text-[11px] font-bold text-slate-400 tracking-wider uppercase">
              Quản trị hệ thống
            </span>
          </div>
        )}

        {/* Navigation List */}
        <nav className={cn("w-full flex flex-col", isCollapsed ? "gap-2.5 items-center mt-2" : "gap-1.5")}>
          {navItems.map((item) => {
            const Icon = item.icon;

            if (isCollapsed) {
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className={cn(
                    "group relative flex items-center justify-center w-11 h-11 rounded-2xl transition-all duration-200 mx-auto",
                    item.isActive
                      ? "bg-[#5B8267] text-white shadow-md shadow-[#5B8267]/30 ring-2 ring-[#5B8267]/30"
                      : "text-slate-400 hover:text-white hover:bg-slate-800/70"
                  )}
                  title={item.label}
                >
                  <Icon className="w-5 h-5 shrink-0" />

                  {/* Tooltip on hover */}
                  <div className="absolute left-full ml-3 px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-xl shadow-xl border border-slate-700/80 opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap">
                    {item.label}
                  </div>
                </Link>
              );
            }

            return (
              <Link
                key={item.id}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200",
                  item.isActive
                    ? "bg-[#5B8267] text-white shadow-md shadow-[#5B8267]/25"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/60"
                )}
              >
                <div className="shrink-0 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer Area: Admin Info & Return to learner app */}
      <div className={cn("w-full pt-4 border-t border-slate-800/80 flex flex-col", isCollapsed ? "items-center gap-3" : "gap-3")}>
        {/* Đăng xuất khỏi phân hệ Admin */}
        {isCollapsed ? (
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
            className="group relative flex items-center justify-center w-11 h-11 rounded-2xl text-slate-400 hover:text-red-400 hover:bg-red-950/30 transition-colors mx-auto cursor-pointer"
            title="Đăng xuất"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <div className="absolute left-full ml-3 px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-xl shadow-xl border border-slate-700/80 opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap">
              Đăng xuất
            </div>
          </button>
        ) : (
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
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-red-400 hover:bg-red-950/30 transition-colors cursor-pointer w-full text-left"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Đăng xuất</span>
          </button>
        )}

        {/* Admin user preview */}
        {isCollapsed ? (
          <div
            className="w-10 h-10 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-500 text-white font-bold text-xs flex items-center justify-center shadow-md ring-2 ring-slate-800/80 mx-auto"
            title="Admin Portal (admin@rakushu.io)"
          >
            AD
          </div>
        ) : (
          <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-slate-900/60 border border-slate-800">
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-500 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm">
              AD
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate">Admin Portal</p>
              <p className="text-[11px] text-slate-400 truncate">admin@rakushu.io</p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
