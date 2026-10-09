"use client";

import React from "react";
import Link from "next/link";
import { Bell } from "lucide-react";

interface HeaderSearchProps {
  onSearch?: (query: string) => void;
}

export function HeaderSearch({ onSearch }: HeaderSearchProps) {
  return (
    <header className="w-full flex items-center justify-end gap-4 py-3">
      {/* Right Actions: Notification + User Account Pill */}
      <div className="flex items-center gap-3">
        <button
          aria-label="Notifications"
          className="relative p-2.5 rounded-full bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 transition-colors shadow-sm cursor-pointer"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white"></span>
        </button>

        <Link
          href="/profile"
          className="flex items-center gap-3 pl-3 py-1.5 pr-2 rounded-full bg-white hover:bg-slate-50 border border-slate-200 shadow-sm cursor-pointer transition-all hover:border-[#5B8267]/50 active:scale-98"
          title="Trang cá nhân & thống kê"
        >
          <div className="text-right leading-tight">
            <p className="text-xs font-bold text-slate-800">User Account</p>
            <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              N3 LEARNER
            </p>
          </div>
          <div className="w-8 h-8 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center text-emerald-800 text-xs font-bold overflow-hidden">
            <span className="text-sm">👤</span>
          </div>
        </Link>
      </div>
    </header>
  );
}