"use client";

import React, { useState, useEffect, Suspense, useRef } from "react";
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
  Upload,
} from "lucide-react";
import { SetupProfileLevelSelector } from "@/components/profile/setup-profile-level-selector";
import { CreateProfileInterestsSection } from "@/components/profile/create-profile-interests-section";
import { AVATAR_OPTIONS } from "@/services/profile-data";
import {
  JLPTLevel,
  UserProfile,
  CreateProfileRequest,
  LearnerProfileResponse,
  ContentCategoryItem,
  ProficiencyLevelItem,
} from "@/types/profile";
import { profileApi, getAccessToken } from "@/api";
import { cn } from "@/lib/utils";

function CreateProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Lấy email từ query param hoặc profile thực tế
  const [email, setEmail] = useState<string>(() => searchParams.get("email") || "");

  // State thông tin hồ sơ tân thủ
  const [name, setName] = useState<string>(() => searchParams.get("name") || searchParams.get("fullName") || "");
  const [bio, setBio] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string>(AVATAR_OPTIONS[0]);

  // Master data từ API
  const [levels, setLevels] = useState<ProficiencyLevelItem[]>([]);
  const [categories, setCategories] = useState<ContentCategoryItem[]>([]);

  // Lựa chọn hiện tại (sử dụng ID thật từ Backend)
  const [selectedLevelId, setSelectedLevelId] = useState<string>("");
  const [currentLevel, setCurrentLevel] = useState<JLPTLevel>("N5");
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [isLoadingMasterData, setIsLoadingMasterData] = useState<boolean>(true);

  // Guard chống duplicate request khi render hoặc React StrictMode
  const hasInitializedRef = useRef(false);

  // Khởi tạo toàn bộ dữ liệu (Master Data & User Profile) duy nhất 1 lần
  useEffect(() => {
    if (hasInitializedRef.current) return;
    hasInitializedRef.current = true;

    const initializePageData = async () => {
      try {
        const token = getAccessToken();
        const promises: [
          Promise<ProficiencyLevelItem[]>,
          Promise<ContentCategoryItem[]>,
          Promise<LearnerProfileResponse | null>
        ] = [
          profileApi.getProficiencyLevels(),
          profileApi.getContentCategories(),
          token
            ? profileApi.getProfile<LearnerProfileResponse>().catch(() => null)
            : Promise.resolve(null),
        ];

        const [levelsRes, catsRes, userProfile] = await Promise.all(promises);

        setLevels(levelsRes);
        setCategories(catsRes);

        // Nạp thông tin user profile nếu đã có
        if (userProfile) {
          if (userProfile.fullName) setName((prev) => prev || userProfile.fullName);
          if (userProfile.email) setEmail((prev) => prev || userProfile.email);
          if (userProfile.profile?.avatar) setAvatarUrl(userProfile.profile.avatar);
          if (userProfile.profile?.level?.id) {
            setSelectedLevelId(userProfile.profile.level.id);
            if (userProfile.profile.level.code) {
              setCurrentLevel(userProfile.profile.level.code as JLPTLevel);
            }
          }
          if (userProfile.profile?.interests && userProfile.profile.interests.length > 0) {
            const interestIds = userProfile.profile.interests
              .map((i) => i.content?.id)
              .filter(Boolean) as string[];
            if (interestIds.length > 0) setSelectedInterests(interestIds);
          }
        } else {
          // Mặc định chọn level N5 nếu chưa có levelId
          const defaultLevel = levelsRes.find((l) => l.code === "N5") || levelsRes[0];
          if (defaultLevel) {
            setSelectedLevelId((prev) => prev || defaultLevel.id);
            setCurrentLevel((prev) => prev || (defaultLevel.code as JLPTLevel));
          }
        }
      } catch (err) {
        console.error("Lỗi khi nạp dữ liệu khởi tạo:", err);
      } finally {
        setIsLoadingMasterData(false);
      }
    };

    initializePageData();
  }, []);

  // Ref cho input file upload ảnh đại diện
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Trạng thái lưu & hoàn tất
  const [isCompleting, setIsCompleting] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Kích hoạt hộp thoại chọn file ảnh từ máy tính
  const handleTriggerUpload = () => {
    fileInputRef.current?.click();
  };

  // Xử lý khi người dùng chọn file ảnh từ máy tính
  const handleAvatarFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Kiểm tra định dạng hình ảnh hợp lệ
    if (!file.type.startsWith("image/")) {
      showToast("Vui lòng chọn file hình ảnh hợp lệ (PNG, JPG, JPEG, WebP)!");
      return;
    }

    // Giới hạn dung lượng tối đa 5MB
    if (file.size > 5 * 1024 * 1024) {
      showToast("Dung lượng ảnh tối đa 5MB. Vui lòng chọn ảnh nhẹ hơn!");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarUrl(reader.result);
        showToast("Đã tải ảnh đại diện lên thành công! 🎉");
      }
    };
    reader.readAsDataURL(file);
  };

  // Chọn trình độ JLPT
  const handleSelectLevel = (level: JLPTLevel) => {
    setCurrentLevel(level);
    const matched = levels.find((l) => l.code === level);
    if (matched) {
      setSelectedLevelId(matched.id);
    }
    showToast(`Đã chọn trình độ khởi đầu: JLPT ${level}!`);
  };

  // Toggle sở thích thể loại (interestId là UUID thật từ backend)
  const handleToggleInterest = (interestId: string) => {
    if (selectedInterests.includes(interestId)) {
      setSelectedInterests(selectedInterests.filter((id) => id !== interestId));
    } else {
      setSelectedInterests([...selectedInterests, interestId]);
    }
  };

  // Hoàn tất tạo profile và chuyển vào ứng dụng
  const handleCompleteProfile = async () => {
    if (!name.trim()) {
      showToast("Vui lòng nhập họ và tên của bạn!");
      return;
    }

    if (selectedInterests.length === 0) {
      showToast("Vui lòng chọn ít nhất 1 thể loại nội dung yêu thích ở Mục 2!");
      return;
    }

    if (!getAccessToken()) {
      showToast("Chưa có phiên đăng nhập hợp lệ. Đang chuyển hướng về trang đăng nhập...");
      setTimeout(() => {
        router.push("/login");
      }, 1500);
      return;
    }

    // Xác định levelId chính xác từ danh sách levels của Backend
    let finalLevelId = selectedLevelId;
    if (!finalLevelId) {
      const matched = levels.find((l) => l.code === currentLevel);
      if (matched) finalLevelId = matched.id;
    }

    if (!finalLevelId) {
      showToast("Chưa xác định được trình độ. Vui lòng chọn lại trình độ ở Mục 1!");
      return;
    }

    setIsCompleting(true);

    try {
      // Chuẩn bị payload chuẩn 100% ID thật từ backend
      const payload: CreateProfileRequest = {
        levelId: finalLevelId,
        dailyLearningMinutes: 20,
        sessionDurationMinutes: 10,
        interests: selectedInterests.map((contentCategoryId, index) => ({
          contentCategoryId,
          priority: index + 1,
        })),
        avatarKey:
          avatarUrl && !avatarUrl.startsWith("data:") ? avatarUrl : "default_avatar",
      };

      try {
        await profileApi.createProfile(payload);
      } catch (postError: unknown) {
        // Nếu hồ sơ đã tồn tại (409 hoặc conflict), thử cập nhật bằng PUT /api/profile
        const errStatus = (postError as { response?: { status?: number } })?.response?.status;
        const errMsg = (postError as { response?: { data?: { message?: string } } })?.response?.data?.message;
        if (errStatus === 409 || (typeof errMsg === "string" && errMsg.toLowerCase().includes("already exist"))) {
          await profileApi.updateProfile(payload);
        } else {
          throw postError;
        }
      }

      showToast("🎉 Chúc mừng! Hồ sơ học tập Rakushu của bạn đã được khởi tạo thành công!");

      // Lưu vào hệ thống và chuyển đến kho video
      setTimeout(() => {
        router.push("/video_library");
      }, 1200);
    } catch (error: unknown) {
      console.error("Lỗi khi tạo hồ sơ chi tiết:", error);
      let errorMsg = "Có lỗi xảy ra khi tạo hồ sơ. Vui lòng thử lại!";
      const resStatus = (error as { response?: { status?: number } })?.response?.status;

      if (resStatus === 401 || resStatus === 404) {
        showToast("⚠️ Phiên làm việc đã hết hạn hoặc không tìm thấy người dùng. Vui lòng đăng nhập lại!");
        setTimeout(() => {
          router.push("/login");
        }, 1500);
        return;
      }

      if (typeof error === "object" && error !== null && "response" in error) {
        const resData = (error as { response?: { data?: any } }).response?.data;
        if (resData?.message) {
          errorMsg = Array.isArray(resData.message) ? resData.message.join(", ") : resData.message;
        } else if (resData?.error) {
          errorMsg = typeof resData.error === "string" ? resData.error : JSON.stringify(resData.error);
        } else if (resData?.title) {
          errorMsg = resData.title;
        }
      } else if (error instanceof Error) {
        errorMsg = error.message;
      }
      showToast(`⚠️ ${errorMsg}`);
    } finally {
      setIsCompleting(false);
    }
  };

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

        <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-6">
          {/* Cột trái: Avatar + Tải ảnh từ máy tính + Badge Level */}
          <div className="flex flex-col items-center gap-2.5 shrink-0 mx-auto md:mx-0">
            {/* Input file ẩn dùng để tải ảnh đại diện */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarFileUpload}
              className="hidden"
            />

            <div className="relative group">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-4 border-white dark:border-slate-800 shadow-md ring-2 ring-[#5B8267]/40 bg-white dark:bg-slate-800 relative">
                <img
                  src={avatarUrl}
                  alt={name}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={handleTriggerUpload}
                  className="absolute inset-0 bg-black/45 hover:bg-black/60 text-white flex flex-col items-center justify-center gap-1 transition-all cursor-pointer opacity-90 hover:opacity-100"
                  title="Bấm để tải ảnh đại diện từ máy tính"
                >
                  <Camera className="w-5 h-5" />
                  <span className="text-[10px] font-extrabold tracking-wide">Tải ảnh</span>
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

            {/* Nút tải ảnh lên từ máy tính */}
            <button
              type="button"
              onClick={handleTriggerUpload}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 dark:bg-slate-800/95 hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-bold border border-slate-300 dark:border-slate-700 hover:border-[#5B8267] dark:hover:border-[#5B8267] shadow-2xs hover:shadow-xs transition-all cursor-pointer active:scale-95"
              title="Chọn file hình ảnh từ thiết bị của bạn"
            >
              <Upload className="w-3 h-3 text-[#5B8267]" />
              <span>Tải ảnh lên</span>
            </button>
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
                  {email || "Chưa có email"}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold border border-emerald-500/20 text-[11px]">
                  Tài khoản học viên mới
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Mục 1: Chọn trình độ tiếng Nhật (N5 → N1) - Thiết kế riêng cho trang setup profile (không hiện chỉ số giả lập) */}
      <SetupProfileLevelSelector
        currentLevel={currentLevel}
        onSelectLevel={handleSelectLevel}
      />

      {/* 4. Mục 2: Sở thích nội dung & Video theo thể loại - Thiết kế riêng cho trang tạo Profile */}
      <CreateProfileInterestsSection
        categories={categories}
        selectedInterests={selectedInterests}
        onToggleInterest={handleToggleInterest}
      />

      {/* 5. Sticky Bottom Action Bar - Nút hoàn tất tạo profile */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 py-3.5 px-4 sm:px-8 shadow-xl">
        <div className="max-w-7xl mx-auto flex items-center justify-end">
          <button
            type="button"
            onClick={handleCompleteProfile}
            disabled={isCompleting}
            className="w-full sm:w-auto px-6 py-2.5 rounded-2xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-extrabold shadow-md shadow-[#5B8267]/25 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {isCompleting ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Đang khởi tạo hồ sơ...</span>
              </>
            ) : (
              <>
                <span>Hoàn tất tạo hồ sơ</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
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
