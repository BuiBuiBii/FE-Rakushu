"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Search, Bell } from "lucide-react";

interface HeaderSearchProps {
  onSearch?: (query: string) => void;
}

export function HeaderSearch({ onSearch }: HeaderSearchProps) {
  const [query, setQuery] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
    onSearch?.(e.target.value);
  };

  return (
    <header className="w-full flex items-center justify-between gap-4 py-4">
      {/* Pill Search Bar */}
      <div className="relative flex-1 max-w-xl">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
          <Search className="w-4 h-4" />
        </div>
        <input
          type="text"
          value={query}
          onChange={handleChange}
          placeholder="Search immersive videos..."
          className="w-full pl-11 pr-4 py-2.5 rounded-full bg-slate-100/90 hover:bg-slate-100 focus:bg-white text-sm text-slate-800 placeholder-slate-400 border border-slate-200 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all shadow-sm"
        />
      </div>

      {/* Right Actions: Notification + User Account Pill */}
      <div className="flex items-center gap-3">
        <button
          aria-label="Notifications"
          className="relative p-2.5 rounded-full bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 transition-colors shadow-sm"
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

