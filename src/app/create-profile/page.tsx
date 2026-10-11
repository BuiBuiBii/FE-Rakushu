"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Sparkles,
  Camera,
  ArrowRight,
  CheckCircle2,
  BookOpen,
  TrendingUp,
  Heart,
  User,
  Compass,
  Check,
  ChevronRight,
  Shield,
  Layers,
  GraduationCap,
} from "lucide-react";
import { TargetLevelBarChart } from "@/components/profile/target-level-bar-chart";
import { CreateProfileInterestsSection } from "@/components/profile/create-profile-interests-section";
import { AVATAR_OPTIONS, MOCK_USER_PROFILE } from "@/services/profile-data";
import { JLPTLevel, UserProfile } from "@/types/profile";
import { cn } from "@/lib/utils";

function CreateProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Lấy email từ query param sau khi verify email thành công
  const emailParam = searchParams.get("email") || "minhhanh.nihon@rakushu.app";

  // State thông tin hồ sơ tân thủ
  const [name, setName] = useState<string>("Minh Hạnh");
  const [bio, setBio] = useState<string>(
    "Mục tiêu: Đạt JLPT N2 vào kỳ thi tới. Mỗi ngày luyện Shadowing và nghe tiếng Nhật tự nhiên! 🌸"
  );
  const [avatarIndex, setAvatarIndex] = useState<number>(0);
  const [currentLevel, setCurrentLevel] = useState<JLPTLevel>("N3");
  const [selectedInterests, setSelectedInterests] = useState<string[]>([
    "anime",
    "vlog",
    "culture",
    "news",
  ]);

  // Trạng thái lưu & hoàn tất
  const [isCompleting, setIsCompleting] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Đổi avatar luân phiên
  const handleCycleAvatar = () => {
    const nextIdx = (avatarIndex + 1) % AVATAR_OPTIONS.length;
    setAvatarIndex(nextIdx);
    showToast("Đã đổi ảnh đại diện mới!");
  };

  // Chọn avatar cụ thể
  const handleSelectAvatar = (idx: number) => {
    setAvatarIndex(idx);
  };

  // Chọn trình độ JLPT
  const handleSelectLevel = (level: JLPTLevel) => {
    setCurrentLevel(level);
    showToast(`Đã chọn trình độ khởi đầu: JLPT ${level}!`);
  };

  // Toggle sở thích thể loại
  const handleToggleInterest = (interestId: string) => {
    if (selectedInterests.includes(interestId)) {
      if (selectedInterests.length <= 1) {
        showToast("Vui lòng chọn ít nhất 1 thể loại bạn quan tâm!");
        return;
      }
      setSelectedInterests(selectedInterests.filter((id) => id !== interestId));
    } else {
      setSelectedInterests([...selectedInterests, interestId]);
    }
  };

  // Hoàn tất tạo profile và chuyển vào ứng dụng
  const handleCompleteProfile = () => {
    if (!name.trim()) {
      showToast("Vui lòng nhập họ và tên của bạn!");
      return;
    }

    setIsCompleting(true);
    showToast("🎉 Chúc mừng! Hồ sơ học tập Rakushu của bạn đã được khởi tạo thành công!");

    // Giả lập lưu vào hệ thống và chuyển đến trang profile
    setTimeout(() => {
      router.push("/profile");
    }, 1200);
  };

  const currentAvatar = AVATAR_OPTIONS[avatarIndex] || AVATAR_OPTIONS[0];

  return (
    <div className="w-full space-y-7 pb-24 animate-in fade-in duration-300">
      {/* 1. Stepper / Onboarding Progress Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 font-black text-xs uppercase tracking-wider">
                Bước 3 / 3 • Thiết lập hồ sơ
              </span>
              <span className="text-xs text-slate-400 font-medium hidden sm:inline">•</span>
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Email đã xác thực
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Tạo hồ sơ học viên Rakushu
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Cá nhân hóa hồ sơ, xác định trình độ xuất phát và chọn các thể loại video bạn yêu thích nhất để Rakushu tối ưu lộ trình.
            </p>
          </div>

          {/* Stepper visual */}
          <div className="flex items-center gap-2 sm:gap-3 text-xs font-bold">
            <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
              <div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-500 flex items-center justify-center text-xs">
                ✓
              </div>
              <span className="hidden sm:inline">Đăng ký</span>
            </div>
            <div className="w-6 h-0.5 bg-emerald-500" />
            <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
              <div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-500 flex items-center justify-center text-xs">
                ✓
              </div>
              <span className="hidden sm:inline">Xác thực</span>
            </div>
            <div className="w-6 h-0.5 bg-[#5B8267]" />
            <div className="flex items-center gap-1.5 text-[#5B8267] dark:text-emerald-300">
              <div className="w-6 h-6 rounded-full bg-[#5B8267] text-white flex items-center justify-center text-xs shadow-xs ring-2 ring-[#5B8267]/30">
                3
              </div>
              <span className="font-extrabold">Tạo hồ sơ</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Profile Header Banner - Thiết kế chuẩn theo layout ProfileHeader của Rakushu */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#5B8267]/10 via-[#2E90D9]/10 to-[#E8A33D]/10 dark:from-slate-850 dark:via-slate-850 dark:to-slate-900 border border-[#5B8267]/20 dark:border-slate-750 p-6 sm:p-8 shadow-xs">
        {/* Decorative ambient blurred orbs */}
        <div className="absolute -top-14 -right-14 w-52 h-52 bg-[#5B8267]/15 dark:bg-[#5B8267]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-44 h-44 bg-[#2E90D9]/15 dark:bg-[#2E90D9]/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute top-1/2 left-1/3 w-36 h-36 bg-[#E8A33D]/10 rounded-full blur-3xl pointer-events-none" />

        {/* Góc trên bên phải: PRO & Email */}
        <div className="absolute top-5 right-5 sm:top-6 sm:right-6 z-20 flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/30 text-xs font-bold tracking-wider">
            PRO
          </span>
        </div>

        <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-6">
          {/* Cột trái: Avatar + Bấm đổi ảnh + Badge Level */}
          <div className="flex flex-col items-center gap-3 shrink-0 mx-auto md:mx-0">
            <div className="relative group">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-4 border-white dark:border-slate-800 shadow-md ring-2 ring-[#5B8267]/40 bg-white dark:bg-slate-800 relative">
                <img
                  src={currentAvatar}
                  alt={name}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={handleCycleAvatar}
                  className="absolute inset-0 bg-black/45 hover:bg-black/60 text-white flex flex-col items-center justify-center gap-1 transition-all cursor-pointer opacity-90 hover:opacity-100"
                  title="Bấm để đổi ảnh đại diện"
                >
                  <Camera className="w-5 h-5" />
                  <span className="text-[10px] font-extrabold tracking-wide">Đổi ảnh</span>
                </button>
              </div>

              {/* JLPT Level Badge */}
              <div
                className="absolute -bottom-1 -right-1 px-2.5 py-0.5 rounded-full bg-[#E8A33D] text-white border-2 border-white dark:border-slate-800 font-black text-xs shadow-xs flex items-center gap-1"
                title={`Trình độ khởi điểm: ${currentLevel}`}
              >
                <span>{currentLevel}</span>
              </div>
            </div>

            {/* Avatar Selector thumbnails */}
            <div className="flex items-center gap-1.5 pt-1">
              {AVATAR_OPTIONS.map((av, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectAvatar(idx)}
                  className={cn(
                    "w-6 h-6 rounded-full overflow-hidden border-2 transition-all cursor-pointer",
                    avatarIndex === idx
                      ? "border-[#5B8267] ring-2 ring-[#5B8267]/30 scale-110"
                      : "border-slate-300 dark:border-slate-700 opacity-60 hover:opacity-100"
                  )}
                  title={`Ảnh đại diện ${idx + 1}`}
                >
                  <img src={av} alt="Avatar option" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          {/* Cột phải: Nhập tên + Bio / Mục tiêu học tập + Email */}
          <div className="flex-1 min-w-0 w-full space-y-4 text-center md:text-left">
            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-[#5B8267] dark:text-emerald-400 flex items-center gap-1.5 mb-1 justify-center md:justify-start">
                  <User className="w-3.5 h-3.5" />
                  <span>Họ và tên hoặc Biệt danh học viên *</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nhập tên của bạn..."
                  className="w-full sm:w-80 px-4 py-2.5 rounded-2xl border-2 border-[#5B8267]/60 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-extrabold text-base focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 shadow-xs"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
                  Mục tiêu học tập &amp; Giới thiệu bản thân
                </label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={2}
                  placeholder="Chia sẻ mục tiêu học tiếng Nhật của bạn..."
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white/90 dark:bg-slate-800/90 text-slate-800 dark:text-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 shadow-2xs resize-none"
                />
              </div>

              {/* Email Pill Badge */}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-1 text-xs">
                <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-mono font-medium">
                  {emailParam}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold border border-emerald-500/20 text-[11px]">
                  Tài khoản học viên mới
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Mục 1: Trình độ hiện tại JLPT (N5 → N1) - Tái sử dụng TargetLevelBarChart với layout chuẩn */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 px-1">
          <div className="w-7 h-7 rounded-lg bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center font-bold">
            <GraduationCap className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight">
              1. Trình độ tiếng Nhật khởi điểm &amp; Mục tiêu
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Nhấp vào bất kỳ cột nào trên biểu đồ để chọn cấp độ phù hợp nhất với khả năng hiện tại của bạn.
            </p>
          </div>
        </div>

        <TargetLevelBarChart
          currentLevel={currentLevel}
          totalImmersionHours={currentLevel === "N5" ? 20 : currentLevel === "N4" ? 120 : currentLevel === "N3" ? 280 : currentLevel === "N2" ? 420 : 650}
          totalVocabLearned={currentLevel === "N5" ? 300 : currentLevel === "N4" ? 950 : currentLevel === "N3" ? 2100 : currentLevel === "N2" ? 4300 : 7800}
          totalShadowingCount={currentLevel === "N5" ? 5 : currentLevel === "N4" ? 20 : currentLevel === "N3" ? 45 : currentLevel === "N2" ? 80 : 120}
          isEditing={true}
          onSelectCurrentLevel={handleSelectLevel}
        />
      </div>

      {/* 4. Mục 2: Sở thích nội dung & Video theo thể loại - Thiết kế riêng cho trang tạo Profile */}
      <CreateProfileInterestsSection
        selectedInterests={selectedInterests}
        onToggleInterest={handleToggleInterest}
      />

      {/* 5. Sticky Bottom Action Bar - Nút hoàn tất tạo profile */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 py-3.5 px-4 sm:px-8 shadow-xl">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#5B8267] animate-pulse" />
              <span className="font-bold text-slate-700 dark:text-slate-200">
                Trình độ: <strong className="text-[#5B8267]">{currentLevel}</strong>
              </span>
            </div>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <span className="text-slate-500 dark:text-slate-400 font-medium">
              Đã chọn <strong className="text-slate-900 dark:text-white">{selectedInterests.length}</strong> thể loại nội dung
            </span>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => router.push("/profile")}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-2xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Bỏ qua bước này
            </button>

            <button
              type="button"
              onClick={handleCompleteProfile}
              disabled={isCompleting}
              className="flex-1 sm:flex-none px-6 py-2.5 rounded-2xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-extrabold shadow-md shadow-[#5B8267]/25 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {isCompleting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Đang khởi tạo hồ sơ...</span>
                </>
              ) : (
                <>
                  <span>Hoàn tất tạo hồ sơ &amp; Bắt đầu học ngay</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Toast thông báo */}
      {toastMessage && (
        <div className="fixed bottom-20 right-6 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl border border-slate-700 animate-in fade-in slide-in-from-bottom-2 duration-200 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

export default function CreateProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full flex items-center justify-center text-xs text-slate-400">
          Đang tải trang thiết lập hồ sơ...
        </div>
      }
    >
      <CreateProfileContent />
    </Suspense>
  );
}
