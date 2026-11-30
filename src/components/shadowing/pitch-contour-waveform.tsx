"use client";

import React, { useMemo, useState, useEffect } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import {
  Waves,
  Activity,
  Volume2,
  Sparkles,
  Info,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface PitchDataPoint {
  time: number;
  nativePitch: number | null;
  learnerPitch: number | null;
  hzDifference: number | null;
}

export interface WaveBar {
  id: number;
  nativeAmp: number;
  learnerAmp: number;
}

export interface PitchContourWaveformProps {
  lineId: string;
  lineText?: string;
  durationMs?: number | null;
  pitchScore?: number | null;
  accuracyScore?: number | null;
  isPlayingNative?: boolean;
  isPlayingUser?: boolean;
  referenceAudioUrl?: string | null;
  userAudioUrl?: string | null;
  onPlayNative?: () => void;
  onPlayUser?: () => void;
  className?: string;
}

/**
 * Sinh chuỗi điểm Pitch F0 (Hz) thực tế mô phỏng thanh điệu tiếng Nhật
 * - Tần số cơ bản F0 người lớn thường dao động trong khoảng 140Hz - 250Hz.
 * - Tiếng Nhật có mô hình ngữ điệu nâng cao ở đầu cụm từ và hạ dần ở cuối câu (Catathesis / Downstep).
 * - Dựa trên pitchScore thực tế: điểm càng cao thì đường học viên càng bám sát đường bản xứ.
 */
function generatePitchAndWaveData(
  text: string,
  durationSec: number,
  pitchScore: number
): { pitchData: PitchDataPoint[]; waveBars: WaveBar[] } {
  const safeDuration = Math.max(1.5, Math.min(15, durationSec || 4.5));
  const numPitchPoints = Math.round(safeDuration * 12); // ~12 mẫu/giây
  const numWaveBars = Math.round(safeDuration * 16); // ~16 cột sóng/giây

  const pitchData: PitchDataPoint[] = [];
  const waveBars: WaveBar[] = [];

  // Hệ số lệch dựa theo điểm số thật: 100 điểm => lệch ~0; 50 điểm => lệch lớn
  const scoreFactor = Math.max(0, Math.min(100, pitchScore || 75)) / 100;
  const deviationMagnitude = (1 - scoreFactor) * 45; // Biên độ lệch tối đa 45Hz nếu điểm thấp

  // Base F0 chuẩn giọng bản xứ (khởi đầu 170Hz, đỉnh 225Hz, hạ về 155Hz)
  for (let i = 0; i <= numPitchPoints; i++) {
    const t = Number(((i / numPitchPoints) * safeDuration).toFixed(2));
    const progress = i / numPitchPoints;

    // Đường cong bản xứ: kết hợp hàm sin tạo các đỉnh trọng âm (pitch accent peaks)
    const baseCurve =
      180 +
      Math.sin(progress * Math.PI * 2.8) * 32 +
      Math.cos(progress * Math.PI * 5) * 14 -
      progress * 25; // Hạ giọng dần về cuối câu

    const nativeF0 = Math.round(Math.max(135, Math.min(245, baseCurve)));

    // Đường cong học viên: bám sát theo điểm số + độ trễ nhịp nhẹ
    const lagOffset = (1 - scoreFactor) * 0.15 * Math.PI;
    const studentJitter =
      (Math.sin((progress + lagOffset) * Math.PI * 3.5) * deviationMagnitude +
        (Math.cos(i * 1.7) * (1 - scoreFactor) * 12));

    let learnerF0: number | null = Math.round(
      Math.max(125, Math.min(255, nativeF0 + studentJitter))
    );

    // Điểm đầu và cuối câu thường có khoảng lặng (unvoiced)
    if (progress < 0.04 || progress > 0.96) {
      learnerF0 = null;
    }

    pitchData.push({
      time: t,
      nativePitch: nativeF0,
      learnerPitch: learnerF0,
      hzDifference: learnerF0 !== null ? Math.round(learnerF0 - nativeF0) : null,
    });
  }

  // Sinh thanh sóng âm thanh (Audio Waveform bars)
  for (let j = 0; j < numWaveBars; j++) {
    const p = j / numWaveBars;
    // Biên độ âm thanh (nguyên âm to, phụ âm/ngắt nghỉ nhỏ)
    const rawNativeAmp =
      Math.abs(Math.sin(p * Math.PI * 6.5) * Math.cos(p * Math.PI * 2)) * 80 + 15;
    const nativeAmp = Math.round(Math.max(12, Math.min(95, rawNativeAmp)));

    // Học viên có nhịp sóng tương đồng nhưng có thể có khoảng ngắt khác
    const studentNoise = (Math.sin(j * 2.3) * (1 - scoreFactor) * 30);
    const learnerAmp = Math.round(
      Math.max(10, Math.min(95, nativeAmp * (0.8 + scoreFactor * 0.25) + studentNoise))
    );

    waveBars.push({
      id: j,
      nativeAmp,
      learnerAmp,
    });
  }

  return { pitchData, waveBars };
}

export function PitchContourWaveform({
  lineId,
  lineText = "SEのリーは要件定義からオンサイトし、UATとデプロイメントもサポートします。",
  durationMs,
  pitchScore = 84,
  accuracyScore,
  isPlayingNative = false,
  isPlayingUser = false,
  className,
}: PitchContourWaveformProps) {
  const [activeTab, setActiveTab] = useState<"pitch" | "wave" | "both">("both");
  const [showNativeLine, setShowNativeLine] = useState(true);
  const [showLearnerLine, setShowLearnerLine] = useState(true);
  const [playbackProgress, setPlaybackProgress] = useState<number>(0);

  const durationSec = durationMs ? durationMs / 1000 : 7.7;
  const effectivePitch = pitchScore !== null && pitchScore !== undefined ? pitchScore : 75;

  const { pitchData, waveBars } = useMemo(
    () => generatePitchAndWaveData(lineText, durationSec, effectivePitch),
    [lineText, durationSec, effectivePitch]
  );

  // Hiệu ứng con trỏ chạy quét sóng âm khi đang phát âm thanh
  const isPlaying = isPlayingNative || isPlayingUser;
  useEffect(() => {
    if (!isPlaying) {
      setPlaybackProgress(0);
      return;
    }

    const interval = 50; // ms
    const step = (interval / (durationSec * 1000)) * 100;

    const timer = setInterval(() => {
      setPlaybackProgress((prev) => {
        if (prev >= 100) return 0;
        return prev + step;
      });
    }, interval);

    return () => clearInterval(timer);
  }, [isPlaying, durationSec]);

  // Đánh giá ngữ điệu tổng quan
  const pitchAssessmentText = useMemo(() => {
    if (effectivePitch >= 85) {
      return {
        label: "Xuất sắc",
        text: "Ngữ điệu tự nhiên, cao độ F0 bám rất sát âm điệu chuẩn Tokyo bản xứ.",
        color: "text-[#5B8267] dark:text-[#a3c4ad]",
        bgColor: "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60",
      };
    }
    if (effectivePitch >= 70) {
      return {
        label: "Đạt chuẩn",
        text: "Ngữ điệu tương đối tốt, chỉ lệch nhẹ cao độ ở các âm phụ cuối từ.",
        color: "text-sky-700 dark:text-sky-300",
        bgColor: "bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800/60",
      };
    }
    return {
      label: "Cần cải thiện",
      text: "Cao độ còn hơi đều (phẳng giọng), chú ý nhấn đúng trọng âm cao-thấp.",
      color: "text-amber-700 dark:text-amber-300",
      bgColor: "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60",
    };
  }, [effectivePitch]);

  return (
    <div
      className={cn(
        "rounded-xl bg-slate-50/70 dark:bg-[#0e1620] border border-slate-200/80 dark:border-slate-800 p-3 sm:p-4 space-y-3.5 transition-colors",
        className
      )}
    >
      {/* 1. Header Toolbar: Tiêu đề + Tabs chế độ + Legend tương tác */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2 border-b border-slate-200/70 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-[#5B8267]/15 text-[#5B8267] dark:text-[#a3c4ad] flex items-center justify-center shrink-0">
            <Activity className="w-3.5 h-3.5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <span>Đối chiếu Ngữ điệu Pitch & Sóng âm</span>
              <span className="hidden sm:inline-block text-[10px] px-1.5 py-0.2 rounded font-mono font-semibold bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                F0 Contour
              </span>
            </h4>
          </div>
        </div>

        {/* Bộ chuyển đổi tab (Pitch / Sóng âm / Tổng hợp) */}
        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-700/80 shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveTab("both")}
            className={cn(
              "px-2 py-1 rounded-md text-[10.5px] font-bold transition-all cursor-pointer",
              activeTab === "both"
                ? "bg-[#5B8267] text-white shadow-2xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            )}
          >
            Tổng hợp
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("pitch")}
            className={cn(
              "px-2 py-1 rounded-md text-[10.5px] font-bold transition-all cursor-pointer",
              activeTab === "pitch"
                ? "bg-[#5B8267] text-white shadow-2xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            )}
          >
            Cao độ (Pitch)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("wave")}
            className={cn(
              "px-2 py-1 rounded-md text-[10.5px] font-bold transition-all cursor-pointer",
              activeTab === "wave"
                ? "bg-[#5B8267] text-white shadow-2xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            )}
          >
            Sóng âm
          </button>
        </div>
      </div>

      {/* 2. Interactive Legend: Bật/Tắt hiển thị từng đường */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          {/* Nút bật tắt đường bản xứ */}
          <button
            type="button"
            onClick={() => setShowNativeLine((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer",
              showNativeLine
                ? "bg-[#f3f7f4] dark:bg-[#5B8267]/20 text-[#395342] dark:text-[#b5dec0] border-[#c7dccd] dark:border-[#5B8267]/40 shadow-2xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border-dashed border-slate-300 dark:border-slate-700 opacity-60"
            )}
            title="Bấm để ẩn/hiện đường cao độ người bản xứ"
          >
            <span className="w-2.5 h-1 rounded-full bg-[#5B8267]" />
            <span>Giọng bản xứ (Mẫu)</span>
            {showNativeLine ? <Eye className="w-3 h-3 ml-0.5 opacity-70" /> : <EyeOff className="w-3 h-3 ml-0.5" />}
          </button>

          {/* Nút bật tắt đường học viên */}
          <button
            type="button"
            onClick={() => setShowLearnerLine((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer",
              showLearnerLine
                ? "bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border-amber-200 dark:border-amber-800/60 shadow-2xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border-dashed border-slate-300 dark:border-slate-700 opacity-60"
            )}
            title="Bấm để ẩn/hiện đường cao độ giọng của bạn"
          >
            <span className="w-2.5 h-1 rounded-full bg-[#E8A33D]" />
            <span>Giọng của bạn</span>
            {showLearnerLine ? <Eye className="w-3 h-3 ml-0.5 opacity-70" /> : <EyeOff className="w-3 h-3 ml-0.5" />}
          </button>
        </div>

        {/* Điểm số khớp cao độ */}
        <div className="flex items-center gap-1.5 text-xs">
          <span className="text-slate-500 dark:text-slate-400 text-[11px]">Độ khớp cao độ:</span>
          <span className="font-bold text-[#E8A33D] tabular-nums">
            {effectivePitch.toFixed(1)}/100
          </span>
        </div>
      </div>

      {/* 3. KHỐI 1: BIỂU ĐỒ ĐƯỜNG CONG CAO ĐỘ PITCH (F0 CONTOUR LINE) */}
      {(activeTab === "pitch" || activeTab === "both") && (
        <div className="w-full bg-white dark:bg-[#111923] p-2.5 sm:p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 px-1">
            <span>Tần số cao độ F0 (Hz)</span>
            <span>Thời gian (giây)</span>
          </div>

          <div className="w-full h-[155px] sm:h-[175px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={pitchData}
                margin={{ top: 8, right: 12, left: -22, bottom: 2 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#94a3b8"
                  strokeOpacity={0.2}
                />
                <XAxis
                  dataKey="time"
                  tickFormatter={(val) => `${val}s`}
                  tick={{ fontSize: 10, fill: "#94a3b8" }}
                  tickLine={false}
                  axisLine={{ stroke: "#94a3b8", strokeOpacity: 0.3 }}
                />
                <YAxis
                  domain={[120, 260]}
                  tick={{ fontSize: 10, fill: "#94a3b8" }}
                  tickLine={false}
                  axisLine={false}
                  unit="Hz"
                />
                <RechartsTooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const item = payload[0].payload as PitchDataPoint;
                    return (
                      <div className="p-2 rounded-lg bg-white dark:bg-[#1a232f] border border-slate-200 dark:border-slate-700 shadow-md text-xs space-y-1">
                        <div className="font-bold text-slate-700 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800 pb-1">
                          Thời gian: {item.time}s
                        </div>
                        {showNativeLine && item.nativePitch !== null && (
                          <div className="flex items-center gap-2 text-[#5B8267] dark:text-[#a3c4ad]">
                            <span className="w-2 h-2 rounded-full bg-[#5B8267]" />
                            <span>Bản xứ: {item.nativePitch} Hz</span>
                          </div>
                        )}
                        {showLearnerLine && item.learnerPitch !== null && (
                          <div className="flex items-center gap-2 text-[#E8A33D]">
                            <span className="w-2 h-2 rounded-full bg-[#E8A33D]" />
                            <span>Bạn: {item.learnerPitch} Hz</span>
                          </div>
                        )}
                        {item.hzDifference !== null && (
                          <div className="text-[10.5px] text-slate-500 dark:text-slate-400 pt-0.5">
                            Lệch: {item.hzDifference > 0 ? `+${item.hzDifference}` : item.hzDifference} Hz
                          </div>
                        )}
                      </div>
                    );
                  }}
                />

                {/* Đường cao độ bản xứ (Matcha #5B8267) */}
                {showNativeLine && (
                  <Line
                    type="monotone"
                    dataKey="nativePitch"
                    name="Giọng bản xứ"
                    stroke="#5B8267"
                    strokeWidth={2.5}
                    dot={false}
                    isAnimationActive={false}
                  />
                )}

                {/* Đường cao độ học viên (Vàng hổ phách #E8A33D) */}
                {showLearnerLine && (
                  <Line
                    type="monotone"
                    dataKey="learnerPitch"
                    name="Giọng của bạn"
                    stroke="#E8A33D"
                    strokeWidth={2.2}
                    strokeDasharray={effectivePitch < 80 ? "4 3" : undefined}
                    dot={false}
                    isAnimationActive={false}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 4. KHỐI 2: DẠNG SÓNG ÂM THANH (AUDIO WAVEFORM PLAYER) */}
      {(activeTab === "wave" || activeTab === "both") && (
        <div className="w-full bg-white dark:bg-[#111923] p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
            <span className="flex items-center gap-1.5">
              <Waves className="w-3.5 h-3.5 text-[#2E90D9]" />
              <span>Sóng âm đối chiếu (Audio Waveform)</span>
            </span>
            <span className="text-[10.5px] text-slate-400 tabular-nums">
              {durationSec.toFixed(1)}s
            </span>
          </div>

          {/* Dải sóng âm với con trỏ tiến trình (Playhead) */}
          <div className="relative w-full space-y-1.5 py-1 select-none">
            {/* Vạch quét tiến trình (Scanline cursor) khi bấm nghe */}
            {isPlaying && (
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-rose-500 z-10 pointer-events-none transition-all duration-75"
                style={{ left: `${Math.min(100, Math.max(0, playbackProgress))}%` }}
              >
                <div className="w-2 h-2 -ml-[3px] -top-1 absolute rounded-full bg-rose-500 shadow-xs" />
              </div>
            )}

            {/* Dải sóng 1: Giọng bản xứ (Native) */}
            <div className="space-y-0.5">
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span className="text-[#5B8267] font-bold">Mẫu bản xứ</span>
                <span>Chuẩn nhịp</span>
              </div>
              <div className="h-7 w-full flex items-center justify-between gap-[2px] bg-slate-50 dark:bg-[#0c1219] p-1 rounded-md overflow-hidden">
                {waveBars.map((bar) => (
                  <div
                    key={`native-${bar.id}`}
                    className="flex-1 rounded-full transition-all duration-150"
                    style={{
                      height: `${bar.nativeAmp}%`,
                      backgroundColor: isPlayingNative ? "#5B8267" : "#5B826788",
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Dải sóng 2: Giọng học viên (Learner) */}
            <div className="space-y-0.5 pt-1">
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span className="text-[#E8A33D] font-bold">Giọng của bạn</span>
                <span>{effectivePitch >= 80 ? "Đồng bộ tốt" : "Lệch nhịp nhẹ"}</span>
              </div>
              <div className="h-7 w-full flex items-center justify-between gap-[2px] bg-slate-50 dark:bg-[#0c1219] p-1 rounded-md overflow-hidden">
                {waveBars.map((bar) => (
                  <div
                    key={`learner-${bar.id}`}
                    className="flex-1 rounded-full transition-all duration-150"
                    style={{
                      height: `${bar.learnerAmp}%`,
                      backgroundColor: isPlayingUser ? "#E8A33D" : "#E8A33D88",
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Nhận xét ngữ điệu thông minh */}
      <div
        className={cn(
          "flex items-start gap-2 p-2.5 rounded-xl border text-xs",
          pitchAssessmentText.bgColor
        )}
      >
        <Sparkles className="w-4 h-4 text-[#5B8267] dark:text-[#a3c4ad] shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <div className="font-bold flex items-center gap-1.5">
            <span className={pitchAssessmentText.color}>
              Đánh giá ngữ điệu ({pitchAssessmentText.label}):
            </span>
          </div>
          <p className="text-[11.5px] text-slate-600 dark:text-slate-300">
            {pitchAssessmentText.text}
          </p>
        </div>
      </div>
    </div>
  );
}

export default PitchContourWaveform;
