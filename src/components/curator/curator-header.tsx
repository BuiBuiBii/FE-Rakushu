"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Layers, MessageSquareQuote, ShieldCheck, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { authApi, clearAuthTokens } from "@/api";
import { clearStoredUserRole } from "@/lib/role-auth";
import { LogoutConfirmDialog } from "@/components/auth/logout-confirm-dialog";

export function CuratorHeader() {
  const pathname = usePathname();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await authApi.logout();
    } catch {}
    clearAuthTokens();
    clearStoredUserRole();
    window.location.href = "/login";
  };

  const navLinks = [
    {
      href: "/curator/oov-queue",
      label: "Duyệt từ mới & Slang",
      subLabel: "OOV Queue",
      icon: Layers,
      badge: "18",
    },
    {
      href: "/curator/dictionary",
      label: "Kho từ điển",
      subLabel: "Knowledge Base",
      icon: BookOpen,
    },
    {
      href: "/curator/reports",
      label: "Báo cáo từ học viên",
      subLabel: "Learner Feedback",
      icon: MessageSquareQuote,
    },
  ];

  return (
    <header className="sticky top-0 z-30 w-full border-b border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-[#0e161e]/95 backdrop-blur-md transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Left: Branding & Role Badge */}
          <div className="flex items-center gap-4">
            <Link
              href="/curator/oov-queue"
              className="flex items-center gap-3 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B8267] rounded-xl"
            >
              <div className="w-10 h-10 rounded-xl bg-[#5B8267] flex items-center justify-center text-white text-lg font-bold shadow-sm shadow-[#5B8267]/25 transition-transform group-hover:scale-105">
                楽
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-slate-900 dark:text-white tracking-tight text-base">
                    Rakushu
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#5B8267]/15 text-[#5B8267] dark:bg-[#5B8267]/25 dark:text-[#7da78c] border border-[#5B8267]/20">
                    <ShieldCheck className="w-3 h-3" />
                    Linguistic Curator
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  Chốt chặn chất lượng ngôn ngữ & Tiếng lóng (Flow 4)
                </span>
              </div>
            </Link>
          </div>

          {/* Center: Navigation Tabs */}
          <nav className="hidden md:flex items-center gap-1.5" aria-label="Curator Navigation">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/curator/oov-queue"
                  ? pathname === "/curator/oov-queue" || pathname === "/curator"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all duration-150 min-h-[44px]",
                    isActive
                      ? "bg-[#5B8267] text-white shadow-sm shadow-[#5B8267]/20"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60"
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span
                      className={cn(
                        "ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none",
                        isActive
                          ? "bg-white/25 text-white"
                          : "bg-amber-100 dark:bg-amber-950/60 text-[#E8A33D] border border-amber-300/40 dark:border-amber-700/40"
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right: Exit to Learner App & Curator Avatar */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors min-h-[44px] cursor-pointer"
              title="Đăng xuất"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>

            <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />

            {/* Profile Pill */}
            <div className="flex items-center gap-2.5 pl-1 py-1">
              <div className="w-8 h-8 rounded-full bg-[#5B8267]/20 text-[#5B8267] dark:text-[#a3c4ad] font-bold text-xs flex items-center justify-center border border-[#5B8267]/30">
                TB
              </div>
              <div className="hidden lg:flex flex-col text-left">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-tight">
                  Trần Thị Bích
                </span>
                <span className="text-[10px] text-slate-400">JLPT N1 Specialist</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <LogoutConfirmDialog
        open={showLogoutConfirm}
        isLoggingOut={isLoggingOut}
        onCancel={() => setShowLogoutConfirm(false)}
        onConfirm={handleLogout}
      />
    </header>
  );
}
