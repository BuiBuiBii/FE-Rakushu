"use client";

import React from "react";
import { User, Send, Tv, AlertCircle, ShieldCheck } from "lucide-react";

export type ProfileTabId = "profile" | "request" | "video" | "issue" | "privacy";

interface TabItem {
  id: ProfileTabId;
  label: string;
  badge?: string;
  icon: React.ComponentType<{ className?: string }>;
}

const TABS: TabItem[] = [
  { id: "profile", label: "Profile", badge: "Hồ sơ", icon: User },
  { id: "request", label: "Request", badge: "Yêu cầu", icon: Send },
  { id: "video", label: "Video", badge: "Kho video", icon: Tv },
  { id: "issue", label: "Issue", badge: "Góp ý", icon: AlertCircle },
  { id: "privacy", label: "Privacy", badge: "Bảo mật", icon: ShieldCheck },
];

interface ProfileNavTabsProps {
  activeTab: ProfileTabId;
  onTabChange: (tab: ProfileTabId) => void;
}

export function ProfileNavTabs({ activeTab, onTabChange }: ProfileNavTabsProps) {
  return (
    <div className="w-full border-b border-slate-200 dark:border-slate-800">
      <div className="grid grid-cols-5 w-full">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`pb-3 pt-1 text-xs sm:text-sm font-medium transition-colors relative flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer w-full text-center ${
                isActive
                  ? "text-[#5B8267] font-semibold dark:text-[#7ba989]"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
              {tab.badge && (
                <span
                  className={`hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono font-medium rounded-full border transition-colors ${
                    isActive
                      ? "bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border-[#5B8267]/30"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#5B8267]" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
