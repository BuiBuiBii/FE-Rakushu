"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Users,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  ArrowLeft,
  UserCheck,
  CreditCard,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function AdminSidebar() {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const pathname = usePathname();

  // Navigation items strictly limited to the user's requested features
  const navItems = [
    {
      id: "account-status",
      label: "Quản lý trạng thái tài khoản",
      shortLabel: "Tài khoản",
      href: "/admin",
      icon: Users,
      isActive: pathname === "/admin" || pathname.startsWith("/admin/users") || pathname.startsWith("/admin/accounts"),
    },
    {
      id: "subscriptions",
      label: "Gói đăng ký & Bảng giá",
      shortLabel: "Bảng giá",
      href: "/admin/subscriptions",
      icon: CreditCard,
      isActive: pathname.startsWith("/admin/subscriptions"),
    },
  ];

  return (
    <aside
      className={cn(
        "h-screen sticky top-0 flex flex-col justify-between shrink-0 bg-[#0e161e] border-r border-slate-800/80 transition-all duration-300 z-40 select-none overflow-y-auto no-scrollbar",
        isCollapsed ? "w-20 px-2 py-4" : "w-[272px] p-3.5"
      )}
    >
      <div className="flex flex-col space-y-5">
        {/* Header (Logo + Admin Badge + Collapse Toggle) */}
        <div className="flex items-center justify-between px-1 py-1">
          {isCollapsed ? (
            <div className="w-full flex flex-col items-center gap-2">
              <div className="w-10 h-10 rounded-2xl bg-[#5B8267] flex items-center justify-center text-white text-lg font-bold shadow-md shadow-[#5B8267]/20">
                楽
              </div>
              <button
                onClick={() => setIsCollapsed(false)}
                aria-label="Mở rộng thanh điều hướng"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
                title="Mở rộng"
              >
                <PanelLeftOpen className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#5B8267] flex items-center justify-center text-white text-lg font-bold shadow-md shadow-[#5B8267]/20">
                  楽
                </div>
                <div className="flex flex-col">
                  <span className="text-base font-extrabold text-white tracking-tight leading-snug">
                    Rakushu Admin
                  </span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      Quản trị viên
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setIsCollapsed(true)}
                aria-label="Thu gọn thanh điều hướng"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
                title="Thu gọn"
              >
                <PanelLeftClose className="w-5 h-5" />
              </button>
            </>
          )}
        </div>

        {/* Section Label */}
        {!isCollapsed && (
          <div className="px-2 pt-2">
            <span className="text-[11px] font-bold text-slate-400 tracking-wider uppercase">
              Quản trị hệ thống
            </span>
          </div>
        )}

        {/* Navigation List */}
        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.id}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-all duration-200",
                  item.isActive
                    ? "bg-[#5B8267] text-white shadow-lg shadow-[#5B8267]/25 font-semibold"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/60"
                )}
                title={isCollapsed ? item.label : undefined}
              >
                <div className="shrink-0 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                {!isCollapsed && (
                  <span className="truncate">{item.label}</span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer Area: Admin Info & Return to learner app */}
      <div className="space-y-3 pt-4 border-t border-slate-800/80">
        {/* Return to main app button */}
        <Link
          href="/video_library"
          className={cn(
            "flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors",
            isCollapsed ? "justify-center" : ""
          )}
          title="Quay về giao diện người dùng"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          {!isCollapsed && <span>Về giao diện học viên</span>}
        </Link>

        {/* Admin user preview */}
        <div
          className={cn(
            "flex items-center gap-3 p-2.5 rounded-xl bg-slate-900/60 border border-slate-800",
            isCollapsed ? "justify-center p-2" : ""
          )}
        >
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-500 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm">
            AD
          </div>
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate">Admin Portal</p>
              <p className="text-[11px] text-slate-400 truncate">admin@rakushu.io</p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

