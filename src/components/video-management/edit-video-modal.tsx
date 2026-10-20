"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Edit3,
  Tag,
  FileText,
  Layers,
  Hash,
  Loader2,
  AlertCircle,
  Check,
} from "lucide-react";
import { ImportedVideo } from "@/types/video-management";
import { UpdateVideoRequest } from "@/types/video-api";
import { videoApi, profileApi } from "@/api";
import { ContentCategoryItem } from "@/types/profile";

const FALLBACK_CATEGORIES: ContentCategoryItem[] = [
  { id: "e1e2d832-8495-46aa-a39c-535dbe1c9001", code: "ENTERTAINMENT", name: "Anime & Giải trí", japaneseName: "アニメ・娯楽" },
  { id: "e1e2d832-8495-46aa-a39c-535dbe1c9002", code: "LEARNING", name: "Học tập & Tin tức NHK", japaneseName: "学習・NHKニュース" },
  { id: "e1e2d832-8495-46aa-a39c-535dbe1c9003", code: "TRAVEL", name: "Du lịch & Đời sống Nhật", japaneseName: "旅行・生活" },
  { id: "e1e2d832-8495-46aa-a39c-535dbe1c9004", code: "BUSINESS", name: "Kinh doanh & Công việc", japaneseName: "ビジネス・仕事" },
  { id: "e1e2d832-8495-46aa-a39c-535dbe1c9005", code: "CULTURE", name: "Văn hóa & Lịch sử Nhật Bản", japaneseName: "伝統文化・歴史" },
  { id: "e1e2d832-8495-46aa-a39c-535dbe1c9006", code: "DAILY", name: "Giao tiếp đời sống hàng ngày", japaneseName: "日常会話" },
];

interface EditVideoModalProps {
  isOpen: boolean;
  video: ImportedVideo | null;
  onClose: () => void;
  onSuccess: (updated: {
    id: string;
    title: string;
    description?: string;
    category: string;
    contentCategoryId?: string;
    seriesId?: string;
    sortOrder?: number;
  }) => void;
}

function parseApiError(err: any): string {
  if (!err) return "Đã xảy ra lỗi không xác định.";
  const response = err.response;
  if (!response) {
    return err.message || "Không thể kết nối đến máy chủ.";
  }
  const status = response.status;
  const statusText = response.statusText || "";
  const data = response.data;
  const header = `[HTTP ${status}${statusText ? ` - ${statusText}` : ""}]:`;

  if (typeof data === "string" && data.trim()) return `${header} ${data.trim()}`;
  if (data && typeof data === "object") {
    if (data.errors && typeof data.errors === "object") {
      const errorLines: string[] = [];
      for (const [field, msgs] of Object.entries(data.errors)) {
        if (Array.isArray(msgs)) {
          errorLines.push(`• ${field}: ${msgs.join("; ")}`);
        } else if (typeof msgs === "string") {
          errorLines.push(`• ${field}: ${msgs}`);
        }
      }
      if (errorLines.length > 0) {
        return `${header} ${data.title || "Dữ liệu không hợp lệ:"}\n${errorLines.join("\n")}`;
      }
    }
    const msg = data.detail || data.message || data.title;
    if (msg) return `${header} ${msg}`;
  }
  return `${header} Cập nhật thông tin video thất bại.`;
}

