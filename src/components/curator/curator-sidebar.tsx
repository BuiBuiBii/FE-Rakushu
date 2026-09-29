"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Layers,
  BookOpen,
  MessageSquareQuote,
  PanelLeftClose,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function CuratorSidebar() {
  // Mặc định thu gọn để tối ưu không gian hiển thị thẻ từ vựng
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isPinned, setIsPinned] = useState<boolean>(false);
  const pathname = usePathname();

  // Khi hover hoặc khi người dùng chủ động ghim (pin) mở
  const isExpanded = isPinned || isHovered;

  const navItems = [
    {
      id: "oov-queue",
      label: "Duyệt từ mới & Slang",
      shortLabel: "Duyệt từ",
      href: "/curator/oov-queue",
      icon: Layers,
      badge: "18",
      isActive:
        pathname === "/curator" ||
        pathname === "/curator/oov-queue" ||
        pathname.startsWith("/curator/oov-queue"),
    },
    {
      id: "dictionary",
      label: "Kho từ điển bổ sung",
      shortLabel: "Từ điển",
      href: "/curator/dictionary",
      icon: BookOpen,
      isActive: pathname.startsWith("/curator/dictionary"),
    },
    {
      id: "reports",
      label: "Báo cáo từ học viên",
      shortLabel: "Báo cáo",
      href: "/curator/reports",
      icon: MessageSquareQuote,
      isActive: pathname.startsWith("/curator/reports"),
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
        className={cn(
          "fixed top-0 left-0 h-screen flex flex-col justify-between bg-white dark:bg-[#0e161e] border-r border-slate-200/90 dark:border-slate-800/80 transition-all duration-300 z-50 overflow-y-auto overflow-x-hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden",
          isExpanded
            ? "w-[272px] p-4 shadow-xl shadow-slate-300/40 dark:shadow-2xl dark:shadow-black/80 ring-1 ring-slate-200/80 dark:ring-slate-800/90 translate-x-0"
            : "w-20 px-3 pt-5 pb-6 items-center shadow-none -translate-x-full md:translate-x-0"
        )}
      >
        <div className="flex flex-col w-full">
          {/* Header: Logo + Role Badge + Collapse/Pin Toggle */}
          {!isExpanded ? (
            <div className="flex flex-col items-center w-full mb-3">
              {/* Centered Logo: Bấm trực tiếp để ghim / mở rộng */}
              <button
                type="button"
                onClick={() => setIsPinned(true)}
                className="w-11 h-11 rounded-2xl bg-[#5B8267] flex items-center justify-center text-white text-xl font-bold shadow-md shadow-[#5B8267]/25 hover:scale-105 active:scale-95 transition-transform cursor-pointer"
                title="Bấm để mở rộng & ghim thanh điều hướng"
                aria-label="Mở rộng thanh điều hướng"
              >
                楽
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between pb-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#5B8267] flex items-center justify-center text-white text-xl font-bold shadow-md shadow-[#5B8267]/25 shrink-0">
                  楽
                </div>
                <div className="flex flex-col">
                  <span className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight leading-snug">
                    Rakushu Curator
                  </span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#5B8267]/15 dark:bg-[#5B8267]/20 text-[#3d654a] dark:text-[#7da78c] border border-[#5B8267]/25 dark:border-[#5B8267]/30">
                      <ShieldCheck className="w-2.5 h-2.5" />
                      Chuyên viên ngôn ngữ
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  setIsPinned(false);
                  setIsHovered(false);
                }}
                aria-label="Thu gọn thanh điều hướng"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
                title="Thu gọn"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Section Label (Chỉ hiện khi mở rộng) */}
          {isExpanded && (
            <div className="px-1 pt-4 pb-2">
              <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 tracking-wider uppercase">
                Kiểm định ngôn ngữ (Flow 4)
              </span>
            </div>
          )}

          {/* Navigation List */}
          <nav
            className={cn(
              "w-full flex flex-col",
              !isExpanded ? "gap-2.5 items-center mt-1" : "gap-1.5"
            )}
          >
            {navItems.map((item) => {
              const Icon = item.icon;

              if (!isExpanded) {
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className={cn(
                      "group relative flex items-center justify-center w-11 h-11 rounded-2xl transition-all duration-200 mx-auto",
                      item.isActive
                        ? "bg-[#5B8267] text-white shadow-md shadow-[#5B8267]/30 ring-2 ring-[#5B8267]/30"
                        : "text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800/70"
                    )}
                    title={item.label}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    {item.badge && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#E8A33D] text-[9px] font-bold text-slate-900 flex items-center justify-center ring-2 ring-white dark:ring-[#0e161e]">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              }

              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className={cn(
                    "flex items-center justify-between px-3.5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200",
                    item.isActive
                      ? "bg-[#5B8267] text-white shadow-md shadow-[#5B8267]/25"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/60"
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className="w-5 h-5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-full text-[10px] font-bold",
                        item.isActive
                          ? "bg-white/20 text-white"
                          : "bg-amber-500/10 text-amber-700 border border-amber-500/25 dark:bg-amber-500/15 dark:text-[#E8A33D] dark:border-amber-500/25"
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer Area: Curator Info & Return to learner app */}
        <div
          className={cn(
            "w-full pt-4 border-t border-slate-200 dark:border-slate-800/80 flex flex-col",
            !isExpanded ? "items-center gap-3 pb-1" : "gap-3"
          )}
        >
          {/* Return to main app button */}
          {!isExpanded ? (
            <Link
              href="/video_library"
              className="group relative flex items-center justify-center w-11 h-11 rounded-2xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800/70 transition-colors mx-auto"
              title="Về giao diện học viên"
            >
              <ArrowLeft className="w-5 h-5 shrink-0" />
            </Link>
          ) : (
            <Link
              href="/video_library"
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800/60 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Về giao diện học viên</span>
            </Link>
          )}

          {/* Curator user preview */}
          {!isExpanded ? (
            <div
              className="w-10 h-10 rounded-full bg-[#5B8267]/15 text-[#3d654a] dark:bg-[#5B8267]/25 dark:text-[#7da78c] font-bold text-xs flex items-center justify-center shadow-sm ring-2 ring-slate-200 dark:ring-slate-800/80 mx-auto"
              title="Trần Thị Bích (bich.tran@example.com)"
            >
              TB
            </div>
          ) : (
            <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <div className="w-9 h-9 rounded-full bg-[#5B8267]/15 text-[#3d654a] dark:bg-[#5B8267]/25 dark:text-[#7da78c] font-bold text-xs flex items-center justify-center shrink-0 border border-[#5B8267]/25 dark:border-[#5B8267]/30">
                TB
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-800 dark:text-white truncate">Trần Thị Bích</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">JLPT N1 Specialist</p>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
