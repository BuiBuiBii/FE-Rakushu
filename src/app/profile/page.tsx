"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { ProfileHeader } from "@/components/profile/profile-header";
import { ProfileNavTabs, ProfileTabId } from "@/components/profile/profile-nav-tabs";
import { RecentlyWatchedVideos } from "@/components/profile/recently-watched-videos";
import { TargetLevelBarChart } from "@/components/profile/target-level-bar-chart";
import { ContentCategoryInterests } from "@/components/profile/content-category-interests";
import { ProfilePrivacyTab } from "@/components/profile/profile-privacy-tab";
import { ProfileSubscriptionTab } from "@/components/profile/profile-subscription-tab";
import { HistoryLearningUnitsModal } from "@/components/history/history-learning-units-modal";
import { AVATAR_OPTIONS } from "@/services/profile-data";
import {
  watchHistoryService,
  WatchedVideoHistoryItem,
} from "@/services/watch-history-service";
import { mapDtoToHistoryItem } from "@/lib/watch-history-mapper";
import { UserProfile, JLPTLevel, LearnerProfileResponse, CreateProfileRequest } from "@/types/profile";
import { SubscriptionItem } from "@/types/subscription-api";
import { profileApi, subscriptionApi, storageApi, videoTrackingApi } from "@/api";
import { getApiErrorMessage } from "@/lib/api-error";
import { EditProfileModal } from "@/components/profile/edit-profile-modal";
import {
  DEFAULT_AVATAR_URL,
  DEFAULT_AVATAR_KEY,
  extractProfileAvatarKey,
  extractProfileAvatarUrl,
  isUsableAvatarUrl,
  resolveAvatarKeyForSave,
  resolveAvatarSrc,
} from "@/lib/avatar";
import { Loader2 } from "lucide-react";
import { showTopToast } from "@/lib/toast-helper";