export function EditVideoModal({
  isOpen,
  video,
  onClose,
  onSuccess,
}: EditVideoModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [contentCategoryId, setContentCategoryId] = useState("");
  const [seriesId, setSeriesId] = useState("");
  const [sortOrder, setSortOrder] = useState<number>(0);

  const [categories, setCategories] = useState<ContentCategoryItem[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Load danh mục khi modal mở
  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;
    const fetchCats = async () => {
      setIsLoadingCategories(true);
      try {
        const list = await profileApi.getContentCategories();
        if (isMounted) {
          if (list && list.length > 0) {
            setCategories(list);
          } else {
            setCategories(FALLBACK_CATEGORIES);
          }
        }
      } catch {
        if (isMounted) setCategories(FALLBACK_CATEGORIES);
      } finally {
        if (isMounted) setIsLoadingCategories(false);
      }
    };
    fetchCats();
    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  // Khởi tạo form khi video thay đổi
  useEffect(() => {
    if (video) {
      setTitle(video.title || "");
      setDescription(video.description || "");
      setContentCategoryId(video.contentCategoryId || "");
      setSeriesId(video.seriesId || "");
      setSortOrder(video.sortOrder || 0);
      setErrorMsg(null);
    }
  }, [video]);

  if (!isOpen || !video) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg("Vui lòng nhập tiêu đề cho video.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    const guidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    const validSeriesId = seriesId.trim() && guidRegex.test(seriesId.trim()) ? seriesId.trim() : undefined;
    const validCategoryId = contentCategoryId.trim() && guidRegex.test(contentCategoryId.trim())
      ? contentCategoryId.trim()
      : (contentCategoryId.trim() || undefined);

    const payload: UpdateVideoRequest = {
      title: title.trim(),
      description: description.trim() || undefined,
      contentCategoryId: validCategoryId,
      seriesId: validSeriesId,
      sortOrder: Number(sortOrder) || 0,
    };

    try {
      await videoApi.updateVideo(video.id, payload);
      const chosenCat = categories.find((c) => c.id === validCategoryId);
      onSuccess({
        id: video.id,
        title: title.trim(),
        description: description.trim() || undefined,
        category: chosenCat?.name || video.category,
        contentCategoryId: validCategoryId,
        seriesId: validSeriesId,
        sortOrder: Number(sortOrder) || 0,
      });
      onClose();
    } catch (err: any) {
      console.error("Lỗi khi gọi PUT /api/videos/{id}:", err);
      const detailed = parseApiError(err);
      setErrorMsg(detailed);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0 bg-slate-50/70 dark:bg-slate-800/50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 flex items-center justify-center text-[#5B8267]">
              <Edit3 className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white leading-tight">
                Chỉnh sửa thông tin bài học
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Cập nhật thông tin qua endpoint PUT /api/videos/{`{id}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl hover:bg-slate-200/60 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 space-y-1.5 animate-in fade-in duration-150">
              <div className="flex items-center gap-2 font-bold text-rose-700">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Không thể cập nhật video:</span>
              </div>
              <div className="font-mono text-[11px] whitespace-pre-wrap leading-relaxed text-rose-950 p-2.5 bg-white/80 rounded-xl border border-rose-200">
                {errorMsg}
              </div>
            </div>
          )}

          {/* Video Preview Banner */}
          <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
            <div className="w-20 aspect-video rounded-xl overflow-hidden shrink-0 bg-slate-200 border border-slate-200/60">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={video.thumbnail}
                alt={video.title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=400&auto=format&fit=crop";
                }}
              />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 block truncate">
                ID: {video.id}
              </span>
              <p className="font-bold text-slate-800 dark:text-slate-200 text-xs truncate mt-0.5">
                {video.title}
              </p>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 inline-block mt-0.5">
                Trạng thái: {video.status}
              </span>
            </div>
          </div>

          {/* 1. Tiêu đề (title) */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <span>Tiêu đề bài học (title)</span>
                <span className="text-rose-500 font-extrabold">*</span>
              </span>
              <span className="text-[10px] font-mono text-slate-400">{title.length}/200</span>
            </label>
            <input
              type="text"
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nhập tiêu đề video..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:border-[#5B8267] transition-all"
            />
          </div>

          {/* 2. Mô tả (description) */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Mô tả video (description)</span>
              </span>
              <span className="text-[10px] font-mono text-slate-400">{description.length}/5000</span>
            </label>
            <textarea
              rows={3}
              maxLength={5000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Nội dung tóm tắt, từ vựng hoặc điểm ngữ pháp trọng tâm..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:border-[#5B8267] transition-all resize-none leading-relaxed"
            />
          </div>

          {/* 3. Thể loại nội dung (contentCategoryId) */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Thể loại nội dung (contentCategoryId)</span>
              </span>
              {isLoadingCategories && (
                <span className="text-[10px] text-slate-400 flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" /> Đang tải...
                </span>
              )}
            </label>
            <select
              value={contentCategoryId}
              onChange={(e) => setContentCategoryId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 cursor-pointer"
            >
              <option value="">-- Chọn danh mục bài học --</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.japaneseName ? `(${c.japaneseName})` : ""}
                </option>
              ))}
            </select>
          </div>

          {/* 4. Series ID & Thứ tự hiển thị (sortOrder) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            <div className="space-y-1.5">
              <label className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Mã chuỗi bài (seriesId)</span>
              </label>
              <input
                type="text"
                value={seriesId}
                onChange={(e) => setSeriesId(e.target.value)}
                placeholder="Chuỗi GUID (tùy chọn)..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Hash className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Thứ tự hiển thị (sortOrder)</span>
              </label>
              <input
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(parseInt(e.target.value, 10) || 0)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !title.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white font-bold transition-all shadow-md active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang lưu...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>Lưu thay đổi</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
