"use client";

import React, { useState } from "react";
import {
  LayoutDashboard,
  Video,
  MessageSquare,
  Mic,
  Layers,
  CreditCard,
} from "lucide-react";
import { UserUploadedVideosTab } from "./user-uploaded-videos-tab";
import { UserConversationsTab } from "./user-conversations-tab";
import { UserShadowingMaterialsTab } from "./user-shadowing-materials-tab";
import { UserShadowingSessionsTab } from "./user-shadowing-sessions-tab";
import { UserSubscriptionHistoryTab } from "./user-subscription-history-tab";

export type AdminUserDetailTabKey =
  | "overview"
  | "videos"
  | "conversations"
  | "materials"
  | "sessions"
  | "subscriptions";

interface UserDetailTabsProps {
  userId: string;
  userName?: string;
  userEmail?: string;
  overviewContent: React.ReactNode;
}

const TAB_ITEMS: {
  id: AdminUserDetailTabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "overview", label: "Tổng quan & Hồ sơ", icon: LayoutDashboard },
  { id: "videos", label: "Video đã tải lên", icon: Video },
  { id: "conversations", label: "Hội thoại AI", icon: MessageSquare },
  { id: "materials", label: "Material đã tạo", icon: Layers },
  { id: "sessions", label: "Phiên Shadowing & Đánh giá", icon: Mic },
  { id: "subscriptions", label: "Subscription History", icon: CreditCard },
];

export function UserDetailTabs({
  userId,
  userName,
  userEmail,
  overviewContent,
}: UserDetailTabsProps) {
  const [activeTab, setActiveTab] =
    useState<AdminUserDetailTabKey>("overview");

  return (
    <div className="space-y-5">
      {/* Tab Navigation Bar */}
      <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-1.5 shadow-sm overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1 min-w-max">
          {TAB_ITEMS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? "bg-[#5B8267] text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800/60"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === "overview" && overviewContent}
      {activeTab === "videos" && (
        <UserUploadedVideosTab userId={userId} userName={userName} />
      )}
      {activeTab === "conversations" && (
        <UserConversationsTab userId={userId} userName={userName} />
      )}
      {activeTab === "materials" && (
        <UserShadowingMaterialsTab userId={userId} userName={userName} />
      )}
      {activeTab === "sessions" && (
        <UserShadowingSessionsTab userId={userId} userName={userName} />
      )}
      {activeTab === "subscriptions" && (
        <UserSubscriptionHistoryTab
          userId={userId}
          userName={userName}
          userEmail={userEmail}
        />
      )}
    </div>
  );
}
