"use client";

import { RotateCcw, Volume2 } from "lucide-react";
import toast from "react-hot-toast";

interface LandingReviewSectionProps {
  savedCount: number;
  onReplayContext: () => void;
}

export function LandingReviewSection({
  savedCount,
  onReplayContext,
}: LandingReviewSectionProps) {
  const handleRateCard = (label: string) => {
    toast.success(`Đã lên lịch ôn tập tiếp theo cho thẻ này: ${label}`);
  };

  return (
    <section
      id="smart-review"
      className="bg-[#f8fafc] dark:bg-slate-950 py-20 lg:py-24 border-t border-slate-200/80 dark:border-slate-800/80 overflow-hidden"
    >
      <div className="max-w-[1140px] mx-auto px-5 sm:px-8">
        {/* Heading */}
        <div
          data-landing-motion="blur"
          className="text-center max-w-xl mx-auto mb-12 space-y-2"
        >
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#2D3436] dark:text-white">
            Nhớ lâu với{" "}
            <span className="italic font-semibold text-[#5B8267] dark:text-[#b5dec0]">
              ôn tập thông minh
            </span>
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Nhắc ôn đúng lúc bạn sắp quên và mở lại ngay đúng phân cảnh phim gốc
            để ghi nhớ tự nhiên.
          </p>
        </div>

        {/* 12-Col Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Memory Retention Curve */}
          <div
            data-landing-motion="left"
            data-delay="60"
            className="lg:col-span-6 rounded-3xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-sm p-6 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between mb-3 gap-2">
              <span className="text-xs font-semibold text-[#2D3436] dark:text-slate-100">
                Đường cong ghi nhớ thông minh
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#5B8267]/15 dark:bg-[#5B8267]/30 text-[#3d654a] dark:text-[#b5dec0] text-[11px] font-semibold">
                89% sau 30 ngày
              </span>
            </div>

            <svg
              viewBox="0 0 500 170"
              className="w-full h-auto overflow-visible my-2"
              aria-label="Biểu đồ đường cong ghi nhớ khi ôn tập đúng thời điểm"
            >
              <line
                x1="0"
                y1="30"
                x2="500"
                y2="30"
                className="stroke-slate-200 dark:stroke-slate-700"
                strokeDasharray="4 4"
              />
              <line
                x1="0"
                y1="90"
                x2="500"
                y2="90"
                className="stroke-slate-200 dark:stroke-slate-700"
                strokeDasharray="4 4"
              />
              <line
                x1="0"
                y1="145"
                x2="500"
                y2="145"
                className="stroke-slate-200 dark:stroke-slate-700"
              />
              {/* Forgetting baseline */}
              <path
                d="M 10 30 Q 120 118, 260 138 T 490 150"
                fill="none"
                className="stroke-slate-300 dark:stroke-slate-600"
                strokeWidth="2"
                strokeDasharray="5 5"
              />
              {/* Smart retention curve */}
              <path
                className="landing-svg-path stroke-[#5B8267] dark:stroke-[#7da78c]"
                d="M 10 30 Q 65 65, 110 75 L 115 28 Q 185 52, 245 60 L 250 24 Q 340 42, 410 46 L 415 20 Q 455 28, 490 32"
                fill="none"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle
                cx="115"
                cy="28"
                r="5"
                className="fill-white dark:fill-[#0e161e] stroke-[#5B8267] dark:stroke-[#b5dec0]"
                strokeWidth="2.5"
              />
              <circle
                cx="250"
                cy="24"
                r="5"
                className="fill-white dark:fill-[#0e161e] stroke-[#5B8267] dark:stroke-[#b5dec0]"
                strokeWidth="2.5"
              />
              <circle
                cx="415"
                cy="20"
                r="5"
                className="fill-white dark:fill-[#0e161e] stroke-[#5B8267] dark:stroke-[#b5dec0]"
                strokeWidth="2.5"
              />
            </svg>

            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-200/80 dark:border-slate-800 text-center">
              <div>
                <p className="text-2xl font-bold text-[#2D3436] dark:text-white">
                  24
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Video đã học
                </p>
              </div>
              <div>
                <p className="text-2xl font-bold text-[#5B8267] dark:text-[#b5dec0]">
                  {savedCount}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Từ đã lưu
                </p>
              </div>
              <div>
                <p className="text-2xl font-bold text-[#2D3436] dark:text-white">
                  76%
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Thành thạo N3
                </p>
              </div>
            </div>
          </div>

          {/* Right: Interactive Video Vocabulary Card */}
          <div
            data-landing-motion="right"
            data-delay="160"
            className="lg:col-span-6 rounded-3xl bg-[#f3f7f4] dark:bg-[#151f28] border border-[#5B8267]/35 dark:border-[#7da78c]/40 p-6 shadow-sm flex flex-col justify-between space-y-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#3d654a] dark:text-[#b5dec0]">
                Thẻ từ vựng kèm video
              </span>
              <button
                type="button"
                onClick={onReplayContext}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#2D3436] dark:bg-[#0e161e] hover:bg-[#5B8267] dark:hover:bg-[#5B8267] text-white border border-transparent dark:border-[#7da78c]/40 text-[11px] font-medium transition-all"
              >
                <RotateCcw className="w-3 h-3 text-[#b5dec0]" />
                <span>Xem lại mốc 00:14</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 items-center">
              <div className="w-full sm:w-44 relative rounded-2xl overflow-hidden aspect-video bg-slate-900 shrink-0 border border-slate-200/60 dark:border-slate-700">
                <img
                  src="https://images.unsplash.com/photo-1542051841857-5f90071e7989?auto=format&fit=crop&w=500&q=80"
                  alt="Khung hình ngữ cảnh của thẻ từ vựng"
                  className="w-full h-full object-cover opacity-85"
                />
                <button
                  type="button"
                  onClick={() =>
                    toast("Đang phát đoạn âm thanh 4 giây từ video gốc...", {
                      icon: "🔊",
                    })
                  }
                  className="absolute bottom-2 left-2 px-2.5 py-1 rounded-full bg-slate-950/80 text-white text-[10px] font-medium flex items-center gap-1 hover:bg-[#5B8267] transition-colors"
                >
                  <Volume2 className="w-3 h-3 text-[#b5dec0]" />
                  <span>4.2s</span>
                </button>
              </div>
              <div className="space-y-1 text-center sm:text-left">
                <p className="font-japanese text-2xl font-bold text-[#2D3436] dark:text-white landing-ruby-light">
                  <ruby>
                    散歩<rt>さんぽ</rt>
                  </ruby>
                  しましょうか
                </p>
                <p className="text-sm font-semibold text-[#3d654a] dark:text-[#b5dec0]">
                  Cùng đi dạo nhé?
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  AI tự tạo câu hỏi ôn tập và gợi ý sắc thái sau mỗi lần bạn ôn
                  lại.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleRateCard("Quên (10 phút)")}
                className="py-2 rounded-xl bg-white dark:bg-[#0e161e] hover:bg-rose-50 dark:hover:bg-rose-500/15 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#2D3436] dark:text-slate-200 transition-colors"
              >
                Quên
              </button>
              <button
                type="button"
                onClick={() => handleRateCard("Khó (1 ngày)")}
                className="py-2 rounded-xl bg-white dark:bg-[#0e161e] hover:bg-amber-50 dark:hover:bg-amber-500/15 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#2D3436] dark:text-slate-200 transition-colors"
              >
                Khó
              </button>
              <button
                type="button"
                onClick={() => handleRateCard("Tốt (4 ngày)")}
                className="py-2 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] dark:hover:bg-[#6b9678] text-white text-xs font-semibold transition-colors shadow-sm"
              >
                Tốt
              </button>
              <button
                type="button"
                onClick={() => handleRateCard("Dễ (9 ngày)")}
                className="py-2 rounded-xl bg-white dark:bg-[#0e161e] hover:bg-[#5B8267]/12 dark:hover:bg-[#5B8267]/25 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#2D3436] dark:text-slate-200 transition-colors"
              >
                Dễ
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
