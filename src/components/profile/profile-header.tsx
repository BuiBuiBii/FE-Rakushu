"use client";

import React, { useState, useRef } from "react";
import { Bot, Edit3, Check, X, Camera, Upload } from "lucide-react";
import { UserProfile } from "@/types/profile";
import { SubscriptionItem } from "@/types/subscription-api";
import { cn } from "@/lib/utils";

interface ProfileHeaderProps {
  profile: UserProfile;
  activeSubscription?: SubscriptionItem | null;
  isEditing?: boolean;
  draftName?: string;
  draftBio?: string;
  draftAvatar?: string;
  onDraftNameChange?: (name: string) => void;
  onDraftBioChange?: (bio: string) => void;
  onAvatarChange?: () => void;
  onAvatarFileSelect?: (file: File) => void;
  onStartEdit?: () => void;
  onSaveEdit?: () => void;
  onCancelEdit?: () => void;
  onOpenEditModal?: () => void;
  onSelectSubscriptionTab?: () => void;
}

const WEEK_DAYS = [
  { key: "mon", label: "Mon", fullName: "Thứ Hai" },
  { key: "tue", label: "Tue", fullName: "Thứ Ba" },
  { key: "wed", label: "Wed", fullName: "Thứ Tư" },
  { key: "thu", label: "Thu", fullName: "Thứ Năm" },
  { key: "fri", label: "Fri", fullName: "Thứ Sáu", isToday: true },
  { key: "sat", label: "Sat", fullName: "Thứ Bảy" },
  { key: "sun", label: "Sun", fullName: "Chủ Nhật" },
];

const AI_CIRCLE_METRICS = [
  {
    id: "ai-explanation",
    title: "Hỏi Trợ lý AI",
    subTitle: "Giải thích câu & ngữ cảnh",
    valueText: "82/100",
    unitText: "lượt",
    used: 82,
    total: 100,
    percentage: 82,
    color: "#5B8267", // 🟢 Xanh matcha
    remainingText: "Còn 18 lượt",
  },
  {
    id: "ai-video",
    title: "Nạp video AI",
    subTitle: "Xử lý & bóc tách phụ đề",
    valueText: "6/10",
    unitText: "video",
    used: 6,
    total: 10,
    percentage: 60,
    color: "#2E90D9", // 🔵 Xanh trời
    remainingText: "Còn 4 video",
  },
  {
    id: "ai-shadowing",
    title: "Phát âm & Shadowing",
    subTitle: "Chấm điểm phát âm đa vai",
    valueText: "45/60",
    unitText: "phút",
    used: 45,
    total: 60,
    percentage: 75,
    color: "#E8A33D", // 🟠 Cam mật ong
    remainingText: "Còn 15 phút",
  },
];

