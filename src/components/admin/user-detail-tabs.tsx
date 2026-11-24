"use client";

import React from "react";
import {
  LayoutDashboard,
  Video,
  MessageSquare,
  Layers,
  CreditCard,
} from "lucide-react";
import { UserUploadedVideosTab } from "./user-uploaded-videos-tab";
import { UserConversationsTab } from "./user-conversations-tab";
import { UserShadowingMaterialsTab } from "./user-shadowing-materials-tab";
import { UserSubscriptionHistoryTab } from "./user-subscription-history-tab";
import type { AdminBreadcrumbItem } from "./admin-breadcrumb";
import type { UserRole } from "@/types/admin";

export type AdminUserDetailTabKey =
  | "overview"
  | "videos"
  | "conversations"
  | "shadowing"
  | "subscriptions";

export const USER_DETAIL_TAB_LABELS: Record<AdminUserDetailTabKey, string> = {
  overview: "Tổng quan & Hồ sơ",
  videos: "Video đã tải lên",
  conversations: "Hội thoại AI",
  shadowing: "Lịch sử luyện nói & Học liệu",
  subscriptions: "Lịch sử gói đăng ký",
};

interface UserDetailTabsProps {
  userId: string;
  userName?: string;
  userEmail?: string;
  userRole?: UserRole;
  overviewContent: React.ReactNode;
  activeTab: AdminUserDetailTabKey | null;
  onSelectTab: (tab: AdminUserDetailTabKey) => void;
  onSubBreadcrumbChange?: (items: AdminBreadcrumbItem[]) => void;
  subResetSignal?: number;
}

const TAB_ITEMS: {
  id: AdminUserDetailTabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "overview", label: USER_DETAIL_TAB_LABELS.overview, icon: LayoutDashboard },
  { id: "videos", label: USER_DETAIL_TAB_LABELS.videos, icon: Video },
  { id: "conversations", label: USER_DETAIL_TAB_LABELS.conversations, icon: MessageSquare },
  { id: "shadowing", label: USER_DETAIL_TAB_LABELS.shadowing, icon: Layers },
  { id: "subscriptions", label: USER_DETAIL_TAB_LABELS.subscriptions, icon: CreditCard },
];

export function UserDetailTabs({
  userId,
  userName,
  userEmail,
  userRole,
  overviewContent,
  activeTab,
  onSelectTab,
  onSubBreadcrumbChange,
  subResetSignal,
}: UserDetailTabsProps) {
  const isCurator = userRole === "curator";
  const visibleTabs = isCurator
    ? TAB_ITEMS.filter((tab) => tab.id === "videos")
    : TAB_ITEMS;
  const resolvedTab: AdminUserDetailTabKey = isCurator
    ? "videos"
    : activeTab ?? "overview";

  return (
    <div className="space-y-5">
      {/* Hiển thị thanh chọn tab ở màn hình tổng quan (hoặc với curator chỉ có tab Video đã tải lên) */}
      {(activeTab === null || isCurator) && (
        <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-1.5 shadow-sm overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1 min-w-max">
            {visibleTabs.map((tab) => {
              const Icon = tab.icon;
              const isActiveTab = resolvedTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={isActiveTab ? "page" : undefined}
                  onClick={() => onSelectTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    isActiveTab
                      ? "bg-[#5B8267] text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-300 hover:text-white hover:bg-[#5B8267] dark:hover:bg-[#5B8267]"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Nội dung tab: mặc định hiển thị tổng quan; với curator chỉ hiển thị Video đã tải lên */}
      {resolvedTab === "overview" && overviewContent}
      {resolvedTab === "videos" && (
        <UserUploadedVideosTab userId={userId} userName={userName} />
      )}
      {resolvedTab === "conversations" && (
        <UserConversationsTab userId={userId} userName={userName} />
      )}
      {resolvedTab === "shadowing" && (
        <UserShadowingMaterialsTab
          userId={userId}
          userName={userName}
          onBreadcrumbChange={onSubBreadcrumbChange}
          resetNavigationSignal={subResetSignal}
        />
      )}
      {resolvedTab === "subscriptions" && (
        <UserSubscriptionHistoryTab
          userId={userId}
          userName={userName}
          userEmail={userEmail}
        />
      )}
    </div>
  );
}
