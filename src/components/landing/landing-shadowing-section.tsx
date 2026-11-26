"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Clapperboard,
  Mic,
  ShieldCheck,
  Square,
  UserPlus,
} from "lucide-react";
import toast from "react-hot-toast";

const WAVE_BARS = [
  { heightClass: "h-3", toneClass: "bg-[#5B8267]/50 dark:bg-[#b5dec0]/50", delay: "0ms" },
  { heightClass: "h-5", toneClass: "bg-[#5B8267] dark:bg-[#7da78c]", delay: "120ms" },
  { heightClass: "h-7", toneClass: "bg-[#3d654a] dark:bg-[#b5dec0]", delay: "240ms" },
  { heightClass: "h-4", toneClass: "bg-[#5B8267] dark:bg-[#7da78c]", delay: "80ms" },
  { heightClass: "h-6", toneClass: "bg-[#3d654a] dark:bg-[#b5dec0]", delay: "200ms" },
  { heightClass: "h-3", toneClass: "bg-[#5B8267]/50 dark:bg-[#b5dec0]/50", delay: "320ms" },
  { heightClass: "h-5", toneClass: "bg-[#5B8267] dark:bg-[#7da78c]", delay: "160ms" },
  { heightClass: "h-6", toneClass: "bg-[#3d654a] dark:bg-[#b5dec0]", delay: "280ms" },
];