const CircularProgress: React.FC<{
  size?: number;
  strokeWidth?: number;
  percentage: number;
  color: string;
  valueText: string;
  unitText: string;
}> = ({
  size = 58,
  strokeWidth = 4.2,
  percentage,
  color,
  valueText,
  unitText,
}) => {
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (percentage / 100) * circumference;

    return (
      <div
        className="relative flex items-center justify-center shrink-0"
        style={{ width: size, height: size }}
      >
        <svg
          className="w-full h-full -rotate-90 transform"
          viewBox={`0 0 ${size} ${size}`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-100 dark:text-slate-800"
            fill="transparent"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-700 ease-out"
            fill="transparent"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center select-none pointer-events-none">
          <span className="text-xs sm:text-[13px] font-black text-slate-900 dark:text-white leading-none">
            {valueText}
          </span>
          <span className="text-[10px] font-semibold text-slate-400 leading-tight mt-1">
            {unitText}
          </span>
        </div>
      </div>
    );
  };

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  profile,
  activeSubscription,
  isEditing = false,
  draftName = profile.name,
  draftBio = profile.bio,
  draftAvatar = profile.avatar,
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onAvatarFileSelect) {
      onAvatarFileSelect(file);
    }
    if (e.target) e.target.value = "";
  };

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

  const BRAND_COLORS = [
    "#5B8267",
    "#2E90D9",
    "#E8A33D",
    "#8E44AD",
    "#E74C3C",
    "#3498DB",
  ];

  // Map dữ liệu thật từ activeSubscription.subscriptionUsages
  const usages = activeSubscription?.subscriptionUsages || [];
  const metrics =
    usages.length > 0
      ? usages.map((usage, idx) => {
          const title =
            usage.feature?.name || usage.feature?.code || "Tính năng AI";
          const used = usage.usedValue || 0;
          const total = usage.maxValue || 0;
          const percentage =
            total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0;
          const color = BRAND_COLORS[idx % BRAND_COLORS.length];

          // Xác định đơn vị (unit)
          let unitText = "lượt";
          const codeUpper = (usage.feature?.code || "").toUpperCase();
          const nameUpper = (usage.feature?.name || "").toUpperCase();
          if (codeUpper.includes("VIDEO") || nameUpper.includes("VIDEO")) {
            unitText = "video";
          } else if (
            codeUpper.includes("SHADOWING") ||
            codeUpper.includes("PRONUNCIATION") ||
            nameUpper.includes("SHADOWING")
          ) {
            unitText = "phút";
          } else if (codeUpper.includes("QUIZ") || nameUpper.includes("QUIZ")) {
            unitText = "bài";
          } else {
            unitText = "lượt";
          }

          const remaining = Math.max(0, total - used);
          const remainingText =
            total > 0 ? `Còn ${remaining} ${unitText}` : "Không giới hạn";
          const valueText = total > 0 ? `${used}/${total}` : `${used}`;

          return {
            id: usage.id || `usage-${idx}`,
            title,
            valueText,
            unitText,
            used,
            total,
            percentage,
            color,
            remainingText,
          };
        })
      : AI_CIRCLE_METRICS;

  const periodText = activeSubscription?.endAt
    ? `Hạn mức đến ${new Date(activeSubscription.endAt).toLocaleDateString("vi-VN")}`
    : "Hạn mức tháng 10/2026";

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
          PRO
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

        {/* Cột phải: Toàn bộ phần bên phải Avatar - Gồm Tên ở trên và Thanh Streak kéo dài ngang ở dưới (Chuẩn bản phác thảo) */}
        <div className="flex-1 min-w-0 w-full flex flex-col justify-between gap-4">
          {/* Hàng trên: Họ tên, Giới thiệu + Nút Lưu/Hủy khi edit */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-center md:text-left">
            {isEditing ? (
              <div className="space-y-2.5 flex-1 w-full">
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

                <div className="w-full">
                  <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
                    Mục tiêu học tập &amp; Giới thiệu bản thân
                  </label>
                  <textarea
                    rows={2}
                    value={draftBio}
                    onChange={(e) => onDraftBioChange?.(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border-2 border-slate-300 dark:border-slate-700 focus:border-[#5B8267] bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 shadow-xs resize-none leading-relaxed"
                    placeholder="Nhập mục tiêu học tập (ví dụ: Đạt JLPT N2 vào tháng 12)..."
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-1 flex-1">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {profile.name}
                </h1>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-medium leading-relaxed max-w-full">
                  {profile.bio}
                </p>
              </div>
            )}
          </div>

          {/* Hàng dưới: Khối AI USAGE TRACK + CÁC CIRCLE GRAPH HẠN MỨC AI (Thay thế tính năng streak theo yêu cầu) */}
          <div className="w-full bg-white/70 dark:bg-slate-900/60 backdrop-blur-md rounded-2xl border border-slate-200/90 dark:border-slate-750 p-4 sm:p-5 flex flex-col gap-4 transition-all shadow-xs">
            {/* Top row: Bên trái là AI Usage info | Bên phải là Mon -> Sun giữ nguyên */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full pb-3 border-b border-slate-200/70 dark:border-slate-800">
              {/* Bên trái: Icon AI Engine + Tiêu đề AI Usage Track (Đã bỏ chữ chu kỳ và làm mới sau mấy ngày) */}
              <div className="flex items-center gap-3 shrink-0">
                <div className="w-10 h-10 rounded-xl bg-[#5B8267]/15 border border-[#5B8267]/30 flex items-center justify-center text-[#5B8267] shrink-0 shadow-2xs">
                  <Bot className="w-5 h-5 text-[#5B8267]" />
                </div>

                <div className="text-left">
                  <h2 className="text-xl md:text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                    AI Usage Track
                  </h2>
                  <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                    {periodText}
                  </p>
                </div>
              </div>

              {/* Bên phải: Mon -> Sun check-in - Kéo dài sang bên trái, giãn đều cân đối đẹp mắt */}
              <div className="flex-1 max-w-full sm:max-w-xl md:max-w-2xl flex items-center justify-between ml-4 sm:ml-8 md:ml-12">
                {WEEK_DAYS.map((day) => {
                  const isDone = checkedDays[day.key];
                  return (
                    <div key={day.key} className="flex flex-col items-center gap-1.5 flex-1 min-w-0">
                      <div
                        className={cn(
                          "w-8.5 h-8.5 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center text-xs font-bold transition-all shrink-0 select-none",
                          isDone
                            ? "bg-rose-500 text-white shadow-xs shadow-rose-200 dark:shadow-none hover:scale-105"
                            : "bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-400"
                        )}
                        title={isDone ? `Đã điểm danh ${day.fullName}` : `Chưa điểm danh ${day.fullName}`}
                      >
                        {isDone ? (
                          <Check className="w-4 h-4 md:w-4.5 md:h-4.5 stroke-[3]" />
                        ) : (
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                        )}
                      </div>
                      <span
                        className={cn(
                          "text-[10px] sm:text-[11px] md:text-xs font-semibold tracking-tight text-center",
                          isDone
                            ? "text-slate-700 dark:text-slate-200 font-bold"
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

            {/* Bottom row: Circle Graphs cho các hạn mức AI (Cuộn chuột ngang để xem tất cả chức năng) */}
            <div className="flex items-center gap-3 w-full overflow-x-auto pb-2 pt-0.5 scrollbar-thin">
              {metrics.map((item) => (
                <div
                  key={item.id}
                  className="bg-white/90 dark:bg-slate-800/80 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-3.5 sm:p-4 flex items-center gap-3.5 shadow-2xs hover:shadow-xs transition-all min-w-[240px] sm:min-w-[260px] md:min-w-[280px] shrink-0"
                >
                  <CircularProgress
                    size={58}
                    strokeWidth={4.2}
                    percentage={item.percentage}
                    color={item.color}
                    valueText={item.valueText}
                    unitText={item.unitText}
                  />

                  <div className="min-w-0 flex-1">
                    <h4
                      className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug truncate"
                      title={item.title}
                    >
                      {item.title}
                    </h4>
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-1 text-[11px]">
                      <span
                        className="font-black"
                        style={{ color: item.color }}
                      >
                        {item.percentage}%
                      </span>
                      <span className="text-slate-400 font-medium">
                        đã dùng · {item.remainingText}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Hai nút Hủy và Lưu thay đổi nằm ở dưới AI Usage Track */}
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