const INITIAL_EMPTY_PROFILE: UserProfile = {
  name: "",
  avatar: DEFAULT_AVATAR_URL,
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
  const [recentVideos, setRecentVideos] = useState<WatchedVideoHistoryItem[]>([]);
  const [isLoadingRecentVideos, setIsLoadingRecentVideos] = useState<boolean>(true);
  const [selectedHistoryVideo, setSelectedHistoryVideo] = useState<WatchedVideoHistoryItem | null>(null);
  const [isUnitsModalOpen, setIsUnitsModalOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<ProfileTabId>("profile");
  const [activeSubscription, setActiveSubscription] = useState<SubscriptionItem | null>(null);

  // Trạng thái nạp dữ liệu thật & lưu thay đổi
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [hasProfile, setHasProfile] = useState<boolean | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [selectedAvatarFile, setSelectedAvatarFile] = useState<File | null>(null);
  const savedAvatarKeyRef = useRef<string | null>(null);

  // Trạng thái chỉnh sửa trực tiếp trên trang (mặc định: tĩnh hoàn toàn)
  const [isEditing, setIsEditing] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Trạng thái mật khẩu tài khoản (hiển thị che giấu bảo mật)
  const [currentPassword] = useState("••••••••••••");
  const [draftPassword, setDraftPassword] = useState("");
  const [draftConfirmPassword, setDraftConfirmPassword] = useState("");

  // Hiển thị thông báo toast
  const triggerToast = (msg: string) => {
    showTopToast(msg);
  };

  // Tải danh sách video đã xem gần đây thực tế từ Backend API
  const fetchRecentWatchHistory = useCallback(async (silent = false) => {
    if (!silent) setIsLoadingRecentVideos(true);
    try {
      const items = await videoTrackingApi.getWatchHistory();
      if (Array.isArray(items)) {
        const mapped = items
          .map(mapDtoToHistoryItem)
          .sort(
            (a, b) =>
              new Date(b.lastWatchedAt).getTime() - new Date(a.lastWatchedAt).getTime()
          );
        setRecentVideos(mapped);
        setSelectedHistoryVideo((curr) =>
          curr ? mapped.find((m) => m.videoId === curr.videoId) ?? curr : curr
        );
      } else if (!silent) {
        setRecentVideos([]);
      }
    } catch (err) {
      console.error("Lỗi khi tải lịch sử video đã xem gần đây:", err);
      setRecentVideos([]);
    } finally {
      setIsLoadingRecentVideos(false);
    }
  }, []);

  useEffect(() => {
    void fetchRecentWatchHistory();
  }, [fetchRecentWatchHistory]);

  const totalRecentEffectiveSeconds = useMemo(
    () => recentVideos.reduce((acc, item) => acc + (item.effectiveWatchDuration || 0), 0),
    [recentVideos]
  );

  const handleOpenRecentVideoUnits = useCallback((video: WatchedVideoHistoryItem) => {
    setSelectedHistoryVideo(video);
    setIsUnitsModalOpen(true);
  }, []);

  const handleDeleteRecentVideo = useCallback(
    async (videoId: string, title: string, e: React.MouseEvent) => {
      e.stopPropagation();
      if (!confirm(`Bạn có chắc chắn muốn xóa "${title}" khỏi lịch sử xem không?`)) {
        return;
      }
      try {
        await videoTrackingApi.deleteVideoWatchHistory(videoId);
      } catch {
        // Fallback local cleanup
      }
      watchHistoryService.deleteItem(videoId);
      setRecentVideos((prev) => prev.filter((item) => item.videoId !== videoId));
      triggerToast(`Đã xóa video "${title}" khỏi lịch sử xem!`);
    },
    []
  );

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

        // Dọn bỏ URL tạm/hết hạn lưu cũ trong localStorage, luôn ưu tiên URL thật mới nhất từ backend
        const serverAvatarUrl = extractProfileAvatarUrl(data.profile);
        const serverAvatarKey = extractProfileAvatarKey(data.profile);

        if (typeof window !== "undefined") {
          localStorage.removeItem("rakushu_custom_avatar");
          const storedKey = localStorage.getItem("rakushu_avatar_key");
          const resolvedKey =
            serverAvatarKey ||
            (serverAvatarUrl
              ? resolveAvatarKeyForSave(serverAvatarUrl, storedKey)
              : DEFAULT_AVATAR_KEY);
          savedAvatarKeyRef.current = resolvedKey;
          if (resolvedKey && resolvedKey !== DEFAULT_AVATAR_KEY && !resolvedKey.startsWith("http")) {
            localStorage.setItem("rakushu_avatar_key", resolvedKey);
          } else if (resolvedKey === DEFAULT_AVATAR_KEY) {
            localStorage.removeItem("rakushu_avatar_key");
          }
        } else {
          savedAvatarKeyRef.current =
            serverAvatarKey ||
            (serverAvatarUrl ? resolveAvatarKeyForSave(serverAvatarUrl) : DEFAULT_AVATAR_KEY);
        }

        const resolvedAvatar = serverAvatarUrl || DEFAULT_AVATAR_URL;

        if (typeof window !== "undefined") {
          try {
            const cached = localStorage.getItem("rakushu_user_profile");
            const parsed = cached ? JSON.parse(cached) : {};
            parsed.avatarUrl = resolvedAvatar;
            parsed.name = data.fullName || parsed.name || "Học viên Rakushu";
            parsed.level = realLevel;
            localStorage.setItem("rakushu_user_profile", JSON.stringify(parsed));
            window.dispatchEvent(
              new CustomEvent("rakushu_profile_updated", {
                detail: { avatarUrl: resolvedAvatar, name: data.fullName },
              })
            );
          } catch {}
        }

        const realProfile: UserProfile = {
          name: data.fullName || "Học viên Rakushu",
          email: data.email || "",
          avatar: resolvedAvatar,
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
            ? new Date(data.createdAt).toLocaleDateString("vi-VN", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              })
            : "Mới tham gia",
          interests: realInterests,
          subscriptionPlan: (data.profile?.subscriptionPlan as string) || "Tài khoản Tiêu chuẩn",
          dailyLearningMinutes: data.profile?.dailyLearningMinutes ?? 20,
          sessionDurationMinutes: data.profile?.sessionDurationMinutes ?? 10,
        };

        setHasProfile(Boolean(data.profile?.id));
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
    if (hasProfile === false) {
      triggerToast("Không tìm thấy hồ sơ cá nhân của bạn. Vui lòng tạo hồ sơ trước khi cập nhật.");
      return;
    }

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

  const persistAndSaveProfile = async ({
    levelCode,
    candidateAvatar,
    avatarFile,
    interests,
    dailyLearningMinutes,
    sessionDurationMinutes,
    displayName,
  }: {
    levelCode: JLPTLevel;
    candidateAvatar?: string;
    avatarFile?: File | null;
    interests: string[];
    dailyLearningMinutes: number;
    sessionDurationMinutes: number;
    displayName: string;
  }): Promise<string> => {
    let avatarKeyToSave: string;

    if (avatarFile) {
      triggerToast("⏳ Đang tải ảnh lên Amazon S3 qua Presigned URL...");
      const { key } = await storageApi.uploadFile(avatarFile);
      avatarKeyToSave = key;
      savedAvatarKeyRef.current = key;
      if (typeof window !== "undefined") {
        localStorage.setItem("rakushu_avatar_key", key);
      }
    } else {
      const storedKey =
        typeof window !== "undefined"
          ? localStorage.getItem("rakushu_avatar_key")
          : null;
      avatarKeyToSave = resolveAvatarKeyForSave(
        candidateAvatar,
        savedAvatarKeyRef.current || storedKey
      );
      savedAvatarKeyRef.current = avatarKeyToSave;
      if (typeof window !== "undefined") {
        if (
          avatarKeyToSave === DEFAULT_AVATAR_KEY ||
          avatarKeyToSave.startsWith("http")
        ) {
          localStorage.removeItem("rakushu_avatar_key");
        } else {
          localStorage.setItem("rakushu_avatar_key", avatarKeyToSave);
        }
      }
    }

    triggerToast("⏳ Đang cập nhật thông tin hồ sơ...");
    const payload: Partial<CreateProfileRequest> = {
      levelCode,
      avatarKey: avatarKeyToSave,
      interests: (interests || []).map((code, index) => ({
        categoryCode: code,
        priority: index + 1,
      })),
      dailyLearningMinutes: dailyLearningMinutes || 20,
      sessionDurationMinutes: sessionDurationMinutes || 10,
    };

    await profileApi.updateProfile(payload);

    // Đồng bộ lại URL ảnh đại diện thật từ backend (tránh lưu URL tạm blob:/data: vào localStorage)
    let serverAvatarUrl: string | null = null;
    try {
      const freshProfile =
        await profileApi.getProfile<LearnerProfileResponse>();
      serverAvatarUrl = extractProfileAvatarUrl(freshProfile?.profile);
      const serverAvatarKey = extractProfileAvatarKey(freshProfile?.profile);
      if (serverAvatarKey) {
        savedAvatarKeyRef.current = serverAvatarKey;
        if (typeof window !== "undefined") {
          localStorage.setItem("rakushu_avatar_key", serverAvatarKey);
        }
      }
    } catch {
      // ignore refresh error
    }

    const displayAvatar =
      serverAvatarUrl ||
      (avatarFile && isUsableAvatarUrl(candidateAvatar, true)
        ? candidateAvatar!
        : resolveAvatarSrc(candidateAvatar, false));

    const cacheAvatar =
      serverAvatarUrl ||
      (isUsableAvatarUrl(candidateAvatar, false)
        ? candidateAvatar!
        : DEFAULT_AVATAR_URL);

    if (typeof window !== "undefined") {
      localStorage.removeItem("rakushu_custom_avatar");
      try {
        const cached = localStorage.getItem("rakushu_user_profile");
        const parsed = cached ? JSON.parse(cached) : {};
        parsed.avatarUrl = cacheAvatar;
        parsed.name = displayName || parsed.name;
        parsed.level = levelCode || parsed.level;
        localStorage.setItem("rakushu_user_profile", JSON.stringify(parsed));
      } catch {}

      window.dispatchEvent(
        new CustomEvent("rakushu_profile_updated", {
          detail: { avatarUrl: cacheAvatar, name: displayName },
        })
      );
    }

    return displayAvatar;
  };

  // Lưu các thay đổi trực tiếp trên trang bằng API thực tế
  const handleSaveEdit = async () => {
    if (draftPassword && draftPassword !== draftConfirmPassword) {
      triggerToast("Mật khẩu xác nhận không khớp! Vui lòng kiểm tra lại.");
      return;
    }

    setIsSaving(true);
    try {
      const currentActiveAvatar = await persistAndSaveProfile({
        levelCode: draftProfile.currentLevel,
        candidateAvatar: draftProfile.avatar,
        avatarFile: selectedAvatarFile,
        interests: draftProfile.interests || [],
        dailyLearningMinutes: draftProfile.dailyLearningMinutes || 20,
        sessionDurationMinutes: draftProfile.sessionDurationMinutes || 10,
        displayName: draftProfile.name,
      });

      setProfile((prev) => ({
        ...prev,
        ...draftProfile,
        avatar: currentActiveAvatar,
      }));
      setDraftProfile((prev) => ({ ...prev, avatar: currentActiveAvatar }));

      setSelectedAvatarFile(null);
      setIsEditing(false);
      triggerToast(
        "🎉 Hồ sơ học viên và ảnh đại diện đã được cập nhật thành công!"
      );
    } catch (err: unknown) {
      console.error("Lỗi khi lưu hồ sơ:", err);
      const errorMsg = getApiErrorMessage(
        err,
        "Cập nhật hồ sơ thất bại. Vui lòng thử lại!"
      );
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
      const currentActiveAvatar = await persistAndSaveProfile({
        levelCode: updated.currentLevel || profile.currentLevel,
        candidateAvatar: updated.avatar || profile.avatar,
        avatarFile: updated.avatarFile,
        interests: updated.interests || profile.interests || [],
        dailyLearningMinutes:
          updated.dailyLearningMinutes ||
          draftProfile.dailyLearningMinutes ||
          profile.dailyLearningMinutes ||
          20,
        sessionDurationMinutes:
          updated.sessionDurationMinutes ||
          draftProfile.sessionDurationMinutes ||
          profile.sessionDurationMinutes ||
          10,
        displayName: updated.name || profile.name,
      });

      setProfile((prev) => ({
        ...prev,
        ...updated,
        avatar: currentActiveAvatar,
      }));
      setDraftProfile((prev) => ({
        ...prev,
        ...updated,
        avatar: currentActiveAvatar,
      }));

      triggerToast("🎉 Đã lưu thông tin hồ sơ và ảnh đại diện thành công!");
    } catch (err: unknown) {
      console.error("Lỗi khi lưu từ modal:", err);
      const errorMsg = getApiErrorMessage(err, "Không thể cập nhật hồ sơ.");
      triggerToast(`⚠️ ${errorMsg}`);
    }
  };

  // Đổi avatar trực tiếp bằng cách luân chuyển qua các avatar mẫu có sẵn
  const handleCycleAvatar = () => {
    setSelectedAvatarFile(null);
    const options = [DEFAULT_AVATAR_URL, ...AVATAR_OPTIONS];
    const currentIdx = options.indexOf(draftProfile.avatar);
    const nextIdx = (currentIdx + 1) % options.length;
    const nextAvatar = options[nextIdx];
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

          {/* Mục 4: Video đã xem gần đây (Recently Watched - Dữ liệu thật từ lịch sử xem) */}
          <RecentlyWatchedVideos
            isLoading={isLoading || isLoadingRecentVideos}
            videos={recentVideos}
            totalEffectiveSeconds={totalRecentEffectiveSeconds}
            onOpenUnitsModal={handleOpenRecentVideoUnits}
            onDeleteItem={handleDeleteRecentVideo}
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Cột trái: Avatar, Tên, Trình độ (Level), Thể loại đã thích */}
          <div className="lg:col-span-5 flex flex-col">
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
          </div>

          {/* Cột phải: Email, Placeholder Password, Reset Password, Logout */}
          <div className="lg:col-span-7 flex flex-col">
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
        </div>
      )}

      {/* Profile Edit Modal */}

      {/* Edit Profile Modal hỗ trợ tải file ảnh từ máy */}
      <EditProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        profile={profile}
        onSave={handleModalSave}
      />

      {/* Modal Chi Tiết Từ Vựng & Ngữ Pháp Đã Chạm cho Video đã xem gần đây */}
      <HistoryLearningUnitsModal
        video={selectedHistoryVideo}
        isOpen={isUnitsModalOpen}
        onClose={() => setIsUnitsModalOpen(false)}
        onUpdateFlashcard={(unitId, isSaved) => {
          triggerToast(
            isSaved
              ? "Đã lưu từ vựng vào SRS để ôn tập ngắt quãng!"
              : "Đã xóa từ vựng khỏi danh sách ôn tập SRS."
          );
          setRecentVideos((prev) =>
            prev.map((video) =>
              video.videoId !== selectedHistoryVideo?.videoId
                ? video
                : {
                    ...video,
                    learningUnits: video.learningUnits.map((u) =>
                      u.id === unitId ? { ...u, isSavedToFlashcard: isSaved } : u
                    ),
                  }
            )
          );
          setSelectedHistoryVideo((prev) =>
            prev
              ? {
                  ...prev,
                  learningUnits: prev.learningUnits.map((u) =>
                    u.id === unitId ? { ...u, isSavedToFlashcard: isSaved } : u
                  ),
                }
              : prev
          );
          void fetchRecentWatchHistory(true);
        }}
      />
    </div>
  );
}
