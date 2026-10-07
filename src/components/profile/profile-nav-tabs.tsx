"use client";

import React from "react";
import { User, Send, Tv, AlertCircle, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export type ProfileTabId = "profile" | "request" | "video" | "issue" | "privacy";

interface TabItem {
  id: ProfileTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const TABS: TabItem[] = [
  { id: "profile", label: "Profile", icon: User },
  { id: "request", label: "Request", icon: Send },
  { id: "video", label: "Video", icon: Tv },
  { id: "issue", label: "Issue", icon: AlertCircle },
  { id: "privacy", label: "Privacy", icon: ShieldCheck },
];

interface ProfileNavTabsProps {
  activeTab: ProfileTabId;
  onTabChange: (tab: ProfileTabId) => void;
}

export function ProfileNavTabs({ activeTab, onTabChange }: ProfileNavTabsProps) {
  return (
    <div className="w-full bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-700 rounded-2xl shadow-xs overflow-hidden">
      <div className="grid grid-cols-5 divide-x-2 divide-slate-300 dark:divide-slate-700">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "w-full py-3 sm:py-3.5 px-2 sm:px-4 flex items-center justify-center gap-1.5 sm:gap-2.5 text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer text-center",
                isActive
                  ? "bg-[#5B8267] text-white shadow-inner font-extrabold"
                  : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              <Icon
                className={cn(
                  "w-4 h-4 shrink-0 transition-transform",
                  isActive ? "text-white scale-110" : "text-slate-400"
                )}
              />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
