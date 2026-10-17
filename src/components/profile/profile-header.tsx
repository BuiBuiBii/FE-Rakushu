"use client";

import React, { useRef } from "react";
import { Edit3, Check, X, Upload } from "lucide-react";
import { UserProfile } from "@/types/profile";
import { SubscriptionItem } from "@/types/subscription-api";
import { AVATAR_OPTIONS } from "@/services/profile-data";
import { CATEGORIES_WITH_CONTENT } from "./create-profile-interests-section";
import { isCategorySelected } from "./content-category-interests";

interface ProfileHeaderProps {
  profile: UserProfile;
  activeSubscription?: SubscriptionItem | null;
  isEditing?: boolean;
  draftName?: string;
  draftBio?: string;
  draftAvatar?: string;
  selectedInterests?: string[];
  onDraftNameChange?: (name: string) => void;
  onDraftBioChange?: (bio: string) => void;
  onAvatarChange?: () => void;
  onAvatarFileSelect?: (file: File) => void;
  onStartEdit?: () => void;
  onSaveEdit?: () => void;
  onCancelEdit?: () => void;
  onOpenEditModal?: () => void;
  onSelectSubscriptionTab?: () => void;
  isLoading?: boolean;
}

export const ProfileHeaderSkeleton: React.FC = () => {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#5B8267]/10 via-[#2E90D9]/10 to-[#E8A33D]/10 dark:from-slate-850 dark:via-slate-850 dark:to-slate-900 border border-[#5B8267]/20 dark:border-slate-750 p-6 sm:p-8 shadow-xs animate-pulse">
      {/* Decorative ambient blurred orbs in the 3 core brand colors */}
      <div className="absolute -top-14 -right-14 w-52 h-52 bg-[#5B8267]/15 dark:bg-[#5B8267]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-10 -left-10 w-44 h-44 bg-[#2E90D9]/15 dark:bg-[#2E90D9]/10 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute top-1/2 left-1/3 w-36 h-36 bg-[#E8A33D]/10 rounded-full blur-3xl pointer-events-none" />

      {/* Góc trên cùng bên phải: Badge Subscription Skeleton */}
      <div className="absolute top-5 right-5 sm:top-6 sm:right-6 z-20">
        <div className="h-6 w-16 rounded-full bg-slate-200/90 dark:bg-slate-700/90" />
      </div>

      <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-6">
        {/* Cột trái: Avatar + Level badge + Nút chỉnh sửa Skeleton */}
        <div className="flex flex-col items-center gap-2.5 shrink-0 mx-auto md:mx-0">
          <div className="relative">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-slate-200 dark:bg-slate-700 border-4 border-white dark:border-slate-800 shadow-md ring-2 ring-[#5B8267]/30" />
            <div className="absolute -bottom-1 -right-1 w-8 h-6 rounded-full bg-slate-300 dark:bg-slate-600 border-2 border-white dark:border-slate-800" />
          </div>

          <div className="h-7 w-28 rounded-full bg-slate-200/90 dark:bg-slate-700/90 mt-1" />
        </div>

        {/* Cột phải: Toàn bộ phần bên phải Avatar - Gồm Tên và Badges Skeleton */}
        <div className="flex-1 min-w-0 w-full flex flex-col justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-center md:text-left">
            <div className="space-y-2.5 flex-1 pt-1">
              <div className="h-7 sm:h-8 w-48 sm:w-64 bg-slate-200 dark:bg-slate-700 rounded-xl mx-auto md:mx-0" />
              <div className="flex flex-wrap items-center gap-2 pt-1 justify-center md:justify-start">
                <div className="h-6 w-28 bg-slate-200/70 dark:bg-slate-700/70 rounded-xl" />
                <div className="h-6 w-32 bg-slate-200/70 dark:bg-slate-700/70 rounded-xl" />
                <div className="h-6 w-24 bg-slate-200/70 dark:bg-slate-700/70 rounded-xl" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  profile,
  activeSubscription,
  isEditing = false,
  isLoading = false,
  draftName = profile?.name,
  draftBio = profile?.bio,
  draftAvatar = profile?.avatar,
  selectedInterests,
  onDraftNameChange,
  onDraftBioChange,
  onAvatarChange,
  onAvatarFileSelect,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onOpenEditModal,
  onSelectSubscriptionTab,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const currentInterests = selectedInterests || profile?.interests || [];
  const matchedCategories = React.useMemo(() => {
    return CATEGORIES_WITH_CONTENT.filter((cat) =>
      isCategorySelected(cat, currentInterests)
    );
  }, [currentInterests]);

  if (isLoading || !profile?.name) {
    return <ProfileHeaderSkeleton />;
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onAvatarFileSelect) {
      onAvatarFileSelect(file);
    }
    if (e.target) e.target.value = "";
  };

  const planBadge =
    activeSubscription?.plan?.code?.toUpperCase() ||
    activeSubscription?.plan?.name?.toUpperCase() ||
    "PRO";

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#5B8267]/10 via-[#2E90D9]/10 to-[#E8A33D]/10 dark:from-slate-850 dark:via-slate-850 dark:to-slate-900 border border-[#5B8267]/20 dark:border-slate-750 p-6 sm:p-8 shadow-xs">
      {/* Decorative ambient blurred orbs in the 3 core brand colors */}
      <div className="absolute -top-14 -right-14 w-52 h-52 bg-[#5B8267]/15 dark:bg-[#5B8267]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-10 -left-10 w-44 h-44 bg-[#2E90D9]/15 dark:bg-[#2E90D9]/10 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute top-1/2 left-1/3 w-36 h-36 bg-[#E8A33D]/10 rounded-full blur-3xl pointer-events-none" />

      {/* Góc trên cùng bên phải: Badge Subscription */}
      <div className="absolute top-5 right-5 sm:top-6 sm:right-6 z-20">
        <button
          type="button"
          onClick={onSelectSubscriptionTab}
          title="Xem chi tiết gói đăng ký"
          className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full bg-[#5B8267]/15 hover:bg-[#5B8267]/25 text-[#5B8267] dark:text-emerald-400 dark:bg-[#5B8267]/20 border border-[#5B8267]/30 hover:border-[#5B8267]/50 text-xs font-bold tracking-wider transition-all duration-200 cursor-pointer active:scale-95 shadow-2xs"
        >
          {planBadge}
        </button>
      </div>

      <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-6">
        {/* Cột trái: Avatar + Level badge + Nút chỉnh sửa dưới avatar */}
        <div className="flex flex-col items-center gap-2.5 shrink-0 mx-auto md:mx-0">
          {/* Input file ẩn để chọn ảnh đại diện từ máy tính */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/jpg,image/webp"
            className="hidden"
            onChange={handleFileChange}
          />

          <div className="relative group">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-4 border-white dark:border-slate-800 shadow-md ring-2 ring-[#5B8267]/40 bg-white dark:bg-slate-800 relative">
              <img
                src={isEditing ? draftAvatar : profile.avatar}
                alt={profile.name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = AVATAR_OPTIONS[0];
                }}
              />
              {isEditing && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-0 bg-black/50 hover:bg-black/65 text-white flex flex-col items-center justify-center gap-1 transition-all cursor-pointer backdrop-blur-[1px]"
                  title="Bấm để tải ảnh đại diện từ máy tính"
                >
                  <Upload className="w-5 h-5 text-emerald-300" />
                  <span className="text-[10px] font-extrabold tracking-wide">Tải ảnh</span>
                </button>
              )}
            </div>

            {/* JLPT Current Level badge - Cam mật ong (#E8A33D) */}
            <div
              className="absolute -bottom-1 -right-1 px-2.5 py-0.5 rounded-full bg-[#E8A33D] text-white border-2 border-white dark:border-slate-800 font-black text-xs shadow-xs flex items-center gap-1"
              title={`Trình độ hiện tại: ${profile.currentLevel}`}
            >
              <span>{profile.currentLevel}</span>
            </div>
          </div>

          {/* Khi đang chỉnh sửa: Cung cấp nút Tải ảnh từ máy và nút Đổi ảnh mẫu */}
          {isEditing ? (
            <div className="flex flex-col items-center gap-1 w-full">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#5B8267] hover:bg-[#4a6b54] text-white font-bold text-[11px] shadow-xs transition-all active:scale-95 cursor-pointer"
                title="Chọn file hình ảnh từ thiết bị của bạn"
              >
                <Upload className="w-3 h-3" />
                <span>Tải ảnh lên</span>
              </button>

              {onAvatarChange && (
                <button
                  type="button"
                  onClick={onAvatarChange}
                  className="text-[10px] text-slate-500 dark:text-slate-400 hover:text-[#5B8267] dark:hover:text-emerald-400 underline font-medium transition-colors cursor-pointer"
                  title="Chọn ảnh mẫu ngẫu nhiên"
                >
                  Chọn ảnh mẫu
                </button>
              )}
            </div>
          ) : (
            /* Nút Chỉnh sửa hồ sơ đặt ngay dưới Avatar khi ở chế độ xem */
            <button
              type="button"
              onClick={onStartEdit || onOpenEditModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 dark:bg-slate-800/95 hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-[11px] border border-slate-300 dark:border-slate-700 hover:border-[#5B8267] dark:hover:border-[#5B8267] shadow-2xs hover:shadow-xs transition-all duration-200 active:scale-95 cursor-pointer"
              title="Chỉnh sửa hồ sơ trực tiếp"
            >
              <Edit3 className="w-3 h-3 text-[#5B8267]" />
              <span>Chỉnh sửa hồ sơ</span>
            </button>
          )}
        </div>

        {/* Cột phải: Toàn bộ phần bên phải Avatar - Gồm Tên và Badges thể loại nội dung */}
        <div className="flex-1 min-w-0 w-full flex flex-col justify-between gap-4">
          {/* Hàng trên: Họ tên & Badges thể loại nội dung đã chọn */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-center md:text-left">
            {isEditing ? (
              <div className="space-y-3 flex-1 w-full">
                <div className="sm:pr-44">
                  <label className="text-[11px] font-bold text-[#5B8267] flex items-center gap-1 mb-1 justify-center md:justify-start">
                    <Edit3 className="w-3 h-3" />
                    <span>Họ và tên</span>
                  </label>
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => onDraftNameChange?.(e.target.value)}
                    className="w-full sm:w-80 px-3.5 py-1.5 rounded-xl border-2 border-[#5B8267] bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-black text-lg focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 shadow-xs"
                    placeholder="Nhập họ và tên..."
                  />
                </div>

                {/* Badges thể loại nội dung */}
                <div className="w-full space-y-1.5 text-left">
                  <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block text-center md:text-left">
                    Sở thích nội dung đã chọn ({matchedCategories.length})
                  </label>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5 justify-center md:justify-start">
                    {matchedCategories.length > 0 ? (
                      matchedCategories.map((cat) => (
                        <span
                          key={cat.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border shadow-2xs select-none"
                          style={{
                            backgroundColor: `${cat.badgeColor}18`,
                            borderColor: `${cat.badgeColor}35`,
                            color: cat.badgeColor,
                          }}
                        >
                          <span className="text-sm leading-none">{cat.icon}</span>
                          <span className="font-japanese font-black">{cat.nameJa}</span>
                          <span className="text-[11px] font-medium opacity-85">({cat.nameVi})</span>
                          <span
                            className="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold text-white shadow-2xs ml-0.5"
                            style={{ backgroundColor: cat.badgeColor }}
                          >
                            #{cat.code}
                          </span>
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400 italic">Chưa chọn thể loại nào</span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 italic pt-0.5 text-center md:text-left">
                    💡 Bạn có thể chọn hoặc bỏ chọn thể loại trực tiếp ở mục &quot;Sở thích nội dung học tập&quot; bên dưới.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 flex-1 pt-1">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {profile.name}
                </h1>

                {/* Badges thể loại nội dung đã chọn */}
                <div className="flex flex-wrap items-center gap-2 pt-0.5 justify-center md:justify-start">
                  {matchedCategories.length > 0 ? (
                    matchedCategories.map((cat) => (
                      <span
                        key={cat.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold border shadow-2xs transition-all hover:scale-105 select-none"
                        style={{
                          backgroundColor: `${cat.badgeColor}15`,
                          borderColor: `${cat.badgeColor}35`,
                          color: cat.badgeColor,
                        }}
                        title={`${cat.nameVi} - ${cat.description}`}
                      >
                        <span className="text-sm leading-none">{cat.icon}</span>
                        <span className="font-japanese font-black">{cat.nameJa}</span>
                        <span className="text-[11px] font-medium opacity-85">({cat.nameVi})</span>
                        <span
                          className="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold text-white shadow-2xs ml-0.5"
                          style={{ backgroundColor: cat.badgeColor }}
                        >
                          #{cat.code}
                        </span>
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400 italic">Chưa chọn thể loại nội dung học tập</span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Hai nút Hủy và Lưu thay đổi */}
          {isEditing && (
            <div className="w-full flex items-center justify-end gap-3 pt-1 animate-in fade-in duration-200">
              <button
                type="button"
                onClick={onCancelEdit}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 font-bold text-xs sm:text-sm shadow-xs transition-all active:scale-98 cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Hủy</span>
              </button>
              <button
                type="button"
                onClick={onSaveEdit}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d7057] text-white font-extrabold text-xs sm:text-sm shadow-md shadow-[#5B8267]/25 hover:shadow-lg transition-all active:scale-98 cursor-pointer"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>Lưu thay đổi</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
