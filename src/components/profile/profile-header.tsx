"use client";

import React, { useState } from "react";
import { Flame, Edit3, Check, X, Camera, Crown } from "lucide-react";
import { UserProfile } from "@/types/profile";
import { cn } from "@/lib/utils";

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
  onSelectSubscriptionTab?: () => void;
}

const WEEK_DAYS = [
  { key: "mon", label: "T2", fullName: "Thứ Hai" },
  { key: "tue", label: "T3", fullName: "Thứ Ba" },
  { key: "wed", label: "T4", fullName: "Thứ Tư" },
  { key: "thu", label: "T5", fullName: "Thứ Năm" },
  { key: "fri", label: "T6", fullName: "Thứ Sáu", isToday: true },
  { key: "sat", label: "T7", fullName: "Thứ Bảy" },
  { key: "sun", label: "CN", fullName: "Chủ Nhật" },
];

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
  onSelectSubscriptionTab,
}) => {
  // Trạng thái điểm danh tuần: T2 -> T6 đã điểm danh, T7 & CN chưa
  const [checkedDays] = useState<{ [key: string]: boolean }>({
    mon: true,
    tue: true,
    wed: true,
    thu: true,
    fri: true,
    sat: false,
    sun: false,
  });

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#5B8267]/10 via-[#2E90D9]/10 to-[#E8A33D]/10 dark:from-slate-850 dark:via-slate-850 dark:to-slate-900 border border-[#5B8267]/20 dark:border-slate-750 p-6 sm:p-8 shadow-xs">
      {/* Decorative ambient blurred orbs in the 3 core brand colors */}
      <div className="absolute -top-14 -right-14 w-52 h-52 bg-[#5B8267]/15 dark:bg-[#5B8267]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-10 -left-10 w-44 h-44 bg-[#2E90D9]/15 dark:bg-[#2E90D9]/10 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute top-1/2 left-1/3 w-36 h-36 bg-[#E8A33D]/10 rounded-full blur-3xl pointer-events-none" />

      {/* Góc trên cùng bên phải: Badge Subscription mà người dùng đã mua */}
      <div className="absolute top-5 right-5 sm:top-6 sm:right-6 z-20">
        <button
          type="button"
          onClick={onSelectSubscriptionTab}
          title="Xem chi tiết gói đăng ký Immersion Pro"
          className="group inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-[#5B8267]/35 dark:border-[#5B8267]/40 shadow-xs hover:shadow-md hover:border-[#5B8267] transition-all duration-200 cursor-pointer active:scale-95"
        >
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#5B8267] opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#5B8267]" />
          </span>

          <div className="flex items-center gap-1.5">
            <Crown className="w-3.5 h-3.5 text-[#E8A33D] shrink-0" />
            <span className="text-xs font-black text-[#2D3436] dark:text-neutral-100 group-hover:text-[#5B8267] transition-colors">
              {profile.subscriptionPlan || "Immersion Pro"}
            </span>
          </div>

          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 dark:bg-[#5B8267]/20">
            PRO
          </span>
        </button>
      </div>

      <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-6">
        {/* Cột trái: Avatar + Level badge + Nút chỉnh sửa dưới avatar */}
        <div className="flex flex-col items-center gap-2.5 shrink-0 mx-auto md:mx-0">
          <div className="relative group">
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

          {/* Nút Chỉnh sửa hồ sơ đặt ngay dưới Avatar */}
          {!isEditing && (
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

        {/* Cột phải: Toàn bộ phần bên phải Avatar - Gồm Tên ở trên và Thanh Streak kéo dài ngang ở dưới (Chuẩn bản phác thảo) */}
        <div className="flex-1 min-w-0 w-full flex flex-col justify-between gap-4">
          {/* Hàng trên: Họ tên, Giới thiệu + Nút Lưu/Hủy khi edit */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-center md:text-left">
            {isEditing ? (
              <div className="space-y-2 flex-1 max-w-xl mx-auto md:mx-0">
                <div>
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

                <div>
                  <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
                    Mục tiêu học tập &amp; Giới thiệu bản thân
                  </label>
                  <textarea
                    rows={2}
                    value={draftBio}
                    onChange={(e) => onDraftBioChange?.(e.target.value)}
                    className="w-full px-3.5 py-1.5 rounded-xl border-2 border-slate-300 dark:border-slate-700 focus:border-[#5B8267] bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium text-xs focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 shadow-xs resize-none leading-relaxed"
                    placeholder="Nhập mục tiêu học tập (ví dụ: Đạt JLPT N2 vào tháng 12)..."
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-1 flex-1">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {profile.name}
                </h1>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-medium leading-relaxed max-w-2xl">
                  {profile.bio}
                </p>
              </div>
            )}

            {/* Actions khi edit */}
            {isEditing && (
              <div className="shrink-0 flex items-center justify-center sm:justify-end gap-2 pt-1 sm:mr-44">
                <button
                  type="button"
                  onClick={onCancelEdit}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 font-bold text-xs shadow-xs transition-all active:scale-98 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Hủy</span>
                </button>
                <button
                  type="button"
                  onClick={onSaveEdit}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d7057] text-white font-extrabold text-xs shadow-md shadow-[#5B8267]/25 hover:shadow-lg transition-all active:scale-98 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                  <span>Lưu thay đổi</span>
                </button>
              </div>
            )}
          </div>

          {/* Hàng dưới: Khối STREAK KÉO DÀI BỀ NGANG SANG PHẢI (Hòa cùng màu Profile Header, giữ nguyên viền border) */}
          <div className="w-full bg-white/30 dark:bg-white/5 backdrop-blur-xs rounded-2xl border border-slate-300/80 dark:border-slate-700/80 p-3 sm:p-4 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 transition-all">
            {/* Bên trái: Ngọn lửa + Kế bên là số ngày đã tham gia */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-amber-500/20 border border-amber-500/35 flex items-center justify-center text-amber-500 shrink-0 shadow-2xs">
                <Flame className="w-5 h-5 sm:w-6 sm:h-6 fill-amber-500 text-amber-500 animate-pulse" />
              </div>

              <div className="text-left">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                    {profile.streakDays}
                  </span>
                  <span className="text-xs sm:text-sm font-extrabold text-amber-600 dark:text-amber-400">
                    ngày liên tục
                  </span>
                </div>
                <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                  Chuỗi ngày học (Streak)
                </p>
              </div>
            </div>

            {/* Bên phải: Thứ mấy để check-in (T2 -> CN) dãn đều sang bên phải */}
            <div className="flex-1 max-w-full sm:max-w-xs md:max-w-sm lg:max-w-md flex items-center justify-between gap-1 sm:gap-1.5 sm:ml-auto w-full sm:w-auto">
              {WEEK_DAYS.map((day) => {
                const isDone = checkedDays[day.key];
                return (
                  <div key={day.key} className="flex flex-col items-center gap-1 flex-1 min-w-0">
                    <div
                      className={cn(
                        "w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[11px] font-bold transition-all shrink-0 select-none",
                        isDone
                          ? "bg-rose-500 text-white shadow-sm shadow-rose-200 dark:shadow-none"
                          : day.isToday
                          ? "bg-amber-500/15 border-2 border-amber-500 text-amber-600 dark:text-amber-400 font-black"
                          : "bg-white/40 dark:bg-white/5 border border-slate-300/60 dark:border-slate-700/60 text-slate-400"
                      )}
                      title={isDone ? `Đã check-in ${day.fullName}` : `Chưa check-in ${day.fullName}`}
                    >
                      {isDone ? (
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      ) : day.isToday ? (
                        <span className="text-[8px] font-extrabold">H.nay</span>
                      ) : (
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                      )}
                    </div>
                    <span
                      className={cn(
                        "text-[10px] font-bold tracking-tight text-center",
                        isDone
                          ? "text-slate-700 dark:text-slate-200"
                          : "text-slate-400 dark:text-slate-500"
                      )}
                    >
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
