"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Upload,
  Languages,
  Layers,
  Sparkles,
  ChevronDown,
  FileText,
  ShieldCheck,
} from "lucide-react";
import { VideoFileDropzone } from "@/components/video/video-file-dropzone";
import { VideoCreationLoader } from "@/components/video/video-creation-loader";
import { RichTextEditor } from "@/components/ui/rich-text-editor";

interface ImportVideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit?: (data: {
    type: "upload" | "url";
    value: string;
    file?: File;
    files?: File[];
    category?: string;
    description?: string;
  }) => void;
}

export function ImportVideoModal({
  isOpen,
  onClose,
  onSubmit,
}: ImportVideoModalProps) {
  const [mounted, setMounted] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [category, setCategory] = useState(
    "🎙 Podcast (Đàm thoại tự nhiên & Phỏng vấn)"
  );
  const [description, setDescription] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!isOpen || !mounted) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedFiles.length === 0) {
      alert("Vui lòng kéo thả hoặc chọn ít nhất một file video từ thiết bị của bạn để tải lên.");
      return;
    }

    // Trigger realistic loading spinner dialog
    setIsCreating(true);
  };

  const handleLoadingComplete = () => {
    setIsCreating(false);
    if (selectedFiles.length > 0) {
      onSubmit?.({
        type: "upload",
        value: selectedFiles.map((f) => f.name).join(", "),
        file: selectedFiles[0],
        files: selectedFiles,
        category,
        description,
      });
    }
    setSelectedFiles([]);
    setDescription("");
    onClose();
  };

  const modalContent = (
    <div className="fixed inset-0 z-[9999] w-screen h-screen bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fadeIn">
      <div className="relative w-full max-w-lg bg-[#edf9f4] border border-emerald-200/80 rounded-3xl p-5 sm:p-7 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto no-scrollbar">
        {/* Loading Spinner Dialog when isCreating */}
        {isCreating && (
          <VideoCreationLoader
            category={category}
            fileCount={selectedFiles.length}
            onComplete={handleLoadingComplete}
          />
        )}

        {/* Close Button */}
        <button
          onClick={onClose}
          disabled={isCreating}
          aria-label="Đóng form tải lên video"
          className="absolute top-4 right-4 p-1.5 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 transition-colors disabled:opacity-30 disabled:pointer-events-none"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Title */}
        <div className="text-center pt-1 pb-1">
          <h2 className="text-base sm:text-lg font-black tracking-tight text-[#1a3826] uppercase">
            Tải lên video từ thiết bị
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Tải trực tiếp các file video từ máy tính để AI nhận diện phụ đề &amp; phân tích từ vựng
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* File Upload Dropzone */}
          <div className="space-y-1.5">
            <label className="flex items-center justify-between text-xs font-bold text-[#1a3826]">
              <span className="flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5 text-emerald-700" />
                <span>File video từ thiết bị (có thể chọn nhiều file)</span>
              </span>
              {selectedFiles.length > 0 && (
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full">
                  {selectedFiles.length} video
                </span>
              )}
            </label>
            <VideoFileDropzone
              selectedFiles={selectedFiles}
              onFilesSelect={setSelectedFiles}
            />
          </div>

          {/* Ngôn ngữ video */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-bold text-[#1a3826]">
              <Languages className="w-3.5 h-3.5 text-emerald-700" />
              <span>Ngôn ngữ video</span>
            </label>
            <div className="w-full px-4 py-2.5 rounded-2xl bg-white border border-emerald-100 flex items-center justify-between shadow-2xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-slate-900">JP</span>
                <span className="text-xs font-semibold text-slate-700">
                  Tiếng Nhật (Japanese)
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                Duy nhất
              </span>
            </div>
          </div>

          {/* Thể loại video */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-bold text-[#1a3826]">
              <Layers className="w-3.5 h-3.5 text-emerald-700" />
              <span>Thể loại video</span>
            </label>
            <div className="relative">
              <select
                disabled={isCreating}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full appearance-none px-4 py-2.5 rounded-2xl bg-white border border-emerald-100 text-xs sm:text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#20b88e]/30 shadow-2xs pr-10 cursor-pointer disabled:opacity-60"
              >
                <option value="🎙 Podcast (Đàm thoại tự nhiên & Phỏng vấn)">
                  🎙 Podcast (Đàm thoại tự nhiên & Phỏng vấn)
                </option>
                <option value="📺 Phim & Anime (Đời sống & Hoạt hình)">
                  📺 Phim & Anime (Đời sống & Hoạt hình)
                </option>
                <option value="📰 Tin tức & Thời sự (NHK & Phóng sự)">
                  📰 Tin tức & Thời sự (NHK & Phóng sự)
                </option>
                <option value="💼 Kinh doanh (Business Japanese)">
                  💼 Kinh doanh (Business Japanese)
                </option>
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Mô tả video */}
          <div className="space-y-1.5">
            <label className="flex items-center justify-between text-xs font-bold text-[#1a3826]">
              <span className="flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-emerald-700" />
                <span>Mô tả video</span>
              </span>
              <span className="text-[10px] font-normal text-slate-400">Tùy chọn</span>
            </label>
            <RichTextEditor
              value={description}
              onChange={setDescription}
              placeholder="Nhập mô tả tóm tắt, lưu ý ngữ pháp hoặc từ khóa chính..."
              disabled={isCreating}
              minHeight="95px"
              compact
            />
          </div>

          {/* Thông báo quy trình kiểm duyệt (Flow 1: Digestion) */}
          <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-950 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <span className="font-bold text-emerald-900 block">
                Quy trình kiểm duyệt (Flow 1: Digestion)
              </span>
              <p className="text-[11px] text-emerald-800/90 leading-relaxed">
                Video sau khi gửi sẽ ở trạng thái <strong className="text-amber-800">Đang kiểm tra</strong>. Curator sẽ kiểm định bản quyền phi thương mại &amp; chất lượng âm thanh trước khi duyệt để bóc tách từ vựng.
              </p>
            </div>
          </div>

          {/* Bottom Action Button */}
          <div className="pt-2 flex justify-center">
            <button
              type="submit"
              disabled={isCreating}
              className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-[#20b88e] hover:bg-[#1a9d79] text-white text-sm font-black shadow-lg shadow-[#20b88e]/30 hover:scale-102 active:scale-98 transition-all duration-200 cursor-pointer disabled:opacity-70 disabled:pointer-events-none"
            >
              <Sparkles className="w-4 h-4 fill-white text-white" />
              <span>
                {selectedFiles.length > 1
                  ? `Gửi yêu cầu kiểm duyệt (${selectedFiles.length} video)`
                  : "Gửi yêu cầu kiểm duyệt"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
