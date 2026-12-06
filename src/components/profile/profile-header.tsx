"use client";

import React, { useRef } from "react";
import { Edit3, Check, X, Upload, Loader2, Award } from "lucide-react";
import { UserProfile } from "@/types/profile";
import { SubscriptionItem } from "@/types/subscription-api";
import { DEFAULT_AVATAR_URL, resolveAvatarSrc } from "@/lib/avatar";
import { CATEGORIES_WITH_CONTENT } from "./create-profile-interests-section";
import {
  isCategorySelected,
  getCategoryColor,
  getCategoryIcon,
  ProfileCategoryItem,
} from "./content-category-interests";
import { profileApi } from "@/api";
import { ContentCategoryItem } from "@/types/profile";
import { toSlug } from "@/lib/slug";

interface ProfileHeaderProps {
  profile: UserProfile;
  activeSubscription?: SubscriptionItem | null;
  isEditing?: boolean;
  isSaving?: boolean;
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
    <div className="flex-1 h-full rounded-3xl bg-white dark:bg-[#151f28] border-2 border-slate-300 dark:border-slate-800 p-6 md:p-7 shadow-xs animate-pulse flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
        <div className="flex flex-col items-center gap-2.5 shrink-0">
          <div className="relative">
            <div className="w-24 h-24 rounded-full bg-slate-200 dark:bg-slate-700 border-4 border-white dark:border-slate-800 shadow-md ring-2 ring-[#5B8267]/30" />
            <div className="absolute -bottom-1 -right-1 w-9 h-6 rounded-full bg-slate-300 dark:bg-slate-600 border-2 border-white dark:border-slate-800" />
          </div>
          <div className="h-7 w-28 rounded-full bg-slate-200/90 dark:bg-slate-700/90" />
        </div>

        <div className="hidden sm:block w-px self-stretch bg-slate-200 dark:bg-slate-800 shrink-0" />

