"use client";

import React, { useState } from "react";
import { ProfileHeader } from "@/components/profile/profile-header";
import { ProfileNavTabs, ProfileTabId } from "@/components/profile/profile-nav-tabs";
import { SavedVideosAndSeries } from "@/components/profile/saved-videos-and-series";
import { RecentlyWatchedVideos } from "@/components/profile/recently-watched-videos";
import { EditProfileModal } from "@/components/profile/edit-profile-modal";
import { AnalyticsLearningSession } from "@/components/profile/analytics-learning-session";
import {
  MOCK_USER_PROFILE,
  MOCK_RECENT_VIDEOS,
} from "@/services/profile-data";
import { UserProfile, JLPTLevel } from "@/types/profile";

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile>(MOCK_USER_PROFILE);
  const [recentVideos] = useState(MOCK_RECENT_VIDEOS);
  const [activeTab, setActiveTab] = useState<ProfileTabId>("profile");
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Show transient toast notification
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Update profile handler
  const handleUpdateProfile = (updatedData: Partial<UserProfile>) => {
    setProfile((prev) => ({
      ...prev,
      ...updatedData,
    }));
    triggerToast("Hồ sơ học viên đã được cập nhật thành công!");
  };

  // Update target level handler
  const handleUpdateTargetLevel = (newTarget: JLPTLevel) => {
    setProfile((prev) => ({
      ...prev,
      jlptTarget: newTarget,
    }));
    triggerToast(`Đã cập nhật mục tiêu trình độ: JLPT ${newTarget}!`);
  };

  return (
    <div className="w-full space-y-7 pb-12">
      {/* 1. Profile Header Banner */}
      <ProfileHeader
        profile={profile}
        onOpenEditModal={() => setIsEditModalOpen(true)}
      />

      {/* 2. Profile Navigation Tabs: Profile | Request | Video | Issue | Privacy */}
      <ProfileNavTabs
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {/* Tab Contents */}
      {activeTab === "profile" && (
        <>
          {/* Analytics & Learning Session: Bar Chart (N5 -> N1) */}
          <AnalyticsLearningSession
            profile={profile}
            onUpdateTargetLevel={handleUpdateTargetLevel}
          />

          {/* Saved Videos & Custom Learning Series */}
          <SavedVideosAndSeries onToast={triggerToast} />

          {/* Recently Watched Videos Section */}
          <RecentlyWatchedVideos
            videos={recentVideos}
            totalImmersionHours={profile.totalImmersionHours}
          />
        </>
      )}

      {activeTab === "video" && (
        <>
          {/* Saved Videos & Custom Learning Series */}
          <SavedVideosAndSeries onToast={triggerToast} />

          {/* Recently Watched Videos Section */}
          <RecentlyWatchedVideos
            videos={recentVideos}
            totalImmersionHours={profile.totalImmersionHours}
          />
        </>
      )}

      {activeTab === "request" && (
        <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
          <h3 className="text-base font-bold text-slate-800 dark:text-white">
            Khu vực Yêu cầu &amp; Đề xuất (Request)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Quản lý các yêu cầu bài học, đề xuất video và mục tiêu lộ trình tiếng Nhật cá nhân.
          </p>
        </div>
      )}

      {activeTab === "issue" && (
        <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
          <h3 className="text-base font-bold text-slate-800 dark:text-white">
            Trung tâm Báo cáo Sự cố &amp; Hỗ trợ (Issue)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Gửi phản hồi lỗi phát âm, phụ đề hoặc nhận trợ giúp từ đội ngũ hỗ trợ Rakushu.
          </p>
        </div>
      )}

      {activeTab === "privacy" && (
        <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
          <h3 className="text-base font-bold text-slate-800 dark:text-white">
            Bảo mật &amp; Quyền riêng tư (Privacy)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Cập nhật mật khẩu, email xác thực và cấu hình hiển thị hồ sơ cá nhân.
          </p>
        </div>
      )}

      {/* 4. Edit Profile Modal */}
      <EditProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        profile={profile}
        onSave={handleUpdateProfile}
      />

      {/* Transient Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl border border-slate-700 animate-in fade-in slide-in-from-bottom-2 duration-200 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