export function LandingShadowingSection() {
  const [isPreparing, setIsPreparing] = useState(false);
  const [materialReady, setMaterialReady] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [hasRecorded, setHasRecorded] = useState(false);
  const [compareMode, setCompareMode] = useState<"self" | "group">("group");

  const [scores, setScores] = useState({
    pronunciation: 91,
    completeness: 95,
    durationLabel: "3.8s",
    durationPercent: 86,
    intonation: 84,
  });

  const handlePrepareMaterial = () => {
    if (isPreparing) return;
    setIsPreparing(true);
    window.setTimeout(() => {
      setIsPreparing(false);
      setMaterialReady(true);
      toast.success("Đã chuẩn bị xong bộ bài luyện nói từ video của bạn!");
    }, 650);
  };

  const handleInvitePartner = () => {
    toast.success("Đã tạo liên kết mời vào phòng luyện nói nhóm (đã sao chép)!");
  };

  const handleToggleRecord = () => {
    if (!isRecording) {
      setIsRecording(true);
      return;
    }

    setIsRecording(false);
    setHasRecorded(true);
    setScores({
      pronunciation: 94,
      completeness: 95,
      durationLabel: "3.6s",
      durationPercent: 96,
      intonation: 89,
    });
    toast.success("Hoàn tất chấm điểm 4 tiêu chí luyện nói!");
  };

  const isGroup = compareMode === "group";

  return (
    <section
      id="shadowing"
      className="bg-white dark:bg-[#0e161e] py-20 lg:py-24 border-t border-slate-200/80 dark:border-slate-800/80 overflow-hidden"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        {/* Heading */}
        <div
          data-landing-motion="blur"
          className="text-center max-w-2xl mx-auto mb-12 space-y-2.5"
        >
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#5B8267]/12 dark:bg-[#5B8267]/25 border border-[#5B8267]/25 dark:border-[#7da78c]/40 text-[11px] font-semibold text-[#3d654a] dark:text-[#b5dec0]">
            <Mic className="w-3.5 h-3.5" />
            Luyện nói nhại giọng
          </span>
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#2D3436] dark:text-white">
            Luyện nói nhại{" "}
            <span className="italic font-semibold text-[#5B8267] dark:text-[#b5dec0]">
              chuẩn bản xứ
            </span>
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Tạo bài luyện từ video đã học, phân vai thực hành cùng bạn bè và so
            sánh điểm nói theo 4 tiêu chí rõ ràng.
          </p>
        </div>

        {/* 12-Col Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Column: Prepare Material + Group Session */}
          <div
            data-landing-motion="left"
            data-delay="60"
            className="lg:col-span-6 flex flex-col justify-between gap-5"
          >
            {/* Card 1: Prepare Material */}
            <div className="rounded-3xl bg-[#f8fafc] dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#3d654a] dark:text-[#b5dec0]">
                    01 · Chuẩn bị bài luyện
                  </p>
                  <h3 className="text-xl font-bold text-[#2D3436] dark:text-white mt-0.5">
                    Chuẩn bị học liệu từ video
                  </h3>
                </div>
                <button
                  type="button"
                  disabled={isPreparing}
                  onClick={handlePrepareMaterial}
                  className="px-4 py-2 rounded-full bg-[#2D3436] dark:bg-[#5B8267] hover:bg-[#5B8267] dark:hover:bg-[#6b9678] disabled:opacity-60 text-white text-xs font-semibold transition-all active:scale-95 shrink-0"
                >
                  {isPreparing
                    ? "Đang chuẩn bị..."
                    : materialReady
                      ? "Tạo lại học liệu"
                      : "Tạo bộ luyện nói"}
                </button>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 text-xs">
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-[#5B8267]/15 dark:bg-[#5B8267]/30 text-[#3d654a] dark:text-[#b5dec0] flex items-center justify-center shrink-0">
                    <Clapperboard className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="font-semibold text-[#2D3436] dark:text-slate-100">
                      Vlog Tokyo · 12 đoạn hội thoại
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {materialReady
                        ? "Đã tách 12 đoạn hội thoại kèm nhịp điệu và ngữ điệu mẫu"
                        : "Sẵn sàng tách nhịp nói & ngữ điệu mẫu từ người bản xứ"}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#5B8267]/15 dark:bg-[#5B8267]/30 text-[#3d654a] dark:text-[#b5dec0] text-[10px] font-semibold shrink-0">
                  {materialReady ? "Sẵn sàng" : "Đã xử lý"}
                </span>
              </div>
            </div>

            {/* Card 2: Group Practice Session */}
            <div className="rounded-3xl bg-[#f8fafc] dark:bg-[#151f28] border border-[#5B8267]/35 dark:border-[#7da78c]/40 p-6 shadow-md space-y-4 flex-1 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#3d654a] dark:text-[#b5dec0]">
                    02 · Luyện tập cùng nhau
                  </p>
                  <h3 className="text-xl font-bold text-[#2D3436] dark:text-white mt-0.5">
                    Phiên luyện hội thoại nhóm
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={handleInvitePartner}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white dark:bg-[#0e161e] hover:bg-[#5B8267] hover:text-white dark:hover:bg-[#5B8267] text-[#2D3436] dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold transition-all shrink-0"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Mời bạn học</span>
                </button>
              </div>

              {/* Role-play turns */}
              <div className="space-y-2.5">
                <div className="p-3.5 rounded-2xl bg-white dark:bg-[#0e161e] border border-[#5B8267]/40 dark:border-[#7da78c]/45 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-full bg-[#5B8267] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                      Bạn
                    </span>
                    <div className="min-w-0">
                      <p className="font-japanese text-sm font-medium text-[#2D3436] dark:text-slate-100 truncate">
                        今日は天気がいいので、散歩しましょうか。
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Đoạn #1 · 00:14 – 00:18
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold text-[#3d654a] dark:text-[#b5dec0] shrink-0">
                    Lượt bạn
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/75 dark:bg-[#0e161e]/60 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-full bg-[#2E90D9] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                      MA
                    </span>
                    <div className="min-w-0">
                      <p className="font-japanese text-sm font-medium text-[#2D3436] dark:text-slate-100 truncate">
                        いいですね！渋谷の喫茶店に行きましょう。
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Đoạn #2 · Minh Anh · Đã hoàn thành
                      </p>
                    </div>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
                </div>
              </div>

              {/* Interactive Audio Waveform & Record Button */}
              <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-200/80 dark:border-slate-800">
                <div
                  className={`flex items-center gap-1 h-7 flex-1 min-w-0 ${
                    isRecording ? "landing-is-recording" : ""
                  }`}
                >
                  {WAVE_BARS.map((bar, idx) => (
                    <span
                      key={idx}
                      className={`landing-wave-bar w-1 rounded-full shrink-0 ${bar.heightClass} ${bar.toneClass}`}
                      style={{ animationDelay: bar.delay }}
                    />
                  ))}
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 ml-2 truncate">
                    {isRecording
                      ? "Đang ghi âm đoạn #1..."
                      : hasRecorded
                        ? "Đã chấm điểm phát âm & ngữ điệu!"
                        : "Nhấn để đọc nhại đoạn #1"}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleToggleRecord}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-white text-xs font-semibold shadow-sm transition-all active:scale-95 shrink-0 ${
                    isRecording
                      ? "bg-rose-600 hover:bg-rose-700"
                      : "bg-[#5B8267] hover:bg-[#4a6b54] dark:hover:bg-[#6b9678]"
                  }`}
                >
                  {isRecording ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-white" />
                      <span>Dừng & Chấm</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-3.5 h-3.5" />
                      <span>{hasRecorded ? "Thu âm lại" : "Thu âm thử"}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Performance Comparison Card */}
          <div
            data-landing-motion="right"
            data-delay="160"
            className="lg:col-span-6 rounded-3xl bg-[#f8fafc] dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-lg p-6 sm:p-7 flex flex-col justify-between space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#3d654a] dark:text-[#b5dec0]">
                  03 · Đánh giá & So sánh
                </p>
                <h3 className="text-xl sm:text-2xl font-bold text-[#2D3436] dark:text-white mt-0.5">
                  Đánh giá & So sánh kết quả
                </h3>
              </div>
              <div className="inline-flex p-1 rounded-full bg-white dark:bg-[#0e161e] border border-slate-200 dark:border-slate-800 self-start">
                <button
                  type="button"
                  onClick={() => setCompareMode("self")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    !isGroup
                      ? "bg-[#5B8267] text-white"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  Cá nhân
                </button>
                <button
                  type="button"
                  onClick={() => setCompareMode("group")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    isGroup
                      ? "bg-[#5B8267] text-white"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  So sánh nhóm
                </button>
              </div>
            </div>

            {/* 4 Friendly Criteria */}
            <div className="space-y-4">
              {/* 1. Pronunciation */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-semibold text-[#2D3436] dark:text-slate-100">
                    Độ chuẩn phát âm
                  </span>
                  <div className="flex items-center gap-3 font-semibold">
                    <span className="text-[#2D3436] dark:text-white">
                      Bạn: {scores.pronunciation}%
                    </span>
                    {isGroup && (
                      <span className="text-[#2E90D9] dark:text-sky-400">
                        Minh Anh: 88%
                      </span>
                    )}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#5B8267] dark:bg-[#7da78c] transition-all duration-500"
                      style={{ width: `${scores.pronunciation}%` }}
                    />
                  </div>
                  {isGroup && (
                    <div className="h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-800/80 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#2E90D9] transition-all duration-500"
                        style={{ width: "88%" }}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* 2. Word Completeness */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-semibold text-[#2D3436] dark:text-slate-100">
                    Độ đầy đủ từng từ
                  </span>
                  <div className="flex items-center gap-3 font-semibold">
                    <span className="text-[#2D3436] dark:text-white">
                      Bạn: {scores.completeness}%
                    </span>
                    {isGroup && (
                      <span className="text-[#2E90D9] dark:text-sky-400">
                        Minh Anh: 96%
                      </span>
                    )}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#5B8267] dark:bg-[#7da78c] transition-all duration-500"
                      style={{ width: `${scores.completeness}%` }}
                    />
                  </div>
                  {isGroup && (
                    <div className="h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-800/80 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#2E90D9] transition-all duration-500"
                        style={{ width: "96%" }}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* 3. Speaking Duration */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-semibold text-[#2D3436] dark:text-slate-100">
                    Thời lượng & nhịp nói
                  </span>
                  <div className="flex items-center gap-3 font-semibold">
                    <span className="text-[#2D3436] dark:text-white">
                      Bạn: {scores.durationLabel}{" "}
                      <span className="text-slate-500 dark:text-slate-400 font-normal">
                        (Mẫu 3.6s)
                      </span>
                    </span>
                    {isGroup && (
                      <span className="text-[#2E90D9] dark:text-sky-400">
                        Minh Anh: 3.7s
                      </span>
                    )}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#5B8267] dark:bg-[#7da78c] transition-all duration-500"
                      style={{ width: `${scores.durationPercent}%` }}
                    />
                  </div>
                  {isGroup && (
                    <div className="h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-800/80 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#2E90D9] transition-all duration-500"
                        style={{ width: "92%" }}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* 4. Intonation */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-semibold text-[#2D3436] dark:text-slate-100">
                    Ngữ điệu tự nhiên
                  </span>
                  <div className="flex items-center gap-3 font-semibold">
                    <span className="text-[#2D3436] dark:text-white">
                      Bạn: {scores.intonation}%
                    </span>
                    {isGroup && (
                      <span className="text-[#2E90D9] dark:text-sky-400">
                        Minh Anh: 90%
                      </span>
                    )}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#5B8267] dark:bg-[#7da78c] transition-all duration-500"
                      style={{ width: `${scores.intonation}%` }}
                    />
                  </div>
                  {isGroup && (
                    <div className="h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-800/80 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#2E90D9] transition-all duration-500"
                        style={{ width: "90%" }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Privacy Footer */}
            <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#5B8267] dark:bg-[#7da78c]" />
                  Bạn
                </span>
                {isGroup && (
                  <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-medium">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#2E90D9]" />
                    Minh Anh
                  </span>
                )}
              </div>
              <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                <ShieldCheck className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]" />
                Hiển thị theo quyền chia sẻ phòng
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
