"use client";

import React, { useState } from "react";
import { ProfileHeader } from "@/components/profile/profile-header";
import { ProfileNavTabs, ProfileTabId } from "@/components/profile/profile-nav-tabs";
import { SavedVideosAndSeries } from "@/components/profile/saved-videos-and-series";
import { RecentlyWatchedVideos } from "@/components/profile/recently-watched-videos";
import { TargetLevelBarChart } from "@/components/profile/target-level-bar-chart";
import { DailyLearningSession } from "@/components/profile/daily-learning-session";
import { ContentCategoryInterests } from "@/components/profile/content-category-interests";
import { ProfilePrivacyTab } from "@/components/profile/profile-privacy-tab";
import { ProfileRequestTab } from "@/components/profile/profile-request-tab";
import {
  ProfileSectionSelector,
  ProfileSectionId,
} from "@/components/profile/profile-section-selector";
import {
  MOCK_USER_PROFILE,
  MOCK_RECENT_VIDEOS,
  AVATAR_OPTIONS,
} from "@/services/profile-data";
import { UserProfile, JLPTLevel } from "@/types/profile";

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile>(MOCK_USER_PROFILE);
  const [recentVideos] = useState(MOCK_RECENT_VIDEOS);
  const [activeTab, setActiveTab] = useState<ProfileTabId>("profile");
  
  // Trạng thái chọn mục thông tin muốn xem (Bấm tên mục để xem riêng)
  // Mặc định hiển thị Trình độ JLPT để trang gọn gàng, không bị quá tải thông tin
  const [activeSection, setActiveSection] = useState<ProfileSectionId>("level");

  // Trạng thái chỉnh sửa trực tiếp trên trang (mặc định: tĩnh hoàn toàn)
  const [isEditing, setIsEditing] = useState(false);
  const [draftProfile, setDraftProfile] = useState<UserProfile>(MOCK_USER_PROFILE);

  // Trạng thái mật khẩu tài khoản
  const [currentPassword, setCurrentPassword] = useState("Rakushu@2026#");
  const [draftPassword, setDraftPassword] = useState("");
  const [draftConfirmPassword, setDraftConfirmPassword] = useState("");

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Hiển thị thông báo toast
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Bắt đầu chỉnh sửa trực tiếp tại trang
  const handleStartEdit = () => {
    setDraftProfile({ ...profile });
    setDraftPassword("");
    setDraftConfirmPassword("");
    setIsEditing(true);
    // Nếu đang xem mục chỉ đọc như Daily hoặc Videos thì chuyển sang All hoặc Level để thấy các mục có thể sửa
    if (activeSection === "daily" || activeSection === "videos") {
      setActiveSection("all");
    }
    triggerToast("Đang ở chế độ chỉnh sửa hồ sơ trực tiếp!");
  };

  // Hủy bỏ thay đổi và quay lại trạng thái tĩnh
  const handleCancelEdit = () => {
    setDraftProfile({ ...profile });
    setDraftPassword("");
    setDraftConfirmPassword("");
    setIsEditing(false);
    triggerToast("Đã hủy bỏ các thay đổi.");
  };

  // Lưu các thay đổi trực tiếp trên trang
  const handleSaveEdit = () => {
    if (draftPassword && draftPassword !== draftConfirmPassword) {
      triggerToast("Mật khẩu xác nhận không khớp! Vui lòng kiểm tra lại.");
      return;
    }
    if (draftPassword && draftPassword === draftConfirmPassword) {
      setCurrentPassword(draftPassword);
      setDraftPassword("");
      setDraftConfirmPassword("");
      triggerToast("Đã đổi mật khẩu mới và cập nhật hồ sơ thành công!");
    } else {
      triggerToast("Hồ sơ học viên đã được lưu và cập nhật thành công!");
    }
    setProfile({ ...draftProfile });
    setIsEditing(false);
  };

  // Đổi avatar trực tiếp bằng cách luân chuyển qua các avatar mẫu có sẵn
  const handleCycleAvatar = () => {
    const currentIdx = AVATAR_OPTIONS.indexOf(draftProfile.avatar);
    const nextIdx = (currentIdx + 1) % AVATAR_OPTIONS.length;
    const nextAvatar = AVATAR_OPTIONS[nextIdx];
    setDraftProfile((prev) => ({
      ...prev,
      avatar: nextAvatar,
    }));
    triggerToast("Đã đổi ảnh đại diện mới!");
  };

  // Cập nhật tên trong draft
  const handleDraftNameChange = (name: string) => {
    setDraftProfile((prev) => ({ ...prev, name }));
  };

  // Cập nhật bio trong draft
  const handleDraftBioChange = (bio: string) => {
    setDraftProfile((prev) => ({ ...prev, bio }));
  };

  // Cập nhật trình độ JLPT trực tiếp
  const handleUpdateCurrentLevel = (newLevel: JLPTLevel) => {
    if (isEditing) {
      setDraftProfile((prev) => ({
        ...prev,
        currentLevel: newLevel,
        jlptTarget: newLevel,
      }));
      triggerToast(`Đã chọn trình độ: JLPT ${newLevel}! Nhấn "Lưu thay đổi" để hoàn tất.`);
    } else {
      setProfile((prev) => ({
        ...prev,
        currentLevel: newLevel,
        jlptTarget: newLevel,
      }));
      triggerToast(`Đã cập nhật trình độ hiện tại: JLPT ${newLevel}!`);
    }
  };

  // Toggle sở thích nội dung trực tiếp
  const handleToggleInterest = (interestId: string) => {
    const currentInterests = draftProfile.interests || [];
    let updated: string[];
    if (currentInterests.includes(interestId)) {
      if (currentInterests.length <= 1) {
        triggerToast("Vui lòng giữ ít nhất 1 thể loại yêu thích!");
        return;
      }
      updated = currentInterests.filter((id) => id !== interestId);
    } else {
      updated = [...currentInterests, interestId];
    }

    setDraftProfile((prev) => ({
      ...prev,
      interests: updated,
    }));
  };

  return (
    <div className="w-full space-y-7 pb-12">
      {/* 1. Profile Header Banner: hiển thị tĩnh ban đầu, sửa trực tiếp khi ấn Chỉnh sửa */}
      <ProfileHeader
        profile={profile}
        isEditing={isEditing}
        draftName={draftProfile.name}
        draftBio={draftProfile.bio}
        draftAvatar={draftProfile.avatar}
        onDraftNameChange={handleDraftNameChange}
        onDraftBioChange={handleDraftBioChange}
        onAvatarChange={handleCycleAvatar}
        onStartEdit={handleStartEdit}
        onSaveEdit={handleSaveEdit}
        onCancelEdit={handleCancelEdit}
      />

      {/* 2. Profile Navigation Tabs: Profile | Request | Video | Issue | Privacy */}
      <ProfileNavTabs
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {/* 3. Tab Contents */}
      {activeTab === "profile" && (
        <div className="space-y-6">
          {/* Thanh chọn mục thông tin: Bấm vào tên thông tin để hiển thị riêng mục đó */}
          <ProfileSectionSelector
            activeSection={activeSection}
            onSectionChange={setActiveSection}
            isEditing={isEditing}
          />

          {/* Mục 1: Trình độ hiện tại JLPT (N5 → N1) - Có Animation dâng cột */}
          {(activeSection === "all" || activeSection === "level") && (
            <TargetLevelBarChart
              currentLevel={isEditing ? draftProfile.currentLevel : profile.currentLevel}
              isEditing={isEditing}
              onSelectCurrentLevel={handleUpdateCurrentLevel}
            />
          )}

          {/* Mục 2: Phiên học hôm nay (Daily Session) - Có Animation xoay và nở vòng tròn Pie Chart */}
          {(activeSection === "all" || activeSection === "daily") && (
            <DailyLearningSession />
          )}

          {/* Mục 3: Sở thích nội dung (#1, #2, #3 hoặc chỉnh sửa thể loại) */}
          {(activeSection === "all" || activeSection === "interests") && (
            <ContentCategoryInterests
              isEditing={isEditing}
              selectedInterestIds={isEditing ? draftProfile.interests : profile.interests}
              onToggleInterest={handleToggleInterest}
            />
          )}

          {/* Mục 4: Video đã xem gần đây (Recently Watched) */}
          {(activeSection === "all" || activeSection === "videos") && (
            <RecentlyWatchedVideos
              videos={recentVideos}
              totalImmersionHours={profile.totalImmersionHours}
            />
          )}
        </div>
      )}

      {activeTab === "video" && (
        <>
          {/* Saved Videos & Custom Learning Series */}
          <SavedVideosAndSeries onToast={triggerToast} isEditing={isEditing} />

          {/* Recently Watched Videos Section */}
          <RecentlyWatchedVideos
            videos={recentVideos}
            totalImmersionHours={profile.totalImmersionHours}
          />
        </>
      )}

      {activeTab === "request" && (
        <ProfileRequestTab onToast={triggerToast} />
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
        <ProfilePrivacyTab
          profile={profile}
          isEditing={isEditing}
          currentPassword={currentPassword}
          draftPassword={draftPassword}
          draftConfirmPassword={draftConfirmPassword}
          onDraftPasswordChange={setDraftPassword}
          onDraftConfirmPasswordChange={setDraftConfirmPassword}
          onToast={triggerToast}
        />
      )}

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
