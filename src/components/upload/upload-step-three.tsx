"use client";

import React from "react";
import {
  FileVideo,
  Edit3,
  Film,
  Tag,
  Layers,
  Clock,
  Hash,
  Sparkles,
  Check,
  Camera,
  Link2,
  Copy,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Send,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ContentCategoryItem } from "@/types/profile";
import { SeriesResponse } from "@/types/series";
import { toSlug } from "@/lib/slug";
import { SourceTypeOption, formatBytes, formatToTimeSpan } from "./upload-types";

interface UploadStepThreeProps {
  title: string;
  duration: string;
  description: string;
  selectedCategory: ContentCategoryItem | undefined;
  selectedCategoryColor: string;
  selectedSeries: SeriesResponse | undefined;
  sortOrder: number;
  sourceType: string;
  availableSourceTypes: SourceTypeOption[];
  fileName: string;
  fileSize: number;
  videoKey: string;
  thumbnailKey: string;
  selectedThumbnailFile: File | null;
  thumbnailPreviewUrl: string;
  enableAiSubtitles: boolean;
  userSlug: string;
  userFullName: string;
  videoSlug: string;
  submitError: string | null;
  isSubmitting: boolean;
  uploadProgress: number;
  uploadedBytes: number;
  totalBytes: number;
  statusText: string;
  onBackToStepTwo: () => void;
  onSubmit: () => void;
  onCancelUpload: () => void;
  onCopySlug: () => void;
}