        <div className="flex-1 min-w-0 w-full space-y-3 text-center sm:text-left">
          <div className="h-7 w-40 bg-slate-200 dark:bg-slate-700 rounded-xl mx-auto sm:mx-0" />
          <div className="w-full pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="h-4 w-20 bg-slate-200 dark:bg-slate-700 rounded-md mx-auto sm:mx-0" />
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <div className="h-6 w-20 bg-slate-200/70 dark:bg-slate-700/70 rounded-xl" />
              <div className="h-6 w-24 bg-slate-200/70 dark:bg-slate-700/70 rounded-xl" />
              <div className="h-6 w-18 bg-slate-200/70 dark:bg-slate-700/70 rounded-xl" />
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
        <div className="h-4 w-36 bg-slate-200 dark:bg-slate-700 rounded-md" />
        <div className="h-12 w-full bg-slate-200/70 dark:bg-slate-800 rounded-xl" />
        <div className="h-12 w-full bg-slate-200/70 dark:bg-slate-800 rounded-xl" />
        <div className="h-12 w-full bg-slate-200/70 dark:bg-slate-800 rounded-xl" />
      </div>
    </div>
  );
};

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  profile,
  activeSubscription,
  isEditing = false,
  isSaving = false,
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
  const [curatorCats, setCuratorCats] = React.useState<ContentCategoryItem[]>([]);

  React.useEffect(() => {
    let isMounted = true;
    profileApi
      .getContentCategories()
      .then((cats) => {
        if (isMounted && Array.isArray(cats) && cats.length > 0) setCuratorCats(cats);
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  const currentInterests = selectedInterests || profile?.interests || [];
  const matchedCategories = React.useMemo(() => {
    const sourceCats: ProfileCategoryItem[] =
      curatorCats.length > 0
        ? curatorCats.map((c) => {
            const curatedMock = CATEGORIES_WITH_CONTENT.find(
              (m) =>
                (c.code && m.code.toUpperCase() === c.code.toUpperCase()) ||
                (c.name && m.nameVi.toLowerCase() === c.name.toLowerCase())
            );
            const color = getCategoryColor(c);
            return {
              id: c.id,
              code: c.code,
              slug: c.slug || (c.code ? c.code.toLowerCase() : toSlug(c.name || "")),
              name: c.name,
              nameJa: c.japaneseName || curatedMock?.nameJa || c.name,
              nameVi: c.name || curatedMock?.nameVi || "Chưa đặt tên",
              description: c.description || curatedMock?.description || "",
              badgeColor: color,
              themeColor: color,
              icon: getCategoryIcon(c.code || c.name, c.icon || curatedMock?.icon),
            };
          })
        : CATEGORIES_WITH_CONTENT.map((m) => ({
            id: m.id,
            code: m.code,
            slug: m.code.toLowerCase(),
            name: m.nameVi,
            nameJa: m.nameJa,
            nameVi: m.nameVi,
            description: m.description,
            badgeColor: m.badgeColor,
            themeColor: m.badgeColor,
            icon: m.icon,
          }));

    return sourceCats.filter((cat) => isCategorySelected(cat, currentInterests));
  }, [currentInterests, curatorCats]);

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
    null;

  return (
    <div className="relative flex-1 h-full overflow-hidden rounded-3xl bg-white dark:bg-[#151f28] border-2 border-slate-300 dark:border-slate-800 p-6 md:p-7 shadow-xs flex flex-col gap-6">
      {/* Góc trên cùng bên phải: Badge Subscription (Chỉ hiển thị khi có gói thật) */}
      {planBadge && (
        <div className="absolute top-5 right-5 sm:top-6 sm:right-6 z-20">
          <button
            type="button"
            onClick={onSelectSubscriptionTab}
            title="Xem chi tiết gói đăng ký"
            className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full bg-[#5B8267]/15 hover:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] dark:bg-[#5B8267]/20 border border-[#5B8267]/30 hover:border-[#5B8267]/50 text-xs font-bold tracking-wider transition-all duration-200 cursor-pointer active:scale-95 shadow-2xs"
          >
            {planBadge}
          </button>
        </div>
      )}

      {/* Phần trên: Avatar + Chỉnh sửa hồ sơ bên trái | Đường kẻ | Tên + Sở thích bên phải */}
      <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start gap-5">
        {/* Cột trái: Avatar + Level badge + Nút chỉnh sửa dưới avatar */}
        <div className="flex flex-col items-center gap-2.5 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/jpg,image/webp"
            className="hidden"
            onChange={handleFileChange}
          />

          <div className="relative group">
            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white dark:border-slate-800 shadow-md ring-2 ring-[#5B8267]/40 bg-white dark:bg-[#0e161e] relative">
              <img
                src={resolveAvatarSrc(
                  isEditing ? draftAvatar : profile.avatar,
                  isEditing
                )}
                alt={profile.name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  const img = e.currentTarget;
                  if (!img.src.endsWith(DEFAULT_AVATAR_URL)) {
                    img.src = DEFAULT_AVATAR_URL;
                  }
                }}
              />
              {isEditing && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-0 bg-black/50 hover:bg-black/65 text-white flex flex-col items-center justify-center gap-1 transition-all cursor-pointer backdrop-blur-[1px]"
                  title="Bấm để tải ảnh đại diện từ máy tính"
                >
                  <Upload className="w-5 h-5 text-[#b5dec0]" />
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
                  className="text-[10px] text-slate-500 dark:text-slate-400 hover:text-[#5B8267] dark:hover:text-[#b5dec0] underline font-medium transition-colors cursor-pointer"
                  title="Chọn ảnh mẫu ngẫu nhiên"
                >
                  Chọn ảnh mẫu
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onStartEdit || onOpenEditModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 dark:bg-[#0e161e]/95 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-[11px] border border-slate-300 dark:border-slate-700 hover:border-[#5B8267] dark:hover:border-[#5B8267] shadow-2xs hover:shadow-xs transition-all duration-200 active:scale-95 cursor-pointer"
              title="Chỉnh sửa hồ sơ trực tiếp"
            >
              <Edit3 className="w-3 h-3 text-[#5B8267] dark:text-[#b5dec0]" />
              <span>Chỉnh sửa hồ sơ</span>
            </button>
          )}
        </div>

        {/* Đường kẻ phân cách kế bên Avatar */}
        <div className="w-full sm:w-px h-px sm:h-auto sm:self-stretch bg-slate-200 dark:bg-slate-800 shrink-0" />

        {/* Cột phải: Tên & Thể loại đã thích */}
        <div className="flex-1 min-w-0 w-full flex flex-col justify-between gap-3 text-center sm:text-left">
          {isEditing ? (
            <div className="space-y-3 flex-1 w-full">
              <div className="sm:pr-24">
                <label className="text-[11px] font-bold text-[#5B8267] dark:text-[#b5dec0] flex items-center justify-center sm:justify-start gap-1 mb-1">
                  <Edit3 className="w-3 h-3" />
                  <span>Họ và tên</span>
                </label>
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => onDraftNameChange?.(e.target.value)}
                  className="w-full px-3.5 py-1.5 rounded-xl border-2 border-[#5B8267] bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white font-black text-lg focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 shadow-xs"
                  placeholder="Nhập họ và tên..."
                />
              </div>

              <div className="w-full pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-200">
                  Sở thích
                </h3>
                <div className="flex flex-wrap items-center gap-2 pt-0.5 justify-center sm:justify-start">
                  {matchedCategories.length > 0 ? (
                    matchedCategories.map((cat) => {
                      const slugText = (cat.slug || cat.code || "").startsWith("#")
                        ? (cat.slug || cat.code)
                        : `#${cat.slug || cat.code}`;
                      return (
                        <span
                          key={cat.id}
                          className="inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold text-white shadow-xs select-none"
                          style={{
                            backgroundColor: cat.badgeColor,
                          }}
                          title={`${cat.nameVi} - ${cat.description}`}
                        >
                          {slugText}
                        </span>
                      );
                    })
                  ) : (
                    <span className="text-xs text-slate-400 italic">Chưa chọn thể loại nào</span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3 flex-1 pt-0.5">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight sm:pr-24 break-words">
                {profile.name}
              </h1>

              <div className="w-full pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-200">
                  Sở thích
                </h3>

                <div className="flex flex-wrap items-center gap-2 justify-center sm:justify-start">
                  {matchedCategories.length > 0 ? (
                    matchedCategories.map((cat) => {
                      const slugText = (cat.slug || cat.code || "").startsWith("#")
                        ? (cat.slug || cat.code)
                        : `#${cat.slug || cat.code}`;
                      return (
                        <span
                          key={cat.id}
                          className="inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold text-white shadow-xs transition-all hover:scale-105 select-none"
                          style={{
                            backgroundColor: cat.badgeColor,
                          }}
                          title={`${cat.nameVi} - ${cat.description}`}
                        >
                          {slugText}
                        </span>
                      );
                    })
                  ) : (
                    <span className="text-xs text-slate-400 italic">Chưa chọn thể loại nội dung học tập</span>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Phần dưới: Thông tin trình độ & Hồ sơ học tập */}
      <div className="relative z-10 flex-1 flex flex-col justify-between gap-4 pt-5 border-t border-slate-200 dark:border-slate-800">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-[#5B8267]" />
            <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
              Hồ sơ & Trình độ học tập
            </h3>
          </div>

          <div className="space-y-3">
            {/* Trình độ JLPT */}
            <div>
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1.5">
                Cấp độ tiếng Nhật hiện tại
              </label>
              <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e]/80 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <span>{profile.currentLevel}</span>
                <span className="text-[11px] font-bold text-[#E8A33D]">
                  Level hiện tại
                </span>
              </div>
            </div>

            {/* Mục tiêu */}
            <div>
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1.5">
                Mục tiêu luyện tập mỗi ngày
              </label>
              <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e]/80 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <span>{profile.dailyLearningMinutes || 20} phút / ngày</span>
              </div>
            </div>
          </div>
        </div>

        {/* Chân card: Thống kê gọn hoặc nút Hủy / Lưu thay đổi */}
        {isEditing ? (
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5 animate-in fade-in duration-200">
            <button
              type="button"
              onClick={onCancelEdit}
              disabled={isSaving}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-[#0e161e] border-2 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 font-bold text-xs shadow-xs transition-all active:scale-98 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <X className="w-3.5 h-3.5" />
              <span>Hủy</span>
            </button>
            <button
              type="button"
              onClick={onSaveEdit}
              disabled={isSaving}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d7057] text-white font-extrabold text-xs shadow-md shadow-[#5B8267]/25 hover:shadow-lg transition-all active:scale-98 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang lưu...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                  <span>Lưu thay đổi</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-500 dark:text-slate-400">
              Tham gia: {profile.joinedDate || "Mới tham gia"}
            </span>
            <span className="font-bold text-slate-700 dark:text-slate-300">
              {matchedCategories.length} thể loại yêu thích
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
