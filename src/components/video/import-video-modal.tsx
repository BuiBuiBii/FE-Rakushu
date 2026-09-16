"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Link as LinkIcon,
  Upload,
  Play,
  Languages,
  Layers,
  Sparkles,
  ChevronDown,
  CheckCircle2,
} from "lucide-react";
import { VideoFileDropzone } from "@/components/video/video-file-dropzone";
import { VideoCreationLoader } from "@/components/video/video-creation-loader";
import { cn } from "@/lib/utils";

interface ImportVideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit?: (data: { type: "url" | "upload"; value: string; file?: File }) => void;
}

function extractYouTubeId(urlStr: string): string | null {
  if (!urlStr) return null;
  const regExp =
    /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/|youtube\.com\/shorts\/)([^"&?\/\s]{11})/;
  const match = urlStr.match(regExp);
  return match ? match[1] : null;
}

const DEFAULT_FALLBACK_THUMB =
  "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=400&auto=format&fit=crop";

export function ImportVideoModal({
  isOpen,
  onClose,
  onSubmit,
}: ImportVideoModalProps) {
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<"url" | "upload">("url");
  const [url, setUrl] = useState(
    "https://www.youtube.com/watch?v=bC3w_ZfMhQ8"
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [thumbSrc, setThumbSrc] = useState<string>(
    "https://img.youtube.com/vi/bC3w_ZfMhQ8/hqdefault.jpg"
  );
  const [category, setCategory] = useState(
    "🎙 Podcast (Đàm thoại tự nhiên & Phỏng vấn)"
  );
  const [model, setModel] = useState(
    "Coro Plus (Tối ưu Furigana & Nhận diện Nhật Ngữ)"
  );
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Dynamically extract and display the video's actual thumbnail when URL changes
  useEffect(() => {
    const id = extractYouTubeId(url);
    if (id) {
      setThumbSrc(`https://img.youtube.com/vi/${id}/hqdefault.jpg`);
    } else if (
      url.startsWith("http") &&
      (url.includes(".jpg") || url.includes(".png") || url.includes(".webp"))
    ) {
      setThumbSrc(url);
    } else {
      setThumbSrc(DEFAULT_FALLBACK_THUMB);
    }
  }, [url]);

  if (!isOpen || !mounted) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === "url") {
      if (!url.trim()) {
        alert("Vui lòng nhập liên kết video hợp lệ.");
        return;
      }
    } else {
      if (!selectedFile) {
        alert("Vui lòng kéo thả hoặc chọn một file video để tải lên.");
        return;
      }
    }

    // Trigger realistic loading spinner dialog
    setIsCreating(true);
  };

  const handleLoadingComplete = () => {
    setIsCreating(false);
    if (activeTab === "url") {
      onSubmit?.({ type: "url", value: url });
    } else if (selectedFile) {
      onSubmit?.({
        type: "upload",
        value: selectedFile.name,
        file: selectedFile,
      });
    }
    onClose();
  };

  const modalContent = (
    <div className="fixed inset-0 z-[9999] w-screen h-screen bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fadeIn">
      <div className="relative w-full max-w-lg bg-[#edf9f4] border border-emerald-200/80 rounded-3xl p-5 sm:p-7 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto no-scrollbar">
        {/* Loading Spinner Dialog matching the screenshot when isCreating */}
        {isCreating && (
          <VideoCreationLoader
            category={category}
            onComplete={handleLoadingComplete}
          />
        )}

        {/* Close Button */}
        <button
          onClick={onClose}
          disabled={isCreating}
          aria-label="Đóng form import video"
          className="absolute top-4 right-4 p-1.5 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 transition-colors disabled:opacity-30 disabled:pointer-events-none"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Title */}
        <div className="text-center pt-1 pb-1">
          <h2 className="text-base sm:text-lg font-black tracking-tight text-[#1a3826] uppercase">
            {activeTab === "url" ? "Dán link để bắt đầu học" : "Tải lên file video từ máy"}
          </h2>
        </div>

        {/* Top Switcher Pills: Link video | Tải lên */}
        <div className="flex justify-center">
          <div className="inline-flex items-center p-1 rounded-full bg-white/90 border border-emerald-100 shadow-sm">
            <button
              type="button"
              disabled={isCreating}
              onClick={() => setActiveTab("url")}
              className={cn(
                "inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold transition-all disabled:pointer-events-none",
                activeTab === "url"
                  ? "bg-[#20b88e] text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <LinkIcon className="w-3.5 h-3.5" />
              <span>Link video</span>
            </button>

            <button
              type="button"
              disabled={isCreating}
              onClick={() => setActiveTab("upload")}
              className={cn(
                "inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold transition-all disabled:pointer-events-none",
                activeTab === "upload"
                  ? "bg-[#20b88e] text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Tải lên</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* TAB 1: Link Video Mode */}
          {activeTab === "url" ? (
            <>
              {/* 1. Video URL Input */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-bold text-[#1a3826]">
                  <LinkIcon className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Link Video URL</span>
                </label>
                <input
                  type="text"
                  disabled={isCreating}
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="Dán liên kết video vào đây..."
                  className="w-full px-4 py-2.5 rounded-2xl bg-white border border-emerald-100 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#20b88e]/30 shadow-2xs transition-all disabled:opacity-60"
                />
              </div>

              {/* 2. Dynamic Video Thumbnail Preview Card */}
              <div className="p-3 rounded-2xl bg-white border border-emerald-100/90 shadow-sm flex items-center gap-3">
                <div className="w-24 h-16 rounded-xl bg-slate-200 flex items-center justify-center shrink-0 relative overflow-hidden shadow-inner border border-emerald-100">
                  <img
                    src={thumbSrc}
                    alt="Thumbnail preview"
                    className="w-full h-full object-cover transition-opacity duration-300"
                    onError={() => setThumbSrc(DEFAULT_FALLBACK_THUMB)}
                  />
                  <div className="absolute inset-0 bg-black/20 flex items-center justify-center pointer-events-none">
                    <div className="w-7 h-7 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center text-[#20b88e] shadow-sm">
                      <Play className="w-3.5 h-3.5 fill-[#20b88e] ml-0.5" />
                    </div>
                  </div>
                </div>

                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Thumbnail video</span>
                  </div>
                  <h4 className="text-xs font-bold text-[#1a3826] truncate">
                    {extractYouTubeId(url)
                      ? "Đã nhận diện Thumbnail video từ liên kết"
                      : "Nihongo con Teppei: Podcast đàm thoại tự nhiên..."}
                  </h4>
                  <p className="text-[10px] text-slate-400 truncate">
                    {url}
                  </p>
                </div>
              </div>
            </>
          ) : (
            /* TAB 2: Upload File Mode */
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-bold text-[#1a3826]">
                <Upload className="w-3.5 h-3.5 text-emerald-700" />
                <span>File video từ thiết bị</span>
              </label>
              <VideoFileDropzone
                selectedFile={selectedFile}
                onFileSelect={setSelectedFile}
              />
            </div>
          )}

          {/* 3. Ngôn ngữ video */}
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

          {/* 4. Thể loại video */}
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

          {/* 5. Transcribe Model */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-bold text-[#1a3826]">
              <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
              <span>Transcribe Model</span>
            </label>
            <div className="relative">
              <select
                disabled={isCreating}
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full appearance-none px-4 py-2.5 rounded-2xl bg-white border border-emerald-100 text-xs sm:text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#20b88e]/30 shadow-2xs pr-10 cursor-pointer disabled:opacity-60"
              >
                <option value="Coro Plus (Tối ưu Furigana & Nhận diện Nhật Ngữ)">
                  Coro Plus (Tối ưu Furigana & Nhận diện Nhật Ngữ)
                </option>
                <option value="Whisper v3 + GiNZA NLP (Ngắt Bunsetsu tự động)">
                  Whisper v3 + GiNZA NLP (Ngắt Bunsetsu tự động)
                </option>
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Bottom Action Button: Tạo video */}
          <div className="pt-2 flex justify-center">
            <button
              type="submit"
              disabled={isCreating}
              className="inline-flex items-center gap-2 px-10 py-3 rounded-full bg-[#20b88e] hover:bg-[#1a9d79] text-white text-sm font-black shadow-lg shadow-[#20b88e]/30 hover:scale-102 active:scale-98 transition-all duration-200 cursor-pointer disabled:opacity-70 disabled:pointer-events-none"
            >
              <Sparkles className="w-4 h-4 fill-white text-white" />
              <span>Tạo video</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
