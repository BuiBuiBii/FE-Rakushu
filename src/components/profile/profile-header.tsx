"use client";

import React from "react";
import Link from "next/link";
import { Flame, Edit3, Heart, Check, X, Camera } from "lucide-react";
import { UserProfile } from "@/types/profile";

interface ProfileHeaderProps {
  profile: UserProfile;
  isEditing?: boolean;
  draftName?: string;
  draftBio?: string;
  draftAvatar?: string;
  onDraftNameChange?: (name: string) => void;
  onDraftBioChange?: (bio: string) => void;
  onAvatarChange?: () => void;
  onStartEdit?: () => void;
  onSaveEdit?: () => void;
  onCancelEdit?: () => void;
  onOpenEditModal?: () => void;
}

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  profile,
  isEditing = false,
  draftName = profile.name,
  draftBio = profile.bio,
  draftAvatar = profile.avatar,
  onDraftNameChange,
  onDraftBioChange,
  onAvatarChange,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onOpenEditModal,
}) => {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#5B8267]/10 via-[#2E90D9]/10 to-[#E8A33D]/10 dark:from-slate-850 dark:via-slate-850 dark:to-slate-900 border border-[#5B8267]/20 dark:border-slate-750 p-6 sm:p-8 shadow-xs">
      {/* Decorative ambient blurred orbs in the 3 core brand colors */}
      <div className="absolute -top-14 -right-14 w-52 h-52 bg-[#5B8267]/15 dark:bg-[#5B8267]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-10 -left-10 w-44 h-44 bg-[#2E90D9]/15 dark:bg-[#2E90D9]/10 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute top-1/2 left-1/3 w-36 h-36 bg-[#E8A33D]/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-6">
        {/* Left: Avatar + Details */}
        <div className="flex flex-col sm:flex-row items-center gap-5 sm:gap-6 text-center sm:text-left flex-1 min-w-0">
          {/* Avatar with Level Badge */}
          <div className="relative shrink-0 group">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-4 border-white dark:border-slate-800 shadow-md ring-2 ring-[#5B8267]/40 bg-white dark:bg-slate-800 relative">
              <img
                src={isEditing ? draftAvatar : profile.avatar}
                alt={profile.name}
                className="w-full h-full object-cover"
              />
              {isEditing && (
                <button
                  type="button"
                  onClick={onAvatarChange}
                  className="absolute inset-0 bg-black/45 hover:bg-black/60 text-white flex flex-col items-center justify-center gap-1 transition-all cursor-pointer"
                  title="Bấm để đổi ảnh đại diện mẫu"
                >
                  <Camera className="w-5 h-5" />
                  <span className="text-[10px] font-extrabold tracking-wide">Đổi ảnh</span>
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

          {/* User Info */}
          <div className="space-y-2 flex-1 min-w-0">
            {isEditing ? (
              <div className="space-y-2.5 max-w-xl">
                <div>
                  <label className="text-[11px] font-bold text-[#5B8267] flex items-center gap-1 mb-1">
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

                <div>
                  <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
                    Mục tiêu học tập &amp; Giới thiệu bản thân
                  </label>
                  <textarea
                    rows={2}
                    value={draftBio}
                    onChange={(e) => onDraftBioChange?.(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-700 focus:border-[#5B8267] bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium text-xs focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 shadow-xs resize-none leading-relaxed"
                    placeholder="Nhập mục tiêu học tập (ví dụ: Đạt JLPT N2 vào tháng 12)..."
                  />
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-center sm:justify-start gap-2">
                  <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                    {profile.name}
                  </h1>
                </div>

                {/* Learning Goal / Bio */}
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-medium max-w-xl leading-relaxed">
                  {profile.bio}
                </p>
              </>
            )}

            {/* Streak - Chỉ hiển thị chuỗi ngày học không dùng progress bar */}
            <div className="inline-flex items-center gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9A5C05] dark:text-[#E8A33D]">
                <Flame className="w-4 h-4 text-[#E8A33D] fill-[#E8A33D]" />
                <span>Chuỗi ngày học (Streak):</span>
              </span>
              <span className="font-black text-xs sm:text-sm text-[#9A5C05] dark:text-[#E8A33D] bg-[#E8A33D]/15 px-2.5 py-0.5 rounded-full border border-[#E8A33D]/30">
                {profile.streakDays} ngày
              </span>
            </div>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="shrink-0 flex items-center justify-center sm:justify-end sm:self-center flex-wrap gap-2.5">
          {isEditing ? (
            <>
              {/* Nút Hủy bỏ chỉnh sửa */}
              <button
                type="button"
                onClick={onCancelEdit}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 font-bold text-xs shadow-xs transition-all active:scale-98 cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Hủy</span>
              </button>

              {/* Nút Lưu thay đổi */}
              <button
                type="button"
                onClick={onSaveEdit}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4d7057] text-white font-extrabold text-xs shadow-md shadow-[#5B8267]/25 hover:shadow-lg transition-all active:scale-98 cursor-pointer"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>Lưu thay đổi</span>
              </button>
            </>
          ) : (
            <>
              {/* Tùy chỉnh sở thích - Cam mật ong (#E8A33D) accent */}
              <Link
                href="/profile/interests"
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/90 hover:bg-white dark:bg-slate-800/90 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs border border-[#E8A33D]/40 hover:border-[#E8A33D] shadow-2xs hover:shadow-xs transition-all duration-200 active:scale-98"
                title="Mở trang tùy chỉnh sở thích nội dung và xem video mẫu"
              >
                <Heart className="w-3.5 h-3.5 text-[#E8A33D] fill-[#E8A33D]/20" />
                <span>Tùy chỉnh sở thích</span>
              </Link>

              {/* Chỉnh sửa hồ sơ - Xanh matcha (#5B8267) accent */}
              <button
                type="button"
                onClick={onStartEdit || onOpenEditModal}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/90 hover:bg-white dark:bg-slate-800/90 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs border border-[#5B8267]/40 hover:border-[#5B8267] shadow-2xs hover:shadow-xs transition-all duration-200 active:scale-98 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Chỉnh sửa hồ sơ</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

