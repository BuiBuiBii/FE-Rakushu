"use client";

import React, { useState, useEffect } from "react";
import {
  Users2,
  Calendar,
  Lock,
  Globe,
  Clock,
  Sparkles,
  ArrowRight,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { ShadowingMaterialDto } from "@/types/shadowing";
import { cn } from "@/lib/utils";

interface Step3SessionCreatorProps {
  selectedMaterial: ShadowingMaterialDto | null;
  videoTitle?: string;
  isCreating: boolean;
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
  isCreating,
  onSubmit,
}: Step3SessionCreatorProps) {
  const [title, setTitle] = useState("");
  const [visibility, setVisibility] = useState<"Public" | "Private">("Public");
  const [scheduledTime, setScheduledTime] = useState(getDefaultScheduledTime(10));

  useEffect(() => {
    if (selectedMaterial) {
      setTitle(`Luyện nói: ${selectedMaterial.name || "Hội thoại"}`);
    }
  }, [selectedMaterial]);

  const handleQuickTime = (mins: number) => {
    setScheduledTime(getDefaultScheduledTime(mins));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMaterial) return;

    const isoDate = new Date(scheduledTime).toISOString();
    onSubmit({
      title: title.trim() || "Phòng luyện nói phân vai",
      visibility,
      scheduledStartAt: isoDate,
    });
  };

  if (!selectedMaterial) {
    return (
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-6 text-center text-slate-400">
        <Users2 className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm font-medium">Chưa chọn trích đoạn</p>
        <p className="text-xs mt-1">
          Vui lòng chọn một trích đoạn ở trạng thái "Sẵn sàng" ở Bước 2 để thiết lập phòng.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-5 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-full bg-[#5B8267] text-white text-xs font-bold flex items-center justify-center shrink-0">
            3
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Thiết lập phòng luyện tập
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cài đặt tiêu đề, chế độ hiển thị và thời gian bắt đầu
            </p>
          </div>
        </div>
      </div>

      {/* Selected Material Summary Card */}
      <div className="p-4 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/15 border border-[#5B8267]/20 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#5B8267] dark:text-emerald-400 uppercase tracking-wider">
            Trích đoạn đã chọn
          </span>
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-white/80 dark:bg-slate-900/80 text-slate-700 dark:text-slate-300">
            {(selectedMaterial.roles || []).length} nhân vật
          </span>
        </div>

        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
          {selectedMaterial.name || "Trích đoạn hội thoại"}
        </p>

        {videoTitle && (
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Thuộc bài học: {videoTitle}
          </p>
        )}
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Title */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Tiêu đề phòng luyện nói
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Nhập tên phòng..."
            required
            className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
          />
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
                  : "border-slate-200 dark:border-slate-750 bg-slate-50 dark:bg-slate-800/40"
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
                  Công khai (Public)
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
                  : "border-slate-200 dark:border-slate-750 bg-slate-50 dark:bg-slate-800/40"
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
                  Riêng tư (Private)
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
          <div className="flex items-center justify-between">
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

          <div className="relative">
            <input
              type="datetime-local"
              value={scheduledTime}
              onChange={(e) => setScheduledTime(e.target.value)}
              required
              className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
            />
          </div>
        </div>

        {/* Submit */}
        <div className="pt-3">
          <button
            type="submit"
            disabled={isCreating}
            className="w-full py-3 rounded-xl text-sm font-bold text-white bg-[#5B8267] hover:bg-[#476952] disabled:opacity-50 disabled:cursor-not-allowed transition-all inline-flex items-center justify-center gap-2 shadow-sm"
          >
            {isCreating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang khởi tạo phòng luyện tập...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Tạo phòng và vào ngay</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          <p className="text-[11px] text-center text-slate-400 mt-2">
            Sau khi tạo, bạn sẽ là Chủ phòng (Host) và được đưa thẳng vào phòng để chuẩn bị.
          </p>
        </div>
      </form>
    </div>
  );
}

