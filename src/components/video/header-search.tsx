"use client";

import React from "react";
import Link from "next/link";
import { Bell } from "lucide-react";

interface HeaderSearchProps {
  onSearch?: (query: string) => void;
  userName?: string;
  userLevel?: string;
  avatarUrl?: string;
  isLoading?: boolean;
}

export function HeaderSearch({
  onSearch,
  userName,
  userLevel = "N5",
  avatarUrl,
  isLoading,
}: HeaderSearchProps) {
  const isSkeleton = isLoading || !userName;

  return (
    <header className="w-full flex items-center justify-between gap-4 py-2 sm:py-3 font-sans">
      {/* Bên trái: Lời chào người dùng hoặc Skeleton */}
      <div className="flex items-center gap-2">
        {isSkeleton ? (
          <div className="flex items-center gap-2 py-1 animate-pulse">
            <div className="h-7 sm:h-8 w-44 sm:w-60 bg-slate-200 dark:bg-slate-800 rounded-xl" />
          </div>
        ) : (
          <h1 className="text-xl sm:text-2xl font-black text-[#2D3436] dark:text-neutral-100 tracking-tight flex items-center gap-2">
            <span>
              Chào bạn{" "}
              <span className="text-[#5B8267] dark:text-[#7da78c]">
                {userName}
              </span>
            </span>
          </h1>
        )}
      </div>

      {/* Bên phải: Nút thông báo + Profile User Account Pill */}
      <div className="flex items-center gap-3">
        <button
          aria-label="Notifications"
          className="relative p-2.5 rounded-full bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 transition-colors shadow-xs cursor-pointer"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-800"></span>
        </button>

        {isSkeleton ? (
          <div className="flex items-center gap-3 pl-3 py-1.5 pr-2 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs animate-pulse">
            <div className="space-y-1.5 text-right">
              <div className="h-3 w-16 sm:w-20 bg-slate-200 dark:bg-slate-700 rounded" />
              <div className="h-2 w-10 bg-slate-200 dark:bg-slate-700 rounded ml-auto" />
            </div>
            <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 shrink-0" />
          </div>
        ) : (
          <Link
            href="/profile"
            className="flex items-center gap-3 pl-3 py-1.5 pr-2 rounded-full bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 shadow-xs cursor-pointer transition-all hover:border-[#5B8267]/50 active:scale-98"
            title="Trang cá nhân & thống kê"
          >
            <div className="text-right leading-tight max-w-[150px]">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                {userName}
              </p>
              <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                {userLevel ? `${userLevel} LEARNER` : "LEARNER"}
              </p>
            </div>
            <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-800 flex items-center justify-center text-emerald-800 dark:text-emerald-300 text-xs font-bold overflow-hidden shrink-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={userName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-sm">👤</span>
              )}
            </div>
          </Link>
        )}
      </div>
    </header>
  );
}