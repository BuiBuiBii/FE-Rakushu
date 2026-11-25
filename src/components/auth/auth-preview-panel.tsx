"use client";

import React from "react";
import {
  Search,
  Plus,
  Play,
  Heart,
  Star,
  Mic,
  Volume2,
  Bot,
  TrendingUp,
  Video,
} from "lucide-react";

export function AuthPreviewPanel() {
  const topics = [
    { label: "Toàn bộ", active: true },
    { label: "Tin tức", active: false },
    { label: "Mới bắt đầu", active: false },
    { label: "Podcast", active: false },
    { label: "Công nghệ", active: false },
    { label: "Kinh doanh", active: false },
    { label: "TED", active: false },
  ];

  const videoCards = [
    {
      title: "Giao tiếp tiếng Nhật...",
      tag: "Shadowing",
      duration: "04:33",
      gradient: "from-slate-800 to-slate-900 text-white",
    },
    {
      title: "Ngữ pháp N5 thường...",
      tag: "Video",
      duration: "04:38",
      gradient: "from-sky-700 to-indigo-900 text-white",
    },
    {
      title: "Hội thoại hàng ngày",
      tag: "N5",
      duration: "02:18",
      gradient: "from-rose-800 to-pink-900 text-white",
    },
    {
      title: "Lỗi phát âm phổ biến",
      tag: "Luyện nghe",
      duration: "03:45",
      gradient: "from-emerald-800 to-teal-950 text-white",
    },
  ];

  return (
    <div className="hidden lg:flex lg:w-1/2 bg-[#F9FAFB] dark:bg-slate-950 flex-col items-center justify-center p-8 lg:p-12 relative overflow-hidden border-l border-slate-100 dark:border-slate-800">
      {/* Background soft ambient blur */}
      <div className="absolute top-12 right-12 w-96 h-96 bg-[#5B8267]/10 dark:bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-12 left-12 w-80 h-80 bg-[#E8A33D]/10 dark:bg-[#E8A33D]/10 rounded-full blur-3xl pointer-events-none" />

      {/* Main Preview Container Card */}
      <div className="max-w-[540px] w-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-2xl shadow-slate-200/60 dark:shadow-none p-5 relative z-10 space-y-4 select-none pointer-events-none">
        {/* Top Header Mockup */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-[#5B8267] dark:bg-emerald-600 flex items-center justify-center text-white text-[11px] font-bold">
              e楽
            </div>
            <span className="font-extrabold text-xs text-[#5B8267] dark:text-emerald-400 tracking-tight">
              Rakushu
            </span>
          </div>

          <div className="flex-1 max-w-[240px] relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <div className="w-full pl-8 pr-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-400 border border-transparent">
              Nhập từ khóa để tìm kiếm
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-2.5 py-1 rounded-full bg-[#2E90D9] text-white text-[10px] font-medium flex items-center gap-1 shadow-sm">
              <Video className="w-3 h-3" />
              <span>Video của tôi</span>
            </div>
            <div className="px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700 text-[10px] font-medium text-slate-600 dark:text-slate-300">
              VN
            </div>
          </div>
        </div>

        {/* Shadowing Input Banner */}
        <div className="bg-[#F4F9F5] dark:bg-slate-800/60 rounded-2xl p-3.5 border border-[#E2EFE5] dark:border-slate-700/60 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Luyện Shadowing thông qua video có phụ đề
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#FFF6E5] dark:bg-amber-950/40 text-[#E8A33D] font-bold text-[10px]">
              Miễn phí
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex-1 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-400 flex items-center gap-2">
              <span className="text-red-500 font-bold text-[11px]">YouTube</span>
              <span>Dán link YouTube để bắt đầu</span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-[#5B8267] dark:bg-emerald-600 text-white text-[11px] font-medium flex items-center gap-1 flex-shrink-0 shadow-sm">
              <Plus className="w-3 h-3" />
              <span>Tạo video</span>
            </div>
          </div>
        </div>

        {/* Category Pills Bar */}
        <div className="flex items-center gap-1.5 overflow-hidden">
          {topics.map((t, idx) => (
            <div
              key={idx}
              className={`px-2.5 py-1 rounded-full text-[10px] font-medium whitespace-nowrap transition-colors ${
                t.active
                  ? "bg-[#5B8267] dark:bg-emerald-600 text-white shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              }`}
            >
              {t.label}
            </div>
          ))}
        </div>

        {/* Topic Title */}
        <div className="flex items-center justify-between pt-0.5">
          <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
            Chủ đề - Giao tiếp hàng ngày
          </span>
          <span className="text-[10px] text-slate-400">Xem tất cả</span>
        </div>

        {/* Video Cards Grid */}
        <div className="grid grid-cols-4 gap-2">
          {videoCards.map((video, idx) => (
            <div
              key={idx}
              className="bg-white dark:bg-slate-850 rounded-xl border border-slate-150 dark:border-slate-800 overflow-hidden shadow-xs"
            >
              <div
                className={`h-14 bg-gradient-to-br ${video.gradient} flex items-center justify-center relative`}
              >
                <div className="w-5 h-5 rounded-full bg-white/30 backdrop-blur-sm flex items-center justify-center text-white">
                  <Play className="w-2.5 h-2.5 fill-white" />
                </div>
                <span className="absolute bottom-1 right-1 text-[8px] bg-black/60 text-white px-1 py-0.2 rounded font-mono">
                  {video.duration}
                </span>
              </div>
              <div className="p-1.5">
                <p className="text-[10px] font-medium text-slate-800 dark:text-slate-200 truncate">
                  {video.title}
                </p>
                <span className="text-[8px] text-slate-400">{video.tag}</span>
              </div>
            </div>
          ))}
        </div>

        {/* AI & Learning Highlights Card */}
        <div className="bg-[#FAFAFA] dark:bg-slate-800/40 rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Rakushu
              </span>
              <span className="px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-950/50 text-[#2E90D9] text-[9px] font-bold">
                Shadowing AI
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/40 text-amber-600 text-[9px] font-bold flex items-center gap-0.5">
                <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                5.0
              </span>
            </div>
            <Heart className="w-3.5 h-3.5 text-rose-400" />
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Nền tảng học tiếng Nhật thụ đắc qua video có phụ đề
          </p>

          <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-1.5">
              <Volume2 className="w-3 h-3 text-[#5B8267] dark:text-emerald-400" />
              <span>Luyện Shadowing</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Mic className="w-3 h-3 text-[#2E90D9]" />
              <span>Luyện phát âm</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Bot className="w-3 h-3 text-[#E8A33D]" />
              <span>Luyện nói với Rakushu AI</span>
            </div>
            <div className="flex items-center gap-1.5">
              <TrendingUp className="w-3 h-3 text-[#5B8267] dark:text-emerald-400" />
              <span>Lộ trình học JLPT</span>
            </div>
          </div>

          {/* Promotion / CTA Banner inside preview */}
          <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                  Bắt đầu ngay
                </span>
                <span className="px-1.5 py-0.2 rounded-full bg-rose-100 dark:bg-rose-950/50 text-rose-500 text-[8px] font-bold">
                  HOT
                </span>
              </div>
              <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                +10.000 bài học miễn phí
              </span>
            </div>
            <div className="px-3.5 py-1.5 rounded-xl bg-[#5B8267] dark:bg-emerald-600 text-white text-[11px] font-semibold">
              Bắt đầu
            </div>
          </div>
        </div>
      </div>

      {/* Footer Disclaimer */}
      <div className="mt-4 text-center max-w-[480px] space-y-1 relative z-10">
        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          Powered by Rakushu
        </p>
        <p className="text-[10px] text-slate-400 dark:text-slate-500 leading-relaxed">
          Bạn đồng ý với{" "}
          <span className="text-[#2E90D9] font-medium">Điều khoản &amp; Chính sách</span> của
          Rakushu. Bạn không cần đồng ý như một điều kiện. Tin nhắn/dữ liệu có thể áp dụng.
        </p>
      </div>
    </div>
  );
}
