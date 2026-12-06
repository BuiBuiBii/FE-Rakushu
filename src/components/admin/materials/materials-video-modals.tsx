"use client";

import React, { useState, useEffect } from "react";
import {
  Sparkles,
  ShieldCheck,
  FolderKanban,
  Tag,
  AlertTriangle,
  Loader2,
  CheckCircle2,
  X,
  Lock,
} from "lucide-react";
import { LearnerVideoItem } from "@/types/video-api";
import { SeriesResponse } from "@/types/series";
import { ContentCategoryResponse } from "@/types/content-category";
import { videoApi } from "@/api/video.api";
import toast from "react-hot-toast";

// =========================================================================
// 1. PROMOTE TO CURATED MODAL
// =========================================================================

interface PromoteVideoModalProps {
  video: LearnerVideoItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => Promise<void>;
}

export function PromoteVideoModal({
  video,
  isOpen,
  onClose,
  onSuccess,
}: PromoteVideoModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !video) return null;

  const handlePromote = async () => {
    setIsSubmitting(true);
    try {
      await videoApi.promoteToCurated(video.id);
      toast.success(`Đã nâng cấp video "${video.title}" thành Video Hệ thống (Curated)!`);
      await onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Không thể nâng cấp video thành Curated.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45 shrink-0">
            <Sparkles className="w-5 h-5 text-[#5B8267] dark:text-[#b5dec0]" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Nâng cấp thành Video Hệ thống
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Chuyển đổi nguồn học liệu sang Curated chính thức
            </p>
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0e161e]/80 border border-slate-200/80 dark:border-slate-800 mb-4 text-xs">
          <div className="font-semibold text-slate-900 dark:text-white mb-1 line-clamp-1">
            {video.title}
          </div>
          <div className="text-slate-500 dark:text-slate-400 text-[11px]">
            Người đóng góp:{" "}
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {video.learner?.fullName || video.learner?.email || "Học viên"}
            </span>
          </div>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-5">
          Khi nâng cấp, video sẽ được gán nhãn <strong>Video Chuẩn Hệ Thống (Curated)</strong>,
          hiển thị ưu tiên trên trang Khám phá cho toàn bộ học viên và được bảo trợ chất lượng bởi đội ngũ Curator.
        </p>

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition-colors"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handlePromote}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4d6f57] text-white transition-colors flex items-center gap-1.5 shadow-xs"
          >
            {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Xác nhận Nâng cấp</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 2. ASSIGN SERIES / CHANGE CATEGORY MODAL
// =========================================================================

interface AssignSeriesCategoryModalProps {
  video: LearnerVideoItem | null;
  seriesList: SeriesResponse[];
  categoriesList: ContentCategoryResponse[];
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => Promise<void>;
}

export function AssignSeriesCategoryModal({
  video,
  seriesList,
  categoriesList,
  isOpen,
  onClose,
  onSuccess,
}: AssignSeriesCategoryModalProps) {
  const [selectedSeriesId, setSelectedSeriesId] = useState<string>("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [sortOrder, setSortOrder] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (video) {
      setSelectedSeriesId(video.series?.id || (video as any).seriesId || "");
      setSelectedCategoryId(video.contentCategory?.id || (video as any).contentCategoryId || "");
      setSortOrder(video.sortOrder ?? 0);
    }
  }, [video]);

  if (!isOpen || !video) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await videoApi.updateVideo(video.id, {
        title: video.title,
        description: video.description,
        seriesId: selectedSeriesId.trim() || undefined,
        contentCategoryId: selectedCategoryId.trim() || undefined,
        sortOrder: Number(sortOrder) || 0,
      });
      toast.success("Đã cập nhật Tuyển tập và Thể loại cho video!");
      await onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Không thể cập nhật thông tin video.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl">
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
          <FolderKanban className="w-4 h-4 text-[#5B8267]" />
          <span>Gán Tuyển tập & Thể loại Video</span>
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 line-clamp-1">
          {video.title}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Select Series */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
              <FolderKanban className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Gán vào Tuyển tập (Series / Giáo trình)</span>
            </label>
            <select
              value={selectedSeriesId}
              onChange={(e) => setSelectedSeriesId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 text-slate-900 dark:text-white"
            >
              <option value="">-- Không thuộc tuyển tập nào (Video đơn) --</option>
              {seriesList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} {s.japaneseName ? `(${s.japaneseName})` : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Select Category */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]" />
              <span>Chủ đề / Thể loại (Category)</span>
            </label>
            <select
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-[#a3c4ad]/40 text-slate-900 dark:text-white"
            >
              <option value="">-- Chọn thể loại nội dung --</option>
              {categoriesList.map((c) => (
                <option key={c.id} value={c.id}>
                  [{c.code}] {c.name} {c.japaneseName ? `(${c.japaneseName})` : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Sort order */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Thứ tự tập trong Series (Sort Order)
            </label>
            <input
              type="number"
              min="0"
              value={sortOrder}
              onChange={(e) => setSortOrder(parseInt(e.target.value, 10) || 0)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 font-medium transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white font-semibold transition-colors flex items-center gap-1.5"
            >
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Lưu thay đổi</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =========================================================================
// 3. ARCHIVE / SOFT DELETE MODAL
// =========================================================================

interface ArchiveVideoModalProps {
  video: LearnerVideoItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => Promise<void>;
}

export function ArchiveVideoModal({
  video,
  isOpen,
  onClose,
  onSuccess,
}: ArchiveVideoModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !video) return null;

  const handleArchive = async () => {
    setIsSubmitting(true);
    try {
      // 7 = Archived (Soft Delete from active index)
      await videoApi.updateVideoStatus(video.id, {
        newStatus: 7,
        rejectionReason: "Khóa / Gỡ bỏ học liệu bởi Quản trị viên (Admin Archive)",
      });
      toast.success(`Đã khóa / gỡ bỏ video "${video.title}" khỏi giao diện học viên.`);
      await onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Không thể khóa video.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center bg-rose-50 dark:bg-rose-950/60 text-rose-600 border border-rose-200 dark:border-rose-900 shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Khóa / Gỡ bỏ Học liệu (Archive)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ẩn ngay lập tức khỏi giao diện học viên
            </p>
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0e161e]/80 border border-slate-200/80 dark:border-slate-800 mb-4 text-xs">
          <div className="font-semibold text-slate-900 dark:text-white mb-1 line-clamp-1">
            {video.title}
          </div>
          <div className="text-[11px] text-slate-400">
            ID: <span className="font-mono">{video.id}</span>
          </div>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-5">
          Hành động này sẽ chuyển trạng thái video thành <strong>Archived (Status = 7)</strong>.
          Video sẽ bị ẩn ngay lập tức khỏi trang chủ, kho bài học và ứng dụng của học viên
          (dùng trong trường hợp vi phạm bản quyền hoặc nội dung không đạt chuẩn).
        </p>

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition-colors"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleArchive}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors flex items-center gap-1.5 shadow-xs"
          >
            {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Xác nhận Khóa (Archive)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