export function UploadStepThree({
  title,
  duration,
  description,
  selectedCategory,
  selectedCategoryColor,
  selectedSeries,
  sortOrder,
  sourceType,
  availableSourceTypes,
  fileName,
  fileSize,
  videoKey,
  thumbnailKey,
  selectedThumbnailFile,
  thumbnailPreviewUrl,
  enableAiSubtitles,
  userSlug,
  userFullName,
  videoSlug,
  submitError,
  isSubmitting,
  uploadProgress,
  uploadedBytes,
  totalBytes,
  statusText,
  onBackToStepTwo,
  onSubmit,
  onCancelUpload,
  onCopySlug,
}: UploadStepThreeProps) {
  const fullSlug = `${userSlug || toSlug(userFullName) || "user"}/${videoSlug || toSlug(title)}`;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          Bước 3: Xác nhận &amp; Gửi video kiểm duyệt
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Kiểm tra lại toàn bộ thông số kỹ thuật và nội dung bài học trước khi gửi đến đội ngũ kiểm duyệt.
        </p>
      </div>

      {submitError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 space-y-2 text-xs">
          <div className="flex items-center gap-2 font-bold text-rose-700">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>Không thể gửi video (Lỗi từ máy chủ):</span>
          </div>
          <div className="p-3 bg-white/90 rounded-xl border border-rose-200 text-rose-950 font-mono text-[11px] whitespace-pre-wrap leading-relaxed overflow-x-auto shadow-inner">
            {submitError}
          </div>
          <p className="text-[11px] text-rose-600 italic">
            💡 Vui lòng quay lại bước 2 để điều chỉnh các trường thông tin được liệt kê ở trên rồi thử lại.
          </p>
        </div>
      )}

      {/* Card tóm tắt thông tin bài học - Thiết kế trực quan & dễ nhìn */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-4">
        {/* Header card */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#5B8267]/10 flex items-center justify-center text-[#5B8267] shrink-0">
              <FileVideo className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Thông tin bài học
              </h3>
              <p className="text-[11px] text-slate-400 font-medium">
                Xem lại các thông số trước khi gửi phê duyệt
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onBackToStepTwo}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-[#5B8267] hover:bg-[#5B8267]/10 transition-colors shadow-2xs cursor-pointer active:scale-95"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Chỉnh sửa thông tin</span>
          </button>
        </div>

        <div className="space-y-3.5">
          {/* Tiêu đề & Mô tả bài học (Hero display) */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-50 via-slate-50 to-emerald-50/20 border border-slate-200/80 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Film className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Tiêu đề bài học</span>
              </span>
              <span className="px-2 py-0.5 rounded-md bg-[#5B8267]/10 text-[#5B8267] font-bold text-[10px] font-mono">
                {formatToTimeSpan(duration) || duration || "00:00"}
              </span>
            </div>
            <h4 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
              {title || "Chưa đặt tiêu đề"}
            </h4>
            {description ? (
              <div className="pt-2 border-t border-slate-200/70 text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">
                <span className="text-[11px] font-bold text-slate-500 block mb-0.5">Mô tả bài học:</span>
                {description}
              </div>
            ) : (
              <p className="text-[11px] text-slate-400 italic">Chưa nhập mô tả nội dung cho bài học này.</p>
            )}
          </div>

          {/* Lưới 4 thông số chính trực quan */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* 1. Thể loại nội dung */}
            <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 shadow-2xs space-y-1.5">
              <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Thể loại nội dung</span>
              </span>
              {selectedCategory ? (
                <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                  <span
                    className="px-2.5 py-1 rounded-lg text-xs font-bold text-white shadow-2xs flex items-center gap-1"
                    style={{ backgroundColor: selectedCategoryColor }}
                  >
                    <Tag className="w-3 h-3" />
                    <span>{selectedCategory.name}</span>
                  </span>
                  {selectedCategory.japaneseName && (
                    <span
                      className="text-[11px] font-japanese font-semibold px-2 py-0.5 rounded-md"
                      style={{
                        backgroundColor: `${selectedCategoryColor}18`,
                        color: selectedCategoryColor,
                      }}
                    >
                      ({selectedCategory.japaneseName})
                    </span>
                  )}
                </div>
              ) : (
                <p className="text-xs font-bold text-slate-800 pt-0.5">Mặc định</p>
              )}
            </div>

            {/* 2. Chuỗi bài giảng (Series) */}
            <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 shadow-2xs space-y-1.5">
              <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Series</span>
              </span>
              {selectedSeries ? (
                <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                  <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[#5B8267] text-white shadow-2xs flex items-center gap-1">
                    <Layers className="w-3 h-3" />
                    <span>{selectedSeries.name}</span>
                  </span>
                  {selectedSeries.japaneseName && (
                    <span className="text-[11px] font-japanese font-semibold px-2 py-0.5 rounded-md bg-[#5B8267]/15 text-[#5B8267]">
                      ({selectedSeries.japaneseName})
                    </span>
                  )}
                </div>
              ) : (
                <div className="pt-0.5 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <span className="w-2 h-2 rounded-full bg-slate-300" />
                  <span>Video đơn lẻ (Không thuộc chuỗi)</span>
                </div>
              )}
            </div>

            {/* 3. Thời lượng & Thứ tự */}
            <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 shadow-2xs space-y-1.5">
              <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Thời lượng &amp; Thứ tự</span>
              </span>
              <div className="flex items-center justify-between pt-0.5">
                <div className="flex items-center gap-1.5 font-mono text-sm font-black text-slate-900">
                  <span>{formatToTimeSpan(duration) || duration || "00:00:00"}</span>
                </div>
                <div className="flex items-center gap-1 text-xs font-bold text-slate-700 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs">
                  <Hash className="w-3 h-3 text-[#5B8267]" />
                  <span>Thứ tự #{sortOrder}</span>
                </div>
              </div>
            </div>

            {/* 4. Nguồn bài giảng & Trợ lý AI */}
            <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 shadow-2xs space-y-1.5">
              <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Nguồn bài giảng</span>
              </span>
              <div className="flex items-center justify-between pt-0.5">
                <span className="text-xs font-bold text-slate-800">
                  {availableSourceTypes.find((s) => s.value === sourceType)?.label || "Tải lên từ thiết bị"}
                </span>
                <span
                  className={cn(
                    "hidden",
                    "px-2 py-0.5 rounded-md text-[11px] font-bold flex items-center gap-1",
                    enableAiSubtitles
                      ? "bg-violet-100 text-violet-700 border border-violet-200"
                      : "bg-slate-200/70 text-slate-600 border border-slate-300"
                  )}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{enableAiSubtitles ? "AI Furigana: Bật" : "AI Furigana: Tắt"}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Trạng thái tệp video & Ảnh bìa đại diện */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {/* Tệp video */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <FileVideo className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block truncate">
                    Tệp video bài học
                  </span>
                  <span className="text-xs font-black text-slate-800 truncate block">
                    {fileName || "video.mp4"}
                  </span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                  <Check className="w-3 h-3 stroke-[2.5]" />
                  <span>{videoKey ? "Đã lưu S3" : "Sẵn sàng gửi"}</span>
                </span>
                <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                  {fileSize > 0 ? formatBytes(fileSize) : "---"}
                </span>
              </div>
            </div>

            {/* Ảnh bìa đại diện */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                {thumbnailPreviewUrl ? (
                  <div className="w-12 h-8 rounded-lg overflow-hidden bg-black shrink-0 border border-slate-200">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={thumbnailPreviewUrl} alt="Thumbnail preview" className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                    <Camera className="w-4 h-4" />
                  </div>
                )}
                <div className="min-w-0">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                    Ảnh bìa đại diện
                  </span>
                  <span className="text-xs font-bold text-slate-800 truncate block">
                    {thumbnailKey || selectedThumbnailFile ? "Ảnh bìa tùy chỉnh" : "Trích xuất từ video"}
                  </span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold text-[11px] border border-blue-200">
                  <Check className="w-3 h-3 stroke-[2.5]" />
                  <span>Hợp lệ</span>
                </span>
              </div>
            </div>
          </div>

          {/* Đường dẫn URL bài học */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Link2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="text-[11px] font-semibold text-slate-500 shrink-0">Đường dẫn bài học:</span>
              <span className="font-mono text-xs font-bold text-slate-800 truncate select-all">
                {fullSlug}
              </span>
            </div>
            <button
              type="button"
              onClick={onCopySlug}
              className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors shrink-0"
              title="Sao chép đường dẫn"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Card quy chuẩn kiểm định và quy trình phê duyệt */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-50/40 via-white to-slate-50 border border-emerald-200/60 shadow-xs space-y-3">
        <div className="flex items-center gap-2 pb-2 border-b border-emerald-100">
          <div className="w-6 h-6 rounded-lg bg-[#5B8267]/15 flex items-center justify-center text-[#5B8267]">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            Quy trình kiểm định và bảo mật bài học
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-slate-100 shadow-2xs">
            <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 font-black text-[11px] flex items-center justify-center shrink-0 mt-0.5">
              1
            </div>
            <div className="text-xs space-y-0.5">
              <span className="font-bold text-slate-800 block text-[11px]">Tải lên an toàn</span>
              <p className="text-[11px] text-slate-500 leading-snug">
                Tệp video và thông tin được lưu trữ bảo mật trên hệ thống máy chủ AWS S3.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-slate-100 shadow-2xs">
            <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 font-black text-[11px] flex items-center justify-center shrink-0 mt-0.5">
              2
            </div>
            <div className="text-xs space-y-0.5">
              <span className="font-bold text-slate-800 block text-[11px]">Xử lý AI &amp; Furigana</span>
              <p className="text-[11px] text-slate-500 leading-snug">
                Pipeline tự động phân tách hội thoại, trích xuất từ vựng và tạo phụ đề tương tác.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-slate-100 shadow-2xs">
            <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 font-black text-[11px] flex items-center justify-center shrink-0 mt-0.5">
              3
            </div>
            <div className="text-xs space-y-0.5">
              <span className="font-bold text-slate-800 block text-[11px]">Curator phê duyệt</span>
              <p className="text-[11px] text-slate-500 leading-snug">
                Đội ngũ kiểm định thẩm định nội dung học thuật trước khi xuất bản rộng rãi.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Progress bar thời gian thực khi đang tải lên qua presigned URL / multipart */}
      {isSubmitting && (
        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#5B8267]/40 shadow-md space-y-3 animate-in fade-in duration-200">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Loader2 className="w-4 h-4 animate-spin text-[#5B8267] shrink-0" />
              <span className="text-xs font-bold text-slate-800 truncate">
                {statusText || "Đang xử lý tải video lên máy chủ..."}
              </span>
            </div>
            <span className="text-xs font-mono font-bold text-[#5B8267] shrink-0">
              {uploadProgress}%
            </span>
          </div>

          <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden shadow-inner">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-[#5B8267] transition-all duration-300 rounded-full"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>
              {uploadedBytes > 0 && totalBytes > 0
                ? `${formatBytes(uploadedBytes)} / ${formatBytes(totalBytes)}`
                : "Khởi tạo kết nối..."}
            </span>
            <button
              type="button"
              onClick={onCancelUpload}
              className="text-rose-600 hover:text-rose-700 font-semibold cursor-pointer"
            >
              Hủy tải lên
            </button>
          </div>
        </div>
      )}

      {/* Nút hành động ở bước 3 */}
      <div className="flex items-center justify-between gap-3 pt-2">
        <button
          type="button"
          disabled={isSubmitting}
          onClick={onBackToStepTwo}
          className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100 transition-all cursor-pointer disabled:opacity-50"
        >
          ← Quay lại chỉnh sửa thông tin
        </button>

        <button
          type="button"
          disabled={isSubmitting}
          onClick={onSubmit}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white font-bold text-xs transition-all shadow-md active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>
                {uploadProgress > 0 && uploadProgress < 100
                  ? `Đang tải lên S3 (${uploadProgress}%)...`
                  : statusText || "Đang xử lý..."}
              </span>
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              <span>Xác nhận &amp; Tải lên gửi kiểm duyệt</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
