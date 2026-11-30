"use client";

import { useEffect, useState, type FormEvent } from "react";
import { UploadCloud, X } from "lucide-react";
import { TEAM_MEMBERS } from "./landing-data";

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

export function AboutModal({ open, onClose }: AboutModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-[#5B8267]/35 dark:border-[#7da78c]/40 rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#3d654a] dark:text-[#b5dec0]">
              Giới thiệu Rakushu
            </span>
            <h3
              id="about-modal-title"
              className="text-2xl sm:text-3xl font-bold text-[#2D3436] dark:text-white mt-0.5"
            >
              Về Nền Tảng Rakushu
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="w-9 h-9 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Core Values */}
        <div className="py-5 space-y-3 border-b border-slate-200 dark:border-slate-800">
          <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-[#3d654a] dark:text-[#b5dec0]">
            Giá trị cốt lõi
          </h4>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <strong className="text-[#2D3436] dark:text-white">Rakushu</strong>{" "}
            kết hợp nhận diện giọng nói tự động và trợ lý AI tiếng Nhật để tháo
            gỡ 3 trở ngại lớn nhất khi bạn học qua nội dung bản xứ:
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <li className="p-3.5 rounded-2xl bg-[#f3f7f4] dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 text-xs">
              <strong className="text-[#2D3436] dark:text-white block mb-1">
                1. Tốc độ & Chữ Hán
              </strong>
              <span className="text-slate-600 dark:text-slate-400">
                Tách cụm từ tự nhiên và hiện phiên âm cách đọc tức thì.
              </span>
            </li>
            <li className="p-3.5 rounded-2xl bg-[#f3f7f4] dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 text-xs">
              <strong className="text-[#2D3436] dark:text-white block mb-1">
                2. Ngữ cảnh & Kính ngữ
              </strong>
              <span className="text-slate-600 dark:text-slate-400">
                Trợ lý AI giải thích sắc thái giao tiếp theo từng tình huống.
              </span>
            </li>
            <li className="p-3.5 rounded-2xl bg-[#f3f7f4] dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 text-xs">
              <strong className="text-[#2D3436] dark:text-white block mb-1">
                3. Ghi nhớ thực tế
              </strong>
              <span className="text-slate-600 dark:text-slate-400">
                Ôn tập theo lịch thông minh gắn liền khung hình và giọng nói
                gốc.
              </span>
            </li>
          </ul>
        </div>

        {/* Team 2x2 Grid */}
        <div className="pt-5 space-y-4">
          <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-[#3d654a] dark:text-[#b5dec0]">
            Đội ngũ phát triển
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {TEAM_MEMBERS.map((member) => (
              <div
                key={member.number}
                className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#f8fafc] dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
              >
                <div className="w-11 h-11 rounded-full bg-[#5B8267]/15 dark:bg-[#5B8267]/30 border border-[#5B8267]/35 dark:border-[#7da78c]/45 flex items-center justify-center font-bold text-[#3d654a] dark:text-[#b5dec0] shrink-0">
                  {member.number}
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#2D3436] dark:text-white">
                    {member.name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {member.role}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface VideoImportModalProps {
  open: boolean;
  onClose: () => void;
  onSubmitVideo: (url: string) => void;
}

export function VideoImportModal({
  open,
  onClose,
  onSubmitVideo,
}: VideoImportModalProps) {
  const [url, setUrl] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSubmitVideo(url.trim());
    setUrl("");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-[#5B8267]/35 dark:border-[#7da78c]/40 rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl"
      >
        <div className="flex items-center justify-between mb-5">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#3d654a] dark:text-[#b5dec0]">
              Nhập video học tập
            </span>
            <h3
              id="import-modal-title"
              className="text-2xl font-bold text-[#2D3436] dark:text-white mt-0.5"
            >
              Tạo bài học từ Video
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="landing-video-url"
              className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
            >
              Dán liên kết YouTube / Podcast tiếng Nhật
            </label>
            <input
              id="landing-video-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full px-4 py-2.5 rounded-xl bg-[#f8fafc] dark:bg-slate-950 border border-slate-200 dark:border-slate-700 focus:border-[#5B8267] dark:focus:border-[#7da78c] text-sm text-[#2D3436] dark:text-white placeholder:text-slate-400 outline-none transition-colors"
            />
          </div>

          <div className="flex items-center gap-3 text-[10px] uppercase tracking-widest text-slate-400 dark:text-slate-500">
            <span className="h-[1px] flex-1 bg-slate-200 dark:bg-slate-800" />
            <span>Hoặc tải tệp cá nhân</span>
            <span className="h-[1px] flex-1 bg-slate-200 dark:bg-slate-800" />
          </div>

          <div className="border-2 border-dashed border-[#5B8267]/35 dark:border-[#7da78c]/40 rounded-2xl p-5 text-center bg-[#f3f7f4]/70 dark:bg-slate-950/70">
            <UploadCloud className="w-7 h-7 text-[#5B8267] dark:text-[#b5dec0] mx-auto mb-1.5" />
            <p className="text-xs font-semibold text-[#2D3436] dark:text-slate-100">
              Tải lên tệp video hoặc âm thanh tiếng Nhật
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Tự động nhận diện giọng nói, tách cụm từ và tạo phiên âm cách đọc
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-full bg-[#5B8267] hover:bg-[#4a6b54] dark:hover:bg-[#6b9678] text-white text-xs font-semibold uppercase tracking-wider shadow-sm transition-all active:scale-95"
            >
              Phân tích phụ đề AI
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
