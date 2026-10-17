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
  Loader2,
  WifiOff,
  AlertTriangle,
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
import { profileApi, storageApi, getAccessToken } from "@/api";
import { getApiErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/utils";

function CreateProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Trạng thái mount phía client (chống lỗi Hydration mismatch giữa Server và Client)
  const [isMounted, setIsMounted] = useState<boolean>(false);

  // Lấy email & tên từ query param hoặc profile thực tế
  const [email, setEmail] = useState<string>("");
  const [name, setName] = useState<string>("");

  // State thông tin hồ sơ tân thủ
  const [avatarUrl, setAvatarUrl] = useState<string>(AVATAR_OPTIONS[0]);
  const [avatarKey, setAvatarKey] = useState<string>("");
  const [isUploadingAvatar, setIsUploadingAvatar] = useState<boolean>(false);
  const [selectedAvatarFile, setSelectedAvatarFile] = useState<File | null>(null);

  // Trạng thái đã hoàn tất tạo hồ sơ (mặc định false trên cả SSR & CSR initial render)
  const [isAlreadyCompleted, setIsAlreadyCompleted] = useState<boolean>(false);

  // Trạng thái kết nối mạng Internet
  const [isOnline, setIsOnline] = useState<boolean>(true);

  // Kiểm tra mounted và cờ hoàn tất hồ sơ an toàn sau khi mount trên trình duyệt
  useEffect(() => {
    setIsMounted(true);
    const emailParam = searchParams.get("email");
    if (emailParam) setEmail(emailParam);
    const nameParam = searchParams.get("name") || searchParams.get("fullName");
    if (nameParam) setName(nameParam);

    if (typeof window !== "undefined" && localStorage.getItem("rakushu_profile_created") === "true") {
      setIsAlreadyCompleted(true);
      sessionStorage.setItem("rakushu_toast_notice", "Bạn đã tạo hồ sơ học viên rồi!");
      router.replace("/video_library");
    }
  }, [router, searchParams]);

  // Master data từ API
  const [levels, setLevels] = useState<ProficiencyLevelItem[]>([]);
  const [categories, setCategories] = useState<ContentCategoryItem[]>([]);

  // Lựa chọn hiện tại (sử dụng ID thật từ Backend)
  const [selectedLevelId, setSelectedLevelId] = useState<string>("");
  const [currentLevel, setCurrentLevel] = useState<JLPTLevel>("N5");
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [isLoadingMasterData, setIsLoadingMasterData] = useState<boolean>(true);

  // Lắng nghe sự kiện mất mạng / có mạng trở lại
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      showToast("Đã khôi phục kết nối mạng Internet! 🟢");
    };
    const handleOffline = () => {
      setIsOnline(false);
      showToast("⚠️ Mất kết nối Internet! Mọi lựa chọn của bạn đã được lưu tạm trên máy.");
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Tự động lưu bản nháp vào localStorage phòng khi mất mạng hoặc tải lại trang
  useEffect(() => {
    if (isAlreadyCompleted || isLoadingMasterData) return;
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(
          "rakushu_create_profile_draft",
          JSON.stringify({
            currentLevel,
            selectedLevelId,
            selectedInterests,
            name,
            avatarUrl,
            avatarKey,
          })
        );
      } catch {
        // ignore
      }
    }
  }, [
    currentLevel,
    selectedLevelId,
    selectedInterests,
    name,
    avatarUrl,
    avatarKey,
    isAlreadyCompleted,
    isLoadingMasterData,
  ]);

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
          if (userProfile.profile?.avatar) {
            setAvatarUrl(userProfile.profile.avatar);
            setAvatarKey(userProfile.profile.avatar);
          }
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

          // Kiểm tra xem hồ sơ đã hoàn tất chưa (có profile.id và profile.level)
          const isFinished = Boolean(
            (userProfile.profile?.id && userProfile.profile?.level?.id) ||
            (userProfile.profile?.level && userProfile.profile?.interests && userProfile.profile.interests.length > 0) ||
            (typeof window !== "undefined" && localStorage.getItem("rakushu_profile_created") === "true")
          );

          if (isFinished) {
            setIsAlreadyCompleted(true);
            if (typeof window !== "undefined") {
              localStorage.setItem("rakushu_profile_created", "true");
              sessionStorage.setItem("rakushu_toast_notice", "Bạn đã tạo hồ sơ học viên rồi!");
            }
            router.replace("/video_library");
            return;
          } else {
            // Nếu chưa hoàn tất, khôi phục từ bản nháp lưu tạm do mất mạng trước đó (nếu có)
            if (typeof window !== "undefined") {
              const savedDraft = localStorage.getItem("rakushu_create_profile_draft");
              if (savedDraft) {
                try {
                  const parsed = JSON.parse(savedDraft);
                  if (parsed.currentLevel) setCurrentLevel(parsed.currentLevel);
                  if (parsed.selectedLevelId) setSelectedLevelId(parsed.selectedLevelId);
                  if (parsed.selectedInterests?.length > 0) setSelectedInterests(parsed.selectedInterests);
                  if (parsed.name) setName(parsed.name);
                  if (parsed.avatarUrl) setAvatarUrl(parsed.avatarUrl);
                  if (parsed.avatarKey) setAvatarKey(parsed.avatarKey);
                } catch {
                  // ignore
                }
              }
            }
          }
        } else {
          // Khôi phục từ bản nháp lưu tạm nếu có
          if (typeof window !== "undefined") {
            const savedDraft = localStorage.getItem("rakushu_create_profile_draft");
            if (savedDraft) {
              try {
                const parsed = JSON.parse(savedDraft);
                if (parsed.currentLevel) setCurrentLevel(parsed.currentLevel);
                if (parsed.selectedLevelId) setSelectedLevelId(parsed.selectedLevelId);
                if (parsed.selectedInterests?.length > 0) setSelectedInterests(parsed.selectedInterests);
                if (parsed.name) setName(parsed.name);
                if (parsed.avatarUrl) setAvatarUrl(parsed.avatarUrl);
                if (parsed.avatarKey) setAvatarKey(parsed.avatarKey);
              } catch {
                // ignore
              }
            }
          }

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

  // Xử lý khi người dùng chọn file ảnh từ máy tính theo quy trình 4 bước Presigned URL S3
  const handleAvatarFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Bước 1: Lấy thông tin từ file người dùng chọn trên trình duyệt (file.name, file.type)
    if (!file.type.startsWith("image/")) {
      showToast("Vui lòng chọn file hình ảnh hợp lệ (PNG, JPG, JPEG, WebP)!");
      return;
    }

    // Giới hạn dung lượng tối đa 5MB
    if (file.size > 5 * 1024 * 1024) {
      showToast("Dung lượng ảnh tối đa 5MB. Vui lòng chọn ảnh nhẹ hơn!");
      return;
    }

    setSelectedAvatarFile(file);
    const previewUrl = URL.createObjectURL(file);
    setAvatarUrl(previewUrl);
    setIsUploadingAvatar(true);
    showToast("⏳ Đang xin Presigned URL và tải ảnh lên Amazon S3...");

    try {
      // Bước 2: Gọi POST /api/presigned-url với { fileName, contentType } để xin Presigned URL và Key
      // Bước 3: Đẩy trực tiếp file gốc lên S3 qua PUT presignUrl với header Content-Type (không Authorization)
      const { key } = await storageApi.uploadFile(file);
      setAvatarKey(key);

      if (typeof window !== "undefined") {
        const stored = localStorage.getItem("rakushu_custom_avatar");
        if (stored && (stored.startsWith("blob:") || stored.startsWith("data:"))) {
          localStorage.removeItem("rakushu_custom_avatar");
        }
        localStorage.setItem("rakushu_avatar_key", key);
      }

      showToast("🎉 Tải ảnh đại diện lên Amazon S3 thành công!");
    } catch (err: unknown) {
      console.error("Lỗi khi tải ảnh lên S3:", err);
      const errorMsg = getApiErrorMessage(err, "Không thể tải ảnh lên S3. Vui lòng thử lại!");
      showToast(`⚠️ ${errorMsg}`);
    } finally {
      setIsUploadingAvatar(false);
      if (e.target) e.target.value = "";
    }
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
    // Kiểm tra kết nối mạng (phòng trường hợp mất mạng)
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      showToast("⚠️ Thiết bị đang mất mạng. Vui lòng kiểm tra lại kết nối Internet!");
      return;
    }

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
      let finalAvatarKey = avatarKey;

      // Nếu có file vừa chọn nhưng chưa upload xong key
      if (selectedAvatarFile && !finalAvatarKey) {
        showToast("⏳ Đang hoàn tất tải ảnh lên S3...");
        const { key } = await storageApi.uploadFile(selectedAvatarFile);
        finalAvatarKey = key;
        setAvatarKey(key);
      }

      if (!finalAvatarKey) {
        finalAvatarKey =
          avatarUrl && !avatarUrl.startsWith("data:") ? avatarUrl : "default_avatar";
      }

      // Bước 4: Gọi API tạo hồ sơ với avatarKey lưu vào cơ sở dữ liệu Rakushu
      const payload: CreateProfileRequest = {
        levelId: finalLevelId,
        dailyLearningMinutes: 20,
        sessionDurationMinutes: 10,
        interests: selectedInterests.map((contentCategoryId, index) => ({
          contentCategoryId,
          priority: index + 1,
        })),
        avatarKey: finalAvatarKey,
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

      if (typeof window !== "undefined") {
        localStorage.setItem("rakushu_profile_created", "true");
        localStorage.removeItem("rakushu_create_profile_draft");
        if (avatarUrl && !avatarUrl.startsWith("blob:") && !avatarUrl.startsWith("data:")) {
          localStorage.setItem("rakushu_custom_avatar", avatarUrl);
        } else {
          localStorage.removeItem("rakushu_custom_avatar");
        }
        if (finalAvatarKey) {
          localStorage.setItem("rakushu_avatar_key", finalAvatarKey);
        }
        window.dispatchEvent(new Event("rakushu_profile_updated"));
      }

      setIsAlreadyCompleted(true);
      showToast("🎉 Chúc mừng! Hồ sơ học tập Rakushu của bạn đã được khởi tạo thành công!");

      // Lưu vào hệ thống và chuyển đến kho video
      setTimeout(() => {
        router.push("/video_library");
      }, 1500);
    } catch (error: unknown) {
      console.error("Lỗi khi tạo hồ sơ chi tiết:", error);
      const resStatus = (error as { response?: { status?: number } })?.response?.status;

      if (resStatus === 401) {
        showToast("⚠️ Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại!");
        setTimeout(() => {
          router.push("/login");
        }, 1500);
        return;
      }

      const errorMsg = getApiErrorMessage(error, "Có lỗi xảy ra khi tạo hồ sơ. Vui lòng thử lại!");
      showToast(`⚠️ ${errorMsg}`);
    } finally {
      setIsCompleting(false);
    }
  };

  // Chờ mount phía client để tránh lỗi Hydration mismatch giữa Server và Client
  if (!isMounted) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center text-xs text-slate-400">
        <span className="w-4 h-4 border-2 border-[#5B8267] border-t-transparent rounded-full animate-spin mr-2" />
        <span>Đang tải thông tin...</span>
      </div>
    );
  }

  // Khi người dùng đã có hồ sơ, tự động chuyển hướng sang Kho Video
  if (isAlreadyCompleted) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center gap-3 bg-white dark:bg-slate-950 text-slate-500 dark:text-slate-400 text-xs font-semibold">
        <Loader2 className="w-6 h-6 animate-spin text-[#5B8267]" />
        <span>Bạn đã tạo hồ sơ học viên rồi! Đang chuyển hướng sang Kho Video...</span>
      </div>
    );
  }

  return (
    <div className="w-full space-y-7 pb-24 animate-in fade-in duration-300">
      {/* Cảnh báo mất kết nối mạng Internet */}
      {!isOnline && (
        <div className="p-4 rounded-2xl bg-amber-500 text-white shadow-md flex items-center justify-between gap-3 text-xs animate-in fade-in duration-200">
          <div className="flex items-center gap-2.5">
            <WifiOff className="w-5 h-5 shrink-0 animate-pulse text-amber-100" />
            <div>
              <p className="font-extrabold">Đang mất kết nối Internet!</p>
              <p className="text-[11px] text-amber-100">
                Các lựa chọn của bạn (Trình độ, Sở thích, Avatar) đã được lưu tạm trên máy. Khi có mạng trở lại, vui lòng nhấn &apos;Hoàn tất tạo hồ sơ&apos;.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (navigator.onLine) {
                setIsOnline(true);
                showToast("Đã kết nối lại Internet!");
              } else {
                showToast("⚠️ Vẫn chưa có kết nối mạng. Vui lòng kiểm tra lại đường truyền!");
              }
            }}
            className="px-3.5 py-1.5 rounded-xl bg-white text-slate-900 font-bold text-xs shrink-0 cursor-pointer hover:bg-slate-100 active:scale-95 transition-all"
          >
            Kiểm tra mạng
          </button>
        </div>
      )}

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
                  disabled={isUploadingAvatar}
                  className="absolute inset-0 bg-black/45 hover:bg-black/60 text-white flex flex-col items-center justify-center gap-1 transition-all cursor-pointer opacity-90 hover:opacity-100 disabled:cursor-not-allowed"
                  title="Bấm để tải ảnh đại diện từ máy tính"
                >
                  {isUploadingAvatar ? (
                    <Loader2 className="w-5 h-5 animate-spin text-white" />
                  ) : (
                    <Camera className="w-5 h-5" />
                  )}
                  <span className="text-[10px] font-extrabold tracking-wide">
                    {isUploadingAvatar ? "Đang tải..." : "Tải ảnh"}
                  </span>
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
              disabled={isUploadingAvatar}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 dark:bg-slate-800/95 hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-bold border border-slate-300 dark:border-slate-700 hover:border-[#5B8267] dark:hover:border-[#5B8267] shadow-2xs hover:shadow-xs transition-all cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
              title="Chọn file hình ảnh từ thiết bị của bạn"
            >
              {isUploadingAvatar ? (
                <Loader2 className="w-3 h-3 animate-spin text-[#5B8267]" />
              ) : (
                <Upload className="w-3 h-3 text-[#5B8267]" />
              )}
              <span>{isUploadingAvatar ? "Đang tải lên S3..." : "Tải ảnh từ máy"}</span>
            </button>

            {/* Danh sách avatar mẫu */}
            <div className="flex items-center gap-1.5 mt-1" title="Hoặc chọn nhanh ảnh đại diện mẫu">
              {AVATAR_OPTIONS.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setAvatarUrl(opt);
                    setAvatarKey(opt);
                    setSelectedAvatarFile(null);
                  }}
                  className={cn(
                    "w-6 h-6 rounded-full overflow-hidden border transition-all cursor-pointer",
                    avatarUrl === opt
                      ? "ring-2 ring-[#5B8267] border-white scale-110 shadow-xs"
                      : "opacity-60 hover:opacity-100 border-slate-300 dark:border-slate-600"
                  )}
                  title={`Chọn avatar mẫu ${idx + 1}`}
                >
                  <img src={opt} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          {/* Cột phải: Họ và tên học viên (Mặc định lấy từ tài khoản đã đăng ký) */}
          <div className="flex-1 min-w-0 w-full flex flex-col justify-center text-center md:text-left py-2">
            <div className="space-y-1.5 max-w-md mx-auto md:mx-0">
              <label className="text-xs font-bold text-[#5B8267] dark:text-emerald-400 flex items-center gap-1.5 justify-center md:justify-start">
                <User className="w-3.5 h-3.5" />
                <span>Họ và tên học viên</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nhập họ và tên..."
                className="w-full sm:w-96 px-4 py-2.5 rounded-2xl border-2 border-[#5B8267]/60 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-extrabold text-base focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 shadow-xs"
              />
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Tên hiển thị mặc định từ tài khoản đăng ký của bạn.
              </p>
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
