"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Lock,
  Globe,
  Sparkles,
  ArrowRight,
  Loader2,
  X,
  Film,
  AlertCircle,
} from "lucide-react";
import { ShadowingMaterialDto } from "@/types/shadowing";
import { SpeakerDto } from "@/types/speaker";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";

interface Step3SessionCreatorProps {
  selectedMaterial: ShadowingMaterialDto | null;
  videoTitle?: string;
  videoThumbnailUrl?: string;
  speakers?: SpeakerDto[];
  isCreating: boolean;
  submitError?: string | null;
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    visibility: "Public" | "Private";
    scheduledStartAt: string;
  }) => void;
}

function getDefaultScheduledTime(minutesFromNow = 10): string {
  const d = new Date(Date.now() + minutesFromNow * 60 * 1000);
  // Format for datetime-local input: YYYY-MM-DDTHH:mm
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function Step3SessionCreator({
  selectedMaterial,
  videoTitle,
  videoThumbnailUrl,
  speakers = [],
  isCreating,
  submitError,
  onClose,
  onSubmit,
}: Step3SessionCreatorProps) {
  const [title, setTitle] = useState("");
  const [visibility, setVisibility] = useState<"Public" | "Private">("Public");
  const [scheduledTime, setScheduledTime] = useState(getDefaultScheduledTime(10));
  const [fieldErrors, setFieldErrors] = useState<{
    title?: string;
    scheduledTime?: string;
  }>({});

  useEffect(() => {
    if (selectedMaterial) {
      setTitle(`Luyện nói: ${selectedMaterial.name || "Hội thoại"}`);
      setScheduledTime(getDefaultScheduledTime(10));
      setFieldErrors({});
    }
  }, [selectedMaterial]);

  useEffect(() => {
    if (!selectedMaterial) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isCreating) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [selectedMaterial, isCreating, onClose]);

  const speakerMap = useMemo(() => {
    const map = new Map<string, SpeakerDto>();
    speakers.forEach((sp) => {
      if (sp.id) map.set(sp.id.toLowerCase(), sp);
      if (sp.name) map.set(sp.name.toLowerCase(), sp);
    });
    return map;
  }, [speakers]);

  if (!selectedMaterial) {
    return null;
  }

  const handleQuickTime = (mins: number) => {
    setScheduledTime(getDefaultScheduledTime(mins));
    setFieldErrors((prev) => ({ ...prev, scheduledTime: undefined }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMaterial) return;

    const nextErrors: { title?: string; scheduledTime?: string } = {};
    const cleanTitle = title.trim();

    if (!cleanTitle) {
      nextErrors.title = "Vui lòng nhập tiêu đề cho phòng luyện nói.";
    } else if (cleanTitle.length < 3) {
      nextErrors.title = "Tiêu đề phòng cần có ít nhất 3 ký tự.";
    } else if (cleanTitle.length > 100) {
      nextErrors.title = "Tiêu đề phòng không được vượt quá 100 ký tự.";
    }

    if (!scheduledTime) {
      nextErrors.scheduledTime = "Vui lòng chọn thời gian bắt đầu dự kiến.";
    } else {
      const parsedDate = new Date(scheduledTime);
      if (Number.isNaN(parsedDate.getTime())) {
        nextErrors.scheduledTime = "Thời gian bắt đầu không hợp lệ.";
      } else if (parsedDate.getTime() <= Date.now() + 30 * 1000) {
        nextErrors.scheduledTime =
          "Thời gian bắt đầu dự kiến phải lớn hơn thời điểm hiện tại.";
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      toast.error(nextErrors.title || nextErrors.scheduledTime || "Vui lòng kiểm tra lại thông tin.");
      return;
    }

    setFieldErrors({});
    const isoDate = new Date(scheduledTime).toISOString();
    onSubmit({
      title: cleanTitle,
      visibility,
      scheduledStartAt: isoDate,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-session-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={() => {
        if (!isCreating) onClose();
      }}
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-full bg-[#5B8267] text-white text-xs font-bold flex items-center justify-center shrink-0">
              3
            </span>
            <div>
              <h2
                id="create-session-modal-title"
                className="text-base font-bold text-slate-900 dark:text-slate-100"
              >
                Thiết lập phòng luyện tập
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cài đặt tiêu đề, chế độ hiển thị và thời gian bắt đầu
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isCreating}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
            title="Đóng"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
          {/* Selected Material Summary Card */}
          <div className="p-3.5 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/15 border border-[#5B8267]/20 flex flex-col sm:flex-row gap-3.5 items-start sm:items-center">
            <div className="w-full sm:w-28 aspect-video rounded-lg overflow-hidden bg-slate-900 border border-slate-200/70 dark:border-slate-700 shrink-0">
              {videoThumbnailUrl ? (
                <img
                  src={videoThumbnailUrl}
                  alt={videoTitle || "Video bài học"}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-500">
                  <Film className="w-5 h-5" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold text-[#5B8267] dark:text-emerald-400 uppercase tracking-wider">
                  Trích đoạn đã chọn
                </span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/80 dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 shrink-0">
                  {(selectedMaterial.roles || []).length} nhân vật
                </span>
              </div>

              <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                {selectedMaterial.name || "Trích đoạn hội thoại"}
              </p>

              {videoTitle && (
                <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                  Bài học: {videoTitle}
                </p>
              )}

              {/* Character chips with avatar & theme color */}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {(selectedMaterial.roles || []).map((r) => {
                  const matchedSp =
                    (r.speakerId
                      ? speakerMap.get(r.speakerId.toLowerCase())
                      : undefined) ||
                    (r.speaker?.name
                      ? speakerMap.get(r.speaker.name.toLowerCase())
                      : undefined);
                  const roleName =
                    r.speaker?.name || matchedSp?.name || "Nhân vật";
                  const roleAvatar =
                    r.speaker?.avatarUrl || matchedSp?.avatarUrl;
                  const roleColor =
                    r.speaker?.themeColor || matchedSp?.themeColor || "#5B8267";

                  return (
                    <span
                      key={r.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold border bg-white/85 dark:bg-slate-900/80"
                      style={{
                        borderColor: `${roleColor}50`,
                        color: roleColor,
                      }}
                    >
                      {roleAvatar ? (
                        <img
                          src={roleAvatar}
                          alt={roleName}
                          className="w-3.5 h-3.5 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <span
                          className="w-3.5 h-3.5 rounded-full flex items-center justify-center text-[8px] font-bold text-white shrink-0"
                          style={{ backgroundColor: roleColor }}
                        >
                          {roleName.charAt(0).toUpperCase()}
                        </span>
                      )}
                      <span>{roleName}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {/* Title */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Tiêu đề phòng luyện nói <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (fieldErrors.title) {
                    setFieldErrors((prev) => ({ ...prev, title: undefined }));
                  }
                }}
                placeholder="Nhập tên phòng..."
                maxLength={120}
                className={cn(
                  "w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2",
                  fieldErrors.title
                    ? "border-rose-400 focus:ring-rose-400/50"
                    : "border-slate-200 dark:border-slate-700 focus:ring-[#5B8267]"
                )}
              />
              {fieldErrors.title && (
                <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                  {fieldErrors.title}
                </p>
              )}
            </div>

            {/* Visibility: Public vs Private */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Chế độ hiển thị
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setVisibility("Public")}
                  className={cn(
                    "p-3 rounded-xl border text-left transition-all flex items-start gap-3",
                    visibility === "Public"
                      ? "border-[#5B8267] bg-[#5B8267]/5 dark:bg-[#5B8267]/10"
                      : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40"
                  )}
                >
                  <Globe
                    className={cn(
                      "w-4 h-4 mt-0.5 shrink-0",
                      visibility === "Public"
                        ? "text-[#5B8267]"
                        : "text-slate-400"
                    )}
                  />
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Công khai
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                      Mọi học viên ở sảnh chờ đều có thể thấy và tham gia.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setVisibility("Private")}
                  className={cn(
                    "p-3 rounded-xl border text-left transition-all flex items-start gap-3",
                    visibility === "Private"
                      ? "border-[#5B8267] bg-[#5B8267]/5 dark:bg-[#5B8267]/10"
                      : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40"
                  )}
                >
                  <Lock
                    className={cn(
                      "w-4 h-4 mt-0.5 shrink-0",
                      visibility === "Private"
                        ? "text-[#5B8267]"
                        : "text-slate-400"
                    )}
                  />
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Riêng tư
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                      Chỉ những người nhận được lời mời mới có thể vào phòng.
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Scheduled Start Time */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Thời gian bắt đầu dự kiến
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleQuickTime(5)}
                    className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                  >
                    +5 phút
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickTime(15)}
                    className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                  >
                    +15 phút
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickTime(30)}
                    className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                  >
                    +30 phút
                  </button>
                </div>
              </div>

              <input
                type="datetime-local"
                value={scheduledTime}
                onChange={(e) => {
                  setScheduledTime(e.target.value);
                  if (fieldErrors.scheduledTime) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      scheduledTime: undefined,
                    }));
                  }
                }}
                className={cn(
                  "w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2",
                  fieldErrors.scheduledTime
                    ? "border-rose-400 focus:ring-rose-400/50"
                    : "border-slate-200 dark:border-slate-700 focus:ring-[#5B8267]"
                )}
              />
              {fieldErrors.scheduledTime && (
                <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                  {fieldErrors.scheduledTime}
                </p>
              )}
            </div>

            {submitError && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            {/* Footer Actions */}
            <div className="pt-3 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={isCreating}
                className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-all"
              >
                Đóng
              </button>

              <button
                type="submit"
                disabled={isCreating}
                className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-[#5B8267] hover:bg-[#476952] disabled:opacity-50 disabled:cursor-not-allowed transition-all inline-flex items-center justify-center gap-2 shadow-sm"
              >
                {isCreating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang khởi tạo phòng...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Tạo phòng và vào ngay</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>

            <p className="text-[11px] text-center text-slate-400">
              Sau khi tạo, bạn sẽ là Chủ phòng và được đưa thẳng vào phòng để chuẩn bị.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
