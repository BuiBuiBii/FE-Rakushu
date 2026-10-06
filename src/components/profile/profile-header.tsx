"use client";

import React from "react";
import Link from "next/link";
import { Flame, Edit3, Heart, PieChart } from "lucide-react";
import { UserProfile } from "@/types/profile";

interface ProfileHeaderProps {
  profile: UserProfile;
  onOpenEditModal: () => void;
}

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  profile,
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
        <div className="flex flex-col sm:flex-row items-center gap-5 sm:gap-6 text-center sm:text-left">
          {/* Avatar with Level Badge */}
          <div className="relative shrink-0">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-4 border-white dark:border-slate-800 shadow-md ring-2 ring-[#5B8267]/40 bg-white dark:bg-slate-800">
              <img
                src={profile.avatar}
                alt={profile.name}
                className="w-full h-full object-cover"
              />
            </div>

            {/* JLPT Target Level badge - Cam mật ong (#E8A33D) */}
            <div
              className="absolute -bottom-1 -right-1 px-2.5 py-0.5 rounded-full bg-[#E8A33D] text-white border-2 border-white dark:border-slate-800 font-black text-xs shadow-xs flex items-center gap-1"
              title={`Trình độ mục tiêu: ${profile.jlptTarget}`}
            >
              <span>{profile.jlptTarget}</span>
            </div>
          </div>

          {/* User Info */}
          <div className="space-y-2">
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                {profile.name}
              </h1>
              {/* Pro Learner - Xanh matcha (#5B8267) */}
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400">
                PRO LEARNER
              </span>
            </div>

            {/* Learning Goal / Bio */}
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-medium max-w-xl leading-relaxed">
              {profile.bio}
            </p>

            {/* Streak Progress Bar - Chỉ hiển thị ngày streak */}
            <div className="w-full max-w-xs space-y-1.5 pt-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-[#9A5C05] dark:text-[#E8A33D]">
                <span className="inline-flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-[#E8A33D] fill-[#E8A33D]" />
                  <span>Chuỗi ngày học (Streak)</span>
                </span>
                <span className="font-extrabold text-xs sm:text-sm">{profile.streakDays} ngày</span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#E8A33D]/20 dark:bg-[#E8A33D]/30 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#E8A33D] to-[#F59E0B] transition-all duration-500 shadow-xs"
                  style={{
                    width: `${Math.min(100, Math.max(15, (profile.streakDays / 30) * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="shrink-0 flex items-center justify-center sm:justify-end sm:self-center flex-wrap gap-2">
          {/* Xem chi tiết & thể loại - Xanh trời (#2E90D9) accent, styled like Chỉnh sửa hồ sơ button */}
          <Link
            href="/profile/stats"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/90 hover:bg-white dark:bg-slate-800/90 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs border border-[#2E90D9]/40 hover:border-[#2E90D9] shadow-2xs hover:shadow-xs transition-all duration-200 active:scale-98"
            title="Xem biểu đồ tròn và danh sách video đã học theo thể loại"
          >
            <PieChart className="w-3.5 h-3.5 text-[#2E90D9]" />
            <span>Xem chi tiết & thể loại</span>
          </Link>

          {/* Tùy chỉnh sở thích - Cam mật ong (#E8A33D) accent */}
          <Link
            href="/profile/interests"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/90 hover:bg-white dark:bg-slate-800/90 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs border border-[#E8A33D]/40 hover:border-[#E8A33D] shadow-2xs hover:shadow-xs transition-all duration-200 active:scale-98"
            title="Mở trang tùy chỉnh sở thích nội dung và xem video mẫu"
          >
            <Heart className="w-3.5 h-3.5 text-[#E8A33D] fill-[#E8A33D]/20" />
            <span>Tùy chỉnh sở thích</span>
          </Link>

          {/* Chỉnh sửa hồ sơ - Xanh matcha (#5B8267) accent */}
          <button
            type="button"
            onClick={onOpenEditModal}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/90 hover:bg-white dark:bg-slate-800/90 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs border border-[#5B8267]/40 hover:border-[#5B8267] shadow-2xs hover:shadow-xs transition-all duration-200 active:scale-98"
          >
            <Edit3 className="w-3.5 h-3.5 text-[#5B8267]" />
            <span>Chỉnh sửa hồ sơ</span>
          </button>
        </div>
      </div>
    </div>
  );
};

