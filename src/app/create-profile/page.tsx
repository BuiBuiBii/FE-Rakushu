"use client";

import React, { useState, useEffect, Suspense, useRef, useMemo } from "react";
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
  Edit3,
} from "lucide-react";
import { SetupProfileLevelSelector } from "@/components/profile/setup-profile-level-selector";
import {
  CreateProfileInterestsSection,
  CATEGORIES_WITH_CONTENT,
  getCategoryColor,
  isCategorySelected,
} from "@/components/profile/create-profile-interests-section";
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
import { toSlug } from "@/lib/slug";
import {
  DEFAULT_AVATAR_URL,
  extractProfileAvatarKey,
  extractProfileAvatarUrl,
  resolveAvatarKeyForSave,
  resolveAvatarSrc,
} from "@/lib/avatar";

function CreateProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Trạng thái mount phía client (chống lỗi Hydration mismatch giữa Server và Client)
  const [isMounted, setIsMounted] = useState<boolean>(false);

  // Lấy email & tên từ query param hoặc profile thực tế
  const [email, setEmail] = useState<string>("");
  const [name, setName] = useState<string>("");

  // State thông tin hồ sơ tân thủ
  const [avatarUrl, setAvatarUrl] = useState<string>(DEFAULT_AVATAR_URL);
  const [avatarKey, setAvatarKey] = useState<string>("");
  const [isUploadingAvatar, setIsUploadingAvatar] = useState<boolean>(false);
  const [selectedAvatarFile, setSelectedAvatarFile] = useState<File | null>(null);

  // Trạng thái đã hoàn tất tạo hồ sơ (mặc định false trên cả SSR & CSR initial render)
  const [isAlreadyCompleted, setIsAlreadyCompleted] = useState<boolean>(false);

  // Trạng thái kết nối mạng Internet
  const [isOnline, setIsOnline] = useState<boolean>(true);

  // Kiểm tra mount và lấy params từ URL
  useEffect(() => {
    setIsMounted(true);
    const emailParam = searchParams.get("email");
    if (emailParam) setEmail(emailParam);
    const nameParam = searchParams.get("name") || searchParams.get("fullName");
    if (nameParam) setName(nameParam);
  }, [searchParams]);

  // Master data từ API
  const [levels, setLevels] = useState<ProficiencyLevelItem[]>([]);
  const [categories, setCategories] = useState<ContentCategoryItem[]>([]);

  // Lựa chọn hiện tại (sử dụng ID thật từ Backend)
  const [selectedLevelId, setSelectedLevelId] = useState<string>("");
  const [currentLevel, setCurrentLevel] = useState<JLPTLevel>("N5");
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [dailyLearningMinutes, setDailyLearningMinutes] = useState<number>(20);
  const [sessionDurationMinutes, setSessionDurationMinutes] = useState<number>(10);
  const [isLoadingMasterData, setIsLoadingMasterData] = useState<boolean>(true);

  // Danh sách các thể loại đã chọn để hiển thị trong Profile Header Banner (giống profile-header.tsx)
  const matchedCategories = useMemo(() => {
    if (!categories || categories.length === 0) {
      return CATEGORIES_WITH_CONTENT.filter((cat) => isCategorySelected(cat, selectedInterests)).map((cat) => ({
        id: cat.id,
        code: cat.code,
        slug: cat.code.toLowerCase(),
        nameVi: cat.nameVi,
        description: cat.description,
        badgeColor: cat.badgeColor,
      }));
    }
    return categories
      .filter((cat) => isCategorySelected(cat, selectedInterests))
      .map((cat) => {
        const curated = CATEGORIES_WITH_CONTENT.find(
          (m) =>
            (cat.code && m.code.toUpperCase() === cat.code.toUpperCase()) ||
            (cat.name && m.nameVi.toLowerCase() === cat.name.toLowerCase())
        );
        const color = getCategoryColor(cat);
        return {
          id: cat.id,
          code: cat.code,
          slug: cat.slug || (cat.code ? cat.code.toLowerCase() : toSlug(cat.name || "")),
          nameVi: cat.name || curated?.nameVi || "Chưa đặt tên",
          description: cat.description || curated?.description || "",
          badgeColor: color,
        };
      });
  }, [categories, selectedInterests]);

  // Lắng nghe sự kiện mất mạng / có mạng trở lại
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      showToast("Đã khôi phục kết nối mạng Internet! 🟢");
    };
    const handleOffline = () => {
      setIsOnline(false);
      showToast("⚠️ Mất kết nối Internet! Vui lòng kiểm tra lại đường truyền.");
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Guard chống duplicate request khi render hoặc React StrictMode
  const hasInitializedRef = useRef(false);

  // Khởi tạo toàn bộ dữ liệu (Master Data & User Profile) duy nhất 1 lần từ Backend API
  useEffect(() => {
    if (hasInitializedRef.current) return;
    hasInitializedRef.current = true;

    const initializePageData = async () => {
      try {
        setIsLoadingMasterData(true);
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

        // Nạp và kiểm tra trạng thái hồ sơ trực tiếp từ Backend API
        if (userProfile) {
          if (userProfile.fullName) setName((prev) => prev || userProfile.fullName);
          if (userProfile.email) setEmail((prev) => prev || userProfile.email);

          // Kiểm tra xem hồ sơ đã hoàn tất trên Backend chưa (có profile.id và profile.level)
          const isFinished = Boolean(
            userProfile.profile?.id &&
            (userProfile.profile?.level?.id || userProfile.profile?.level?.code)
          );

          if (isFinished) {
            setIsAlreadyCompleted(true);
            if (typeof window !== "undefined") {
              sessionStorage.setItem("rakushu_toast_notice", "Bạn đã tạo hồ sơ học viên rồi!");
            }
            router.replace("/video_library");
            return;
          }

          // Nếu đã có thông tin sẵn từ API, đưa trực tiếp vào state
          const existingAvatarUrl = extractProfileAvatarUrl(userProfile.profile);
          const existingAvatarKey = extractProfileAvatarKey(userProfile.profile);
          if (existingAvatarUrl) {
            setAvatarUrl(existingAvatarUrl);
            setAvatarKey(
              existingAvatarKey || resolveAvatarKeyForSave(existingAvatarUrl)
            );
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
        }

        // Mặc định chọn level N5 nếu chưa có levelId
        const defaultLevel = levelsRes.find((l) => l.code === "N5") || levelsRes[0];
        if (defaultLevel) {
          setSelectedLevelId((prev) => prev || defaultLevel.id);
          setCurrentLevel((prev) => prev || (defaultLevel.code as JLPTLevel));
        }
      } catch (err) {
        console.error("Lỗi khi tải dữ liệu khởi tạo hồ sơ:", err);
      } finally {
        setIsLoadingMasterData(false);
      }
    };

    initializePageData();
  }, [router]);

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

  // Xử lý khi người dùng chọn file ảnh từ máy tính (chỉ xem trước, chỉ xin Presigned URL và tải lên S3 khi nhấn hoàn tất hồ sơ)
  const handleAvatarFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Bước 1: Kiểm tra định dạng ảnh hợp lệ
    if (!file.type.startsWith("image/")) {
      showToast("Vui lòng chọn file hình ảnh hợp lệ (PNG, JPG, JPEG, WebP)!");
      return;
    }

    // Giới hạn dung lượng tối đa 5MB
    if (file.size > 5 * 1024 * 1024) {
      showToast("Dung lượng ảnh tối đa 5MB. Vui lòng chọn ảnh nhẹ hơn!");
      return;
    }

    // Lưu file để upload khi hoàn tất hồ sơ và tạo URL xem trước tức thì
    setSelectedAvatarFile(file);
    const previewUrl = URL.createObjectURL(file);
    setAvatarUrl(previewUrl);
    setAvatarKey(""); // Xóa avatarKey cũ để đảm bảo sẽ upload file này khi ấn Hoàn tất
    showToast("Đã chọn ảnh đại diện. Ảnh sẽ được tải lên máy chủ khi bạn hoàn tất hồ sơ!");

    if (e.target) e.target.value = "";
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

      // Bước 2 & 3: Chỉ khi người dùng ấn hoàn tất hồ sơ mới xin Presigned URL và đẩy file lên S3
      if (selectedAvatarFile) {
        showToast("⏳ Đang xin Presigned URL và tải ảnh lên Amazon S3...");
        const { key } = await storageApi.uploadFile(selectedAvatarFile);
        finalAvatarKey = key;
        setAvatarKey(key);
      }

      if (!finalAvatarKey) {
        finalAvatarKey = resolveAvatarKeyForSave(avatarUrl);
      }

      // Bước 4: Gọi API tạo hồ sơ với avatarKey lưu vào cơ sở dữ liệu Rakushu
      const payload: CreateProfileRequest = {
        levelId: finalLevelId,
        dailyLearningMinutes: dailyLearningMinutes || 20,
        sessionDurationMinutes: sessionDurationMinutes || 10,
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
        localStorage.removeItem("rakushu_create_profile_draft");
        localStorage.removeItem("rakushu_custom_avatar");
        localStorage.removeItem("rakushu_avatar_key");
        localStorage.removeItem("rakushu_profile_created");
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

      {/* 2. Profile Header Banner - Thiết kế chuẩn theo layout ProfileHeader của trang Profile */}
      <div className="relative overflow-hidden rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
        {/* Góc trên cùng bên phải: Badge Subscription / Plan */}
        <div className="absolute top-5 right-5 sm:top-6 sm:right-6 z-20">
          <span
            className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 dark:bg-[#5B8267]/20 border border-[#5B8267]/30 text-xs font-bold tracking-wider shadow-2xs select-none"
            title="Gói thành viên tân thủ"
          >
            FREE
          </span>
        </div>

        <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-6">
          {/* Cột trái: Avatar + Level badge + Nút tải ảnh / chọn ảnh mẫu */}
          <div className="flex flex-col items-center gap-2.5 shrink-0 mx-auto md:mx-0">
            {/* Input file ẩn dùng để tải ảnh đại diện */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp"
              onChange={handleAvatarFileUpload}
              className="hidden"
            />

            <div className="relative group">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-4 border-white dark:border-slate-800 shadow-md ring-2 ring-[#5B8267]/40 bg-white dark:bg-slate-800 relative">
                <img
                  src={resolveAvatarSrc(avatarUrl, true)}
                  alt={name || "Học viên"}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (!img.src.endsWith(DEFAULT_AVATAR_URL)) {
                      img.src = DEFAULT_AVATAR_URL;
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={handleTriggerUpload}
                  className="absolute inset-0 bg-black/50 hover:bg-black/65 text-white flex flex-col items-center justify-center gap-1 transition-all cursor-pointer backdrop-blur-[1px]"
                  title="Bấm để tải ảnh đại diện từ máy tính"
                >
                  <Camera className="w-5 h-5 text-emerald-300" />
                  <span className="text-[10px] font-extrabold tracking-wide">
                    Chọn ảnh
                  </span>
                </button>
              </div>

              {/* JLPT Level Badge - Cam mật ong (#E8A33D) */}
              <div
                className="absolute -bottom-1 -right-1 px-2.5 py-0.5 rounded-full bg-[#E8A33D] text-white border-2 border-white dark:border-slate-800 font-black text-xs shadow-xs flex items-center gap-1"
                title={`Trình độ khởi điểm: JLPT ${currentLevel}`}
              >
                <span>{currentLevel}</span>
              </div>
            </div>

            {/* Cung cấp nút Tải ảnh từ máy và nút chọn ảnh mẫu */}
            <div className="flex flex-col items-center gap-1.5 w-full">
              <button
                type="button"
                onClick={handleTriggerUpload}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#5B8267] hover:bg-[#4a6b54] text-white font-bold text-[11px] shadow-xs transition-all active:scale-95 cursor-pointer"
                title="Chọn file hình ảnh từ thiết bị của bạn"
              >
                <Upload className="w-3 h-3" />
                <span>Tải ảnh lên</span>
              </button>

              {/* Danh sách avatar mẫu */}
              <div className="flex items-center gap-1.5 mt-0.5" title="Hoặc chọn nhanh ảnh đại diện mẫu">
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
          </div>

          {/* Đường kẻ phân cách kế bên Avatar (chuẩn profile-header.tsx) */}
          <div className="w-full md:w-px h-px md:h-auto md:self-stretch bg-slate-200 dark:bg-slate-800 shrink-0" />

          {/* Cột phải: Toàn bộ phần bên phải Avatar - Gồm Tên và Badges thể loại nội dung */}
          <div className="flex-1 min-w-0 w-full flex flex-col justify-between gap-4">
            <div className="space-y-3 flex-1 w-full text-center md:text-left">
              <div className="sm:pr-24">
                <label className="text-[11px] font-bold text-[#5B8267] dark:text-emerald-400 flex items-center gap-1 mb-1 justify-center md:justify-start">
                  <Edit3 className="w-3 h-3" />
                  <span>Họ và tên học viên</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full sm:w-80 px-3.5 py-1.5 rounded-xl border-2 border-[#5B8267] bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-black text-lg focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 shadow-xs"
                  placeholder="Nhập họ và tên..."
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Tên hiển thị mặc định từ tài khoản đăng ký của bạn.
                </p>
              </div>

              {/* Đường kẻ riêng để chữ Sở thích và để các badge ở dưới */}
              <div className="w-full pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-left">
                <h3 className="text-sm sm:text-base font-extrabold text-slate-800 dark:text-slate-200 text-center md:text-left">
                  Sở thích
                </h3>
                <div className="flex flex-wrap items-center gap-2 pt-0.5 justify-center md:justify-start">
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
                <p className="text-[11px] text-slate-400 italic pt-0.5 text-center md:text-left">
                  💡 Bạn có thể chọn hoặc bỏ chọn thể loại trực tiếp ở mục &quot;2. Sở thích nội dung học tập&quot; bên dưới.
                </p>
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

      {/* 4. Mục 2: Sở thích nội dung & Nhịp độ học tập - Thiết kế đồng bộ chuẩn với trang Profile */}
      <CreateProfileInterestsSection
        categories={categories}
        selectedInterests={selectedInterests}
        onToggleInterest={handleToggleInterest}
        dailyLearningMinutes={dailyLearningMinutes}
        sessionDurationMinutes={sessionDurationMinutes}
        onDailyLearningMinutesChange={setDailyLearningMinutes}
        onSessionDurationMinutesChange={setSessionDurationMinutes}
      />

      {/* 5. Sticky Bottom Action Bar - Nút hoàn tất tạo profile */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 py-3.5 px-4 sm:px-6 lg:px-8 xl:px-10 shadow-xl">
        <div className="w-full flex items-center justify-end">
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
