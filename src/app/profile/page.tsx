"use client";

import React, { useState, useEffect } from "react";
import { ProfileHeader } from "@/components/profile/profile-header";
import { ProfileNavTabs, ProfileTabId } from "@/components/profile/profile-nav-tabs";
import { RecentlyWatchedVideos } from "@/components/profile/recently-watched-videos";
import { TargetLevelBarChart } from "@/components/profile/target-level-bar-chart";
import { ContentCategoryInterests } from "@/components/profile/content-category-interests";
import { ProfilePrivacyTab } from "@/components/profile/profile-privacy-tab";
import { ProfileSubscriptionTab } from "@/components/profile/profile-subscription-tab";
import {
  MOCK_RECENT_VIDEOS,
  AVATAR_OPTIONS,
} from "@/services/profile-data";
import { UserProfile, JLPTLevel, LearnerProfileResponse, CreateProfileRequest } from "@/types/profile";
import { SubscriptionItem } from "@/types/subscription-api";
import { profileApi, subscriptionApi, storageApi } from "@/api";
import { getApiErrorMessage } from "@/lib/api-error";
import { EditProfileModal } from "@/components/profile/edit-profile-modal";
import { Loader2 } from "lucide-react";

const INITIAL_EMPTY_PROFILE: UserProfile = {
  name: "",
  avatar: AVATAR_OPTIONS[0],
  bio: "",
  currentLevel: "N5",
  jlptTarget: "N5",
  streakDays: 0,
  rankBadge: "Thành viên mới",
  totalImmersionHours: 0,
  totalVocabLearned: 0,
  totalShadowingCount: 0,
  email: "",
  joinedDate: "Mới tham gia",
  interests: ["ENTERTAINMENT", "LEARNING"],
  subscriptionPlan: "Tài khoản Tiêu chuẩn",
  dailyLearningMinutes: 20,
  sessionDurationMinutes: 10,
};

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile>(INITIAL_EMPTY_PROFILE);
  const [draftProfile, setDraftProfile] = useState<UserProfile>(INITIAL_EMPTY_PROFILE);
  const [recentVideos] = useState(MOCK_RECENT_VIDEOS);
  const [activeTab, setActiveTab] = useState<ProfileTabId>("profile");
  const [activeSubscription, setActiveSubscription] = useState<SubscriptionItem | null>(null);

  // Trạng thái nạp dữ liệu thật & lưu thay đổi
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [selectedAvatarFile, setSelectedAvatarFile] = useState<File | null>(null);

  // Trạng thái chỉnh sửa trực tiếp trên trang (mặc định: tĩnh hoàn toàn)
  const [isEditing, setIsEditing] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Trạng thái mật khẩu tài khoản (hiển thị che giấu bảo mật)
  const [currentPassword] = useState("••••••••••••");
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

  // Nạp dữ liệu hồ sơ thực tế & gói đăng ký từ Backend API
  useEffect(() => {
    let isMounted = true;
    subscriptionApi
      .getActiveSubscription()
      .then((sub) => {
        if (isMounted) setActiveSubscription(sub);
      })
      .catch((err) => console.error("Lỗi khi tải gói đăng ký cá nhân:", err));

    const fetchRealProfile = async () => {
      try {
        setIsLoading(true);
        const data = await profileApi.getProfile<LearnerProfileResponse>();
        if (!isMounted || !data) return;

        // Trích xuất danh sách mã hoặc ID sở thích thực tế từ backend
        const realInterests =
          data.profile?.interests && data.profile.interests.length > 0
            ? data.profile.interests
              .map((item: any) =>
                item.content?.code ||
                item.content?.slug ||
                item.content?.id ||
                item.contentCategory?.code ||
                item.contentCategory?.slug ||
                item.contentCategory?.id ||
                item.category?.code ||
                item.contentCategoryId ||
                item.categoryCode ||
                item.code ||
                item.id ||
                ""
              )
              .filter(Boolean)
            : ["ENTERTAINMENT", "LEARNING"];

        const realLevel = (data.profile?.level?.code as JLPTLevel) || "N5";

        // Tự động dọn dẹp blob URL tạm hoặc data URL không hợp lệ còn lưu trong localStorage
        let storedCustomAvatar: string | null = null;
        if (typeof window !== "undefined") {
          const raw = localStorage.getItem("rakushu_custom_avatar");
          if (raw && (raw.startsWith("blob:") || raw.startsWith("data:"))) {
            localStorage.removeItem("rakushu_custom_avatar");
          } else {
            storedCustomAvatar = raw;
          }
        }

        const realProfile: UserProfile = {
          name: data.fullName || "Học viên Rakushu",
          email: data.email || "",
          // Ưu tiên ảnh đại diện thực tế từ backend database (data.profile?.avatar), tránh dùng blob URL tạm bị lỗi khi reload
          avatar: data.profile?.avatar || storedCustomAvatar || AVATAR_OPTIONS[0],
          bio:
            (data.profile?.bio as string) ||
            (data.profile?.dailyLearningMinutes
              ? `Mục tiêu: Học ${data.profile.dailyLearningMinutes} phút mỗi ngày. Chăm chỉ luyện nghe & Shadowing! 🌸`
              : "Học viên tiếng Nhật cùng nền tảng Rakushu."),
          currentLevel: realLevel,
          jlptTarget: realLevel,
          streakDays: (data.profile?.streakDays as number) || 1,
          rankBadge: (data.profile?.rankBadge as string) || "Thành viên mới",
          totalImmersionHours:
            (data.profile?.totalImmersionHours as number) ||
            Math.round((data.profile?.dailyLearningMinutes || 20) / 60),
          totalVocabLearned: (data.profile?.totalVocabLearned as number) || 0,
          totalShadowingCount: (data.profile?.totalShadowingCount as number) || 0,
          joinedDate: data.createdAt
            ? new Date(data.createdAt).toLocaleDateString("vi-VN", { month: "2-digit", year: "numeric" })
            : "Mới tham gia",
          interests: realInterests,
          subscriptionPlan: (data.profile?.subscriptionPlan as string) || "Tài khoản Tiêu chuẩn",
          dailyLearningMinutes: data.profile?.dailyLearningMinutes ?? 20,
          sessionDurationMinutes: data.profile?.sessionDurationMinutes ?? 10,
        };

        setProfile(realProfile);
        setDraftProfile(realProfile);
      } catch (err) {
        console.error("Lỗi khi tải thông tin hồ sơ:", err);
        triggerToast("Không thể tải thông tin hồ sơ từ máy chủ. Vui lòng kiểm tra lại phiên đăng nhập!");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchRealProfile();
    return () => {
      isMounted = false;
    };
  }, []);

  // Bắt đầu chỉnh sửa trực tiếp tại trang
  const handleStartEdit = () => {
    setSelectedAvatarFile(null);
    setDraftProfile({ ...profile });
    setDraftPassword("");
    setDraftConfirmPassword("");
    setIsEditing(true);
    triggerToast("Đang ở chế độ chỉnh sửa hồ sơ trực tiếp!");
  };

  // Hủy bỏ thay đổi và quay lại trạng thái tĩnh
  const handleCancelEdit = () => {
    setSelectedAvatarFile(null);
    setDraftProfile({ ...profile });
    setDraftPassword("");
    setDraftConfirmPassword("");
    setIsEditing(false);
    triggerToast("Đã hủy bỏ các thay đổi.");
  };

  // Lưu các thay đổi trực tiếp trên trang bằng API thực tế
  const handleSaveEdit = async () => {
    if (draftPassword && draftPassword !== draftConfirmPassword) {
      triggerToast("Mật khẩu xác nhận không khớp! Vui lòng kiểm tra lại.");
      return;
    }

    setIsSaving(true);
    try {
      let avatarToSave = draftProfile.avatar;

      // BƯỚC 1: Nếu người dùng đã chọn file ảnh mới -> Chỉ lúc này mới chạy presign-url & upload S3!
      if (selectedAvatarFile) {
        triggerToast("⏳ Đang xin URL tạm thời và tải ảnh lên Amazon S3...");
        try {
          const { key } = await storageApi.uploadFile(selectedAvatarFile);
          avatarToSave = key;
          if (typeof window !== "undefined") {
            localStorage.setItem("rakushu_avatar_key", key);
          }
        } catch (uploadErr) {
          console.error("Lỗi khi upload ảnh qua presigned-url:", uploadErr);
          triggerToast("⚠️ Không thể tải ảnh lên máy chủ lưu trữ (S3). Vui lòng thử lại!");
          setIsSaving(false);
          return;
        }
      } else {
        // Nếu chọn ảnh mẫu (như Doraemon), xóa key S3 cũ để tránh ghi đè
        if (typeof window !== "undefined" && !draftProfile.avatar.startsWith("http") && !draftProfile.avatar.includes("amazonaws.com")) {
          localStorage.removeItem("rakushu_avatar_key");
        }
      }

      // BƯỚC 2: Cập nhật thông tin hồ sơ lên Backend qua API PUT /api/profile
      triggerToast("⏳ Đang cập nhật thông tin hồ sơ...");
      const payload: Partial<CreateProfileRequest> = {
        levelCode: draftProfile.currentLevel,
        avatarKey: avatarToSave,
        interests: (draftProfile.interests || []).map((code, index) => ({
          categoryCode: code,
          priority: index + 1,
        })),
        dailyLearningMinutes: draftProfile.dailyLearningMinutes || 20,
        sessionDurationMinutes: draftProfile.sessionDurationMinutes || 10,
      };

      await profileApi.updateProfile(payload);

      // BƯỚC 3: Đồng bộ ảnh đại diện thực tế từ server
      let currentActiveAvatar = draftProfile.avatar;
      try {
        const freshProfile = await profileApi.getProfile<LearnerProfileResponse>();
        if (freshProfile?.profile?.avatar && selectedAvatarFile) {
          currentActiveAvatar = freshProfile.profile.avatar;
        }
      } catch {}

      setProfile((prev) => ({ ...prev, ...draftProfile, avatar: currentActiveAvatar }));
      setDraftProfile((prev) => ({ ...prev, avatar: currentActiveAvatar }));

      setSelectedAvatarFile(null);
      setIsEditing(false);

      if (typeof window !== "undefined") {
        localStorage.setItem("rakushu_custom_avatar", currentActiveAvatar);
        try {
          const cached = localStorage.getItem("rakushu_user_profile");
          const parsed = cached ? JSON.parse(cached) : {};
          parsed.avatarUrl = currentActiveAvatar;
          parsed.name = draftProfile.name || parsed.name;
          localStorage.setItem("rakushu_user_profile", JSON.stringify(parsed));
        } catch {}

        window.dispatchEvent(
          new CustomEvent("rakushu_profile_updated", {
            detail: { avatarUrl: currentActiveAvatar, name: draftProfile.name },
          })
        );
      }
      triggerToast("🎉 Hồ sơ học viên và ảnh đại diện đã được cập nhật thành công!");
    } catch (err: unknown) {
      console.error("Lỗi khi lưu hồ sơ:", err);
      const errorMsg = getApiErrorMessage(err, "Cập nhật hồ sơ thất bại. Vui lòng thử lại!");
      triggerToast(`⚠️ ${errorMsg}`);
    } finally {
      setIsSaving(false);
    }
  };

  // Xử lý khi người dùng chọn file ảnh từ máy tính (qua ProfileHeader)
  // CHỈ lưu file vào state và hiển thị preview cục bộ,
  // TUYỆT ĐỐI CHƯA gọi presign-url hay upload S3 tại đây!
  // Chỉ khi người dùng bấm "Lưu thay đổi", hệ thống mới chạy presign-url để upload!
  const handleAvatarFileSelect = (file: File) => {
    if (!file.type.startsWith("image/")) {
      triggerToast("Vui lòng chọn file hình ảnh hợp lệ (PNG, JPG, JPEG, WebP)!");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      triggerToast("Dung lượng ảnh tối đa 5MB. Vui lòng chọn ảnh nhẹ hơn!");
      return;
    }

    setSelectedAvatarFile(file);
    const previewUrl = URL.createObjectURL(file);
    setDraftProfile((prev) => ({
      ...prev,
      avatar: previewUrl,
    }));

    triggerToast("Đã chọn ảnh đại diện. Nhấn 'Lưu thay đổi' để hoàn tất cập nhật!");
  };

  // Xử lý lưu từ Modal Chỉnh sửa hồ sơ (EditProfileModal)
  const handleModalSave = async (updated: Partial<UserProfile> & { avatarFile?: File }) => {
    try {
      let finalAvatarKey = updated.avatar;

      // Nếu có file ảnh chọn từ máy tính, thực hiện quy trình 4 bước Presigned URL
      if (updated.avatarFile) {
        triggerToast("⏳ Đang tải ảnh lên Amazon S3 qua Presigned URL...");
        const { key } = await storageApi.uploadFile(updated.avatarFile);
        finalAvatarKey = key;
        if (typeof window !== "undefined") {
          localStorage.setItem("rakushu_avatar_key", key);
        }
      }

      setProfile((prev) => ({ ...prev, ...updated }));
      setDraftProfile((prev) => ({ ...prev, ...updated }));

      // Bước 4: Lưu vào cơ sở dữ liệu qua PUT /api/profile
      const payload: Partial<CreateProfileRequest> = {
        levelCode: updated.currentLevel || profile.currentLevel,
        avatarKey: finalAvatarKey,
        interests: (updated.interests || profile.interests || []).map((code, index) => ({
          categoryCode: code,
          priority: index + 1,
        })),
        dailyLearningMinutes: updated.dailyLearningMinutes || draftProfile.dailyLearningMinutes || profile.dailyLearningMinutes || 20,
        sessionDurationMinutes: updated.sessionDurationMinutes || draftProfile.sessionDurationMinutes || profile.sessionDurationMinutes || 10,
      };

      await profileApi.updateProfile(payload);

      // Đồng bộ ảnh đại diện thực tế từ server
      let currentActiveAvatar = updated.avatar || profile.avatar;
      try {
        const freshProfile = await profileApi.getProfile<LearnerProfileResponse>();
        if (freshProfile?.profile?.avatar && updated.avatarFile) {
          currentActiveAvatar = freshProfile.profile.avatar;
          setProfile((prev) => ({ ...prev, avatar: currentActiveAvatar }));
          setDraftProfile((prev) => ({ ...prev, avatar: currentActiveAvatar }));
        }
      } catch {
        // ignore
      }

      if (typeof window !== "undefined") {
        localStorage.setItem("rakushu_custom_avatar", currentActiveAvatar);
        try {
          const cached = localStorage.getItem("rakushu_user_profile");
          const parsed = cached ? JSON.parse(cached) : {};
          parsed.avatarUrl = currentActiveAvatar;
          parsed.name = updated.name || parsed.name;
          localStorage.setItem("rakushu_user_profile", JSON.stringify(parsed));
        } catch {}

        window.dispatchEvent(
          new CustomEvent("rakushu_profile_updated", {
            detail: { avatarUrl: currentActiveAvatar, name: updated.name },
          })
        );
      }

      triggerToast("🎉 Đã lưu thông tin hồ sơ và ảnh đại diện thành công!");
    } catch (err: unknown) {
      console.error("Lỗi khi lưu từ modal:", err);
      const errorMsg = getApiErrorMessage(err, "Không thể cập nhật hồ sơ.");
      triggerToast(`⚠️ ${errorMsg}`);
    }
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
    const cleanTarget = String(interestId).trim().toLowerCase();

    const existingIndex = currentInterests.findIndex(
      (id) => String(id).trim().toLowerCase() === cleanTarget
    );

    let updated: string[];
    if (existingIndex !== -1) {
      if (currentInterests.length <= 1) {
        triggerToast("Vui lòng giữ ít nhất 1 thể loại yêu thích!");
        return;
      }
      updated = currentInterests.filter((_, idx) => idx !== existingIndex);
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
      {/* 1. Profile Navigation Tabs: Profile | Subscription | Privacy */}
      <ProfileNavTabs
        isLoading={isLoading}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {/* 2. Tab Contents */}
      {activeTab === "profile" && (
        <div className="space-y-6">
          {/* Mục 1: Trình độ hiện tại JLPT (N5 → N1) */}
          <TargetLevelBarChart
            isLoading={isLoading}
            currentLevel={isEditing ? draftProfile.currentLevel : profile.currentLevel}
            totalImmersionHours={profile.totalImmersionHours}
            totalVocabLearned={profile.totalVocabLearned || 3420}
            totalShadowingCount={profile.totalShadowingCount || 48}
            isEditing={isEditing}
            onSelectCurrentLevel={handleUpdateCurrentLevel}
          />

          {/* Mục 2: Sở thích nội dung học tập */}
          <ContentCategoryInterests
            isLoading={isLoading}
            isEditing={isEditing}
            selectedInterestIds={isEditing ? draftProfile.interests : profile.interests}
            dailyLearningMinutes={isEditing ? draftProfile.dailyLearningMinutes : profile.dailyLearningMinutes}
            sessionDurationMinutes={isEditing ? draftProfile.sessionDurationMinutes : profile.sessionDurationMinutes}
            onDailyLearningMinutesChange={(mins) =>
              setDraftProfile((prev) => ({ ...prev, dailyLearningMinutes: mins }))
            }
            onSessionDurationMinutesChange={(mins) =>
              setDraftProfile((prev) => ({ ...prev, sessionDurationMinutes: mins }))
            }
            onToggleInterest={handleToggleInterest}
            onStartEdit={handleStartEdit}
          />

          {/* Mục 4: Video đã xem gần đây (Recently Watched) */}
          <RecentlyWatchedVideos
            isLoading={isLoading}
            videos={recentVideos}
            totalImmersionHours={profile.totalImmersionHours}
          />
        </div>
      )}

      {activeTab === "subscription" && (
        <ProfileSubscriptionTab
          onToast={triggerToast}
          streakDays={profile.streakDays}
          targetLevel={`JLPT ${profile.jlptTarget}`}
        />
      )}

      {activeTab === "privacy" && (
        <div className="space-y-6">
          {/* Profile Header Banner: Chỉ hiển thị ở tab Privacy */}
          <ProfileHeader
            isLoading={isLoading}
            isSaving={isSaving}
            profile={profile}
            activeSubscription={activeSubscription}
            isEditing={isEditing}
            draftName={draftProfile.name}
            draftBio={draftProfile.bio}
            draftAvatar={draftProfile.avatar}
            selectedInterests={isEditing ? draftProfile.interests : profile.interests}
            onDraftNameChange={handleDraftNameChange}
            onDraftBioChange={handleDraftBioChange}
            onAvatarChange={handleCycleAvatar}
            onAvatarFileSelect={handleAvatarFileSelect}
            onStartEdit={handleStartEdit}
            onSaveEdit={handleSaveEdit}
            onCancelEdit={handleCancelEdit}
            onOpenEditModal={() => setIsEditModalOpen(true)}
            onSelectSubscriptionTab={() => setActiveTab("subscription")}
          />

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
        </div>
      )}

      {/* Transient Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl border border-slate-700 animate-in fade-in slide-in-from-bottom-2 duration-200 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Edit Profile Modal hỗ trợ tải file ảnh từ máy */}
      <EditProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        profile={profile}
        onSave={handleModalSave}
      />
    </div>
  );
}
