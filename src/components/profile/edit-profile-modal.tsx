"use client";

import React, { useState, useRef } from "react";
import {
  X,
  Check,
  User,
  Sparkles,
  Heart,
  Tv,
  Coffee,
  Landmark,
  Newspaper,
  Music,
  Clapperboard,
  Mic,
  Briefcase,
  Upload,
  Camera,
  Trash2,
  AlertCircle,
  Image as ImageIcon,
} from "lucide-react";
import { UserProfile, JLPTLevel } from "@/types/profile";
import { DEFAULT_AVATAR_URL, resolveAvatarSrc } from "@/lib/avatar";

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile;
  onSave: (updatedProfile: Partial<UserProfile> & { avatarFile?: File }) => void;
}

const AVATAR_OPTIONS = [
  "https://images.unsplash.com/photo-1544717305-2782549b5136?w=600&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=600&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=600&auto=format&fit=crop&q=80",
];

const JLPT_LEVELS: JLPTLevel[] = ["N5", "N4", "N3", "N2", "N1"];

interface InterestItem {
  id: string;
  name: string;
  japaneseName: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  tag: string;
}

const INTEREST_ITEMS: InterestItem[] = [
  {
    id: "anime",
    name: "Anime & Hoạt hình",
    japaneseName: "アニメ・声優",
    description: "Khẩu ngữ sống động, đối thoại tự nhiên và văn hóa Seiyuu",
    icon: Tv,
    tag: "Anime / Shounen",
  },
  {
    id: "vlog",
    name: "Đời sống & Vlogs",
    japaneseName: "日常・Tokyo Life",
    description: "Từ vựng sinh hoạt, trải nghiệm ẩm thực và giao tiếp đời sống",
    icon: Coffee,
    tag: "Tokyo Life / Cafe",
  },
  {
    id: "culture",
    name: "Văn hóa & Trà đạo",
    japaneseName: "日本文化・茶道",
    description: "Trà đạo, triết lý Wabi-sabi, lịch sử và nghệ thuật truyền thống",
    icon: Landmark,
    tag: "Văn hóa / Lịch sử",
  },
  {
    id: "news",
    name: "Tin tức & Thời sự",
    japaneseName: "ニュース・NHK & News",
    description: "Chuẩn ngữ pháp N2/N1, phát âm phát thanh viên chuẩn mực",
    icon: Newspaper,
    tag: "NHK / Thời sự",
  },
  {
    id: "music",
    name: "Âm nhạc & J-Pop",
    japaneseName: "J-POP・音楽・歌詞",
    description: "Phân tích ca từ, ca khúc nổi tiếng và nhạc phim Anime",
    icon: Music,
    tag: "J-Pop / Lyric",
  },
  {
    id: "drama",
    name: "J-Drama & Phim ảnh",
    japaneseName: "日本のドラマ・映画",
    description: "Phản xạ giao tiếp thực tế, đối thoại nhanh và tâm lý xã hội",
    icon: Clapperboard,
    tag: "Drama / Cinema",
  },
  {
    id: "podcast",
    name: "Podcast & Bản xứ",
    japaneseName: "対談・ポッドキャスト",
    description: "Hội thoại 100% tự nhiên không kịch bản, luyện nghe thụ động",
    icon: Mic,
    tag: "Podcast / 1-on-1",
  },
  {
    id: "business",
    name: "Tiếng Nhật thương mại",
    japaneseName: "ビジネス日本語・敬語",
    description: "Kính ngữ Keigo, viết email thương mại và kỹ năng phỏng vấn",
    icon: Briefcase,
    tag: "Keigo / Doanh nghiệp",
  },
];

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  onClose,
  profile,
  onSave,
}) => {
  const [activeTab, setActiveTab] = useState<"general" | "interests">("general");
  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio);
  const [currentLevel, setCurrentLevel] = useState<JLPTLevel>(
    profile.currentLevel || profile.jlptTarget || "N2"
  );
  const [avatar, setAvatar] = useState(profile.avatar);
  const [interests, setInterests] = useState<string[]>(
    profile.interests || ["anime", "vlog", "culture", "news", "music"]
  );
  const [dailyLearningMinutes] = useState<number>(
    profile.dailyLearningMinutes || 20
  );
  const [sessionDurationMinutes] = useState<number>(
    profile.sessionDurationMinutes || 10
  );

  // File upload state & ref
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  React.useEffect(() => {
    if (!isOpen) return;
    setName(profile.name);
    setBio(profile.bio);
    setCurrentLevel(profile.currentLevel || profile.jlptTarget || "N5");
    setAvatar(resolveAvatarSrc(profile.avatar, false));
    setInterests(
      profile.interests || ["anime", "vlog", "culture", "news", "music"]
    );
    setUploadedFile(null);
    setUploadedFileName(null);
    setUploadError(null);
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const toggleInterest = (id: string) => {
    setInterests((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (interests.length === INTEREST_ITEMS.length) {
      setInterests([]);
    } else {
      setInterests(INTEREST_ITEMS.map((item) => item.id));
    }
  };

  const handleTriggerUpload = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);

    // Kiểm tra định dạng hình ảnh hợp lệ
    if (!file.type.startsWith("image/")) {
      setUploadError("Vui lòng chọn file hình ảnh hợp lệ (PNG, JPG, JPEG, WebP)!");
      return;
    }

    // Giới hạn dung lượng tối đa 5MB
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Dung lượng ảnh tối đa 5MB. Vui lòng chọn ảnh nhẹ hơn!");
      return;
    }

    setUploadedFile(file);
    setUploadedFileName(file.name);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatar(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveUploadedAvatar = () => {
    setAvatar(resolveAvatarSrc(profile.avatar, false));
    setUploadedFile(null);
    setUploadedFileName(null);
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      name,
      bio,
      currentLevel,
      jlptTarget: currentLevel,
      avatar,
      interests,
      dailyLearningMinutes,
      sessionDurationMinutes,
      avatarFile: uploadedFile || undefined,
    });
    onClose();
  };

  const isCustomUploaded = Boolean(avatar && (avatar.startsWith("data:") || uploadedFileName));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="w-full max-w-xl max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div>
            <h3 className="text-lg font-black text-slate-900 dark:text-white">
              Chỉnh sửa hồ sơ học viên
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cập nhật thông tin cá nhân và sở thích video học tập
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Small Navigation Tabs */}
        <div className="px-6 pt-3 shrink-0">
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl">
            <button
              type="button"
              onClick={() => setActiveTab("general")}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                activeTab === "general"
                  ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <User className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>Thông tin chung</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("interests")}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                activeTab === "interests"
                  ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <Heart className="w-3.5 h-3.5 text-[#E8A33D] fill-[#E8A33D]/20" />
              <span>Sở thích video</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  activeTab === "interests"
                    ? "bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-300"
                    : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                }`}
              >
                {interests.length}
              </span>
            </button>
          </div>
        </div>

        {/* Scrollable Form Content */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 text-xs">
            {/* TAB 1: THÔNG TIN CHUNG */}
            {activeTab === "general" && (
              <div className="space-y-4 animate-in fade-in duration-150">
                {/* Input file ẩn */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/jpg,image/webp"
                  className="hidden"
                  onChange={handleFileChange}
                />

                {/* Avatar selector & File upload */}
                <div className="space-y-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5 text-[#5B8267]" />
                      <span>Ảnh đại diện</span>
                    </label>
                    <span className="text-[11px] text-slate-400">
                      Tải file từ máy hoặc chọn mẫu
                    </span>
                  </div>

                  {/* Vùng tải file từ máy tính */}
                  <div className="flex items-center gap-3.5 p-3 rounded-xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 hover:border-[#5B8267] dark:hover:border-[#5B8267] transition-all">
                    <div className="relative w-14 h-14 rounded-full overflow-hidden border-2 border-[#5B8267] shrink-0 bg-slate-100 dark:bg-slate-800 shadow-sm">
                      <img
                        src={resolveAvatarSrc(avatar, true)}
                        alt="Avatar preview"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const img = e.currentTarget;
                          if (!img.src.endsWith(DEFAULT_AVATAR_URL)) {
                            img.src = DEFAULT_AVATAR_URL;
                          }
                        }}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <button
                          type="button"
                          onClick={handleTriggerUpload}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5B8267] hover:bg-[#4a6b54] text-white font-bold text-xs shadow-xs transition-all active:scale-95 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Tải ảnh từ máy tính</span>
                        </button>

                        {isCustomUploaded && (
                          <button
                            type="button"
                            onClick={handleRemoveUploadedAvatar}
                            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-medium text-xs transition-colors"
                            title="Xóa ảnh vừa tải lên"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Đặt lại</span>
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {uploadedFileName
                          ? `Đã chọn: ${uploadedFileName}`
                          : "Hỗ trợ PNG, JPG, JPEG, WebP (Tối đa 5MB)"}
                      </p>
                    </div>
                  </div>

                  {/* Thông báo lỗi khi upload */}
                  {uploadError && (
                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{uploadError}</span>
                    </div>
                  )}

                  {/* Hoặc chọn avatar mẫu */}
                  <div className="pt-2">
                    <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-2">
                      Hoặc chọn nhanh ảnh đại diện mẫu có sẵn:
                    </label>
                    <div className="flex items-center gap-3">
                      {[DEFAULT_AVATAR_URL, ...AVATAR_OPTIONS].map((imgUrl, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setAvatar(imgUrl);
                            setUploadedFile(null);
                            setUploadedFileName(null);
                            setUploadError(null);
                          }}
                          title={idx === 0 ? "Avatar mặc định" : `Ảnh mẫu ${idx}`}
                          className={`relative w-11 h-11 rounded-full overflow-hidden border-2 transition-all cursor-pointer ${
                            resolveAvatarSrc(avatar, true) === imgUrl
                              ? "border-[#5B8267] ring-2 ring-[#5B8267]/30 scale-105"
                              : "border-slate-200 hover:border-slate-300 opacity-70 hover:opacity-100"
                          }`}
                        >
                          <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                          {resolveAvatarSrc(avatar, true) === imgUrl && (
                            <div className="absolute inset-0 bg-[#5B8267]/30 flex items-center justify-center">
                              <Check className="w-4 h-4 text-white stroke-[3]" />
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Full Name */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 dark:text-slate-300">
                    Họ và tên
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white font-medium focus:border-[#5B8267] focus:bg-white dark:focus:bg-slate-900 focus:outline-none transition-all"
                  />
                </div>

                {/* Current JLPT Level */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 dark:text-slate-300">
                    Trình độ hiện tại (JLPT)
                  </label>
                  <div className="grid grid-cols-5 gap-2">
                    {JLPT_LEVELS.map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setCurrentLevel(lvl)}
                        className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                          currentLevel === lvl
                            ? "bg-[#5B8267] text-white border-[#5B8267] shadow-xs"
                            : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: SỞ THÍCH VIDEO (INTERESTS) */}
            {activeTab === "interests" && (
              <div className="space-y-3.5 animate-in fade-in duration-150">
                {/* Guidance & Quick actions */}
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-750">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#5B8267]" />
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 font-medium">
                      Đã chọn <strong className="text-slate-900 dark:text-white">{interests.length}/{INTEREST_ITEMS.length}</strong> chủ đề ưa thích
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    className="text-[11px] font-bold text-[#5B8267] hover:underline"
                  >
                    {interests.length === INTEREST_ITEMS.length ? "Bỏ chọn tất cả" : "Chọn tất cả"}
                  </button>
                </div>

                {/* Grid of Interests */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {INTEREST_ITEMS.map((item) => {
                    const isSelected = interests.includes(item.id);
                    const IconComponent = item.icon;

                    return (
                      <div
                        key={item.id}
                        onClick={() => toggleInterest(item.id)}
                        className={`group relative p-3 rounded-2xl border transition-all cursor-pointer select-none flex items-start gap-2.5 ${
                          isSelected
                            ? "bg-[#5B8267]/5 border-[#5B8267] dark:bg-[#5B8267]/10 dark:border-[#5B8267]"
                            : "bg-white dark:bg-slate-850 border-slate-200 dark:border-slate-750 hover:border-slate-300 dark:hover:border-slate-600"
                        }`}
                      >
                        {/* Left Icon */}
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                            isSelected
                              ? "bg-[#5B8267] text-white shadow-xs"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-300"
                          }`}
                        >
                          <IconComponent className="w-4 h-4" />
                        </div>

                        {/* Text info */}
                        <div className="flex-1 min-w-0 pr-4">
                          <div className="flex items-center gap-1.5">
                            <h4
                              className={`text-xs font-bold truncate ${
                                isSelected
                                  ? "text-[#5B8267] dark:text-emerald-400"
                                  : "text-slate-800 dark:text-slate-200"
                              }`}
                            >
                              {item.name}
                            </h4>
                          </div>
                          <span className="block text-[10px] text-slate-400 dark:text-slate-500 font-mono leading-tight">
                            {item.japaneseName}
                          </span>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5 leading-snug">
                            {item.description}
                          </p>
                        </div>

                        {/* Right Checkbox Indicator */}
                        <div
                          className={`w-5 h-5 rounded-lg flex items-center justify-center border transition-all shrink-0 ${
                            isSelected
                              ? "bg-[#5B8267] border-[#5B8267] text-white shadow-2xs"
                              : "border-slate-300 dark:border-slate-650 bg-slate-50 dark:bg-slate-800/80"
                          }`}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <p className="text-[10px] text-slate-400 dark:text-slate-500 italic text-center pt-1">
                  💡 Gợi ý: Hệ thống Rakushu sẽ ưu tiên các video thuộc chủ đề bạn đã chọn vào mục đề xuất và trang khám phá.
                </p>
              </div>
            )}
          </div>

          {/* Modal Actions Footer */}
          <div className="px-6 py-3.5 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              {activeTab === "interests" ? `${interests.length} thể loại đã chọn` : "Thông tin cá nhân"}
            </span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold transition-colors"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white font-bold shadow-xs transition-all active:scale-98"
              >
                Lưu thay đổi
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
