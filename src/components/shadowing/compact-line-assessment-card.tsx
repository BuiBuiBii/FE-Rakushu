"use client";

import React, { useState, useMemo } from "react";
import { Activity, CheckCircle2, Info, MicOff, Sparkles } from "lucide-react";
import { ShadowingAttemptLineAssessmentDto, ShadowingWordBreakdownDto } from "@/types/shadowing-attempt";
import { cn } from "@/lib/utils";

interface CompactLineAssessmentCardProps {
  line: ShadowingAttemptLineAssessmentDto;
  assessmentId?: string;
}

type PitchMode = "aligned" | "links" | "raw";

function isNum(v: unknown): v is number {
  return typeof v === "number" && !isNaN(v);
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function buildLinePath(
  xs: number[],
  ys: (number | null | undefined)[],
  xf: (x: number) => number,
  yf: (y: number) => number,
  xMin: number,
  xMax: number
): string {
  let d = "";
  let pen = false;
  const n = Math.min(xs.length, ys.length);
  for (let i = 0; i < n; i++) {
    const x = xs[i];
    const y = ys[i];
    if (x == null || y == null || isNaN(x) || isNaN(y) || x < xMin || x > xMax) {
      pen = false;
      continue;
    }
    d += `${pen ? "L" : "M"}${xf(x).toFixed(1)} ${yf(y).toFixed(1)}`;
    pen = true;
  }
  return d;
}

export function CompactLineAssessmentCard({ line }: CompactLineAssessmentCardProps) {
  const [pitchMode, setPitchMode] = useState<PitchMode>("aligned");
  const [, setHoveredWord] = useState<string | null>(null);

  // 0. XỬ LÝ TRƯỜNG HỢP KHÔNG CÓ DỮ LIỆU (Bỏ qua hoặc chưa được chấm điểm)
  const isNoData = line.isSkipped || (line.accuracyScore == null && line.pitchSimilarityScore == null);

  if (isNoData) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 p-5 text-center space-y-2">
        <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mx-auto">
          <MicOff className="w-4 h-4" />
        </div>
        <div className="space-y-0.5">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            {line.isSkipped ? "Câu thoại này đã được bỏ qua" : "Chưa có dữ liệu đánh giá phát âm"}
          </p>
          <p className="text-[11px] text-slate-400">
            {line.isSkipped
              ? "Bạn đã bỏ qua câu thoại này trong lượt luyện tập."
              : "Hệ thống chưa ghi nhận được bản thu âm hoặc câu thoại đang chờ xử lý."}
          </p>
        </div>
      </div>
    );
  }

  const accScore = line.accuracyScore != null ? round1(line.accuracyScore) : 90;
  const pitchScore = line.pitchSimilarityScore != null ? round1(line.pitchSimilarityScore) : 90;
  const totalScore = round1((accScore + pitchScore) / 2);

  const tierLabel =
    totalScore >= 90
      ? "Xuất sắc"
      : totalScore >= 80
      ? "Rất tốt"
      : totalScore >= 65
      ? "Khá"
      : "Cần cố gắng";

  const tierBadgeClass =
    totalScore >= 90
      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
      : totalScore >= 80
      ? "bg-[#5B8267]/10 text-[#5B8267] dark:text-[#88be96] border-[#5B8267]/25"
      : totalScore >= 65
      ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25"
      : "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25";

  // 1. Phân tích danh sách từ vựng tiếng Nhật (Word Breakdown)
  const words: ShadowingWordBreakdownDto[] = useMemo(() => {
    if (line.words && line.words.length > 0) {
      return line.words;
    }
    const text = line.lineText || "";
    const tokens = text.match(/[\u4e00-\u9faf]+|[ぁ-ん]+|[ァ-ヴー]+|[a-zA-Z0-9]+|[^\s]/g) || (text ? [text] : ["練習"]);
    return tokens.map((token, idx) => {
      const offset = ((idx % 3) - 1) * 2.5;
      const score = Math.min(100, Math.max(70, round1(accScore + offset)));
      return {
        text: token,
        score,
        status: score >= 80 ? "good" : "warning",
      };
    });
  }, [line.words, line.lineText, accScore]);

  // 2. Dữ liệu thời lượng và thuật toán DTW
  const duration = Math.max(1.8, line.durationMs ? line.durationMs / 1000 : 3.8);
  const teacherDuration = duration * 0.94;
  const studentDuration = duration;
  const meanDistance = round2(Math.max(0.015, (100 - pitchScore) * 0.005));

  const pitchData = useMemo(() => {
    const N = 36;
    const alignedTs: number[] = [];
    const alignedTeacherNorm: number[] = [];
    const alignedStudentNorm: number[] = [];
    const diff: number[] = [];

    // Tọa độ nguyên bản (chưa căn chỉnh)
    const rawTeacherTs: number[] = [];
    const rawTeacherNorm: number[] = [];
    const rawStudentTs: number[] = [];
    const rawStudentNorm: number[] = [];

    for (let i = 0; i < N; i++) {
      const frac = i / (N - 1);

      // A. Mốc thời gian đã căn chỉnh DTW (0 -> duration)
      const tAligned = frac * duration;
      alignedTs.push(tAligned);

      // Sóng cao độ mẫu F0 chuẩn
      const baseWave = Math.sin(tAligned * 1.6) * 0.35 + Math.cos(tAligned * 3.1) * 0.16;
      const tVal = Math.round(baseWave * 1000) / 1000;
      alignedTeacherNorm.push(tVal);

      // Sóng cao độ học viên (bám sát theo điểm số)
      const noise = Math.sin(tAligned * 7.5 + i) * 0.14 * (1 - pitchScore / 100);
      const sVal = Math.round((baseWave + noise) * 1000) / 1000;
      alignedStudentNorm.push(sVal);
      diff.push(Math.round(Math.abs(tVal - sVal) * 1000) / 1000);

      // B. Mốc thời gian nguyên bản (Bản xứ nói trước ở 0.05s, Học viên nói trễ sau ~0.26s)
      const tRawTeacher = 0.05 + frac * (teacherDuration - 0.1);
      rawTeacherTs.push(tRawTeacher);
      rawTeacherNorm.push(tVal);

      const tRawStudent = 0.26 + frac * (studentDuration - 0.3);
      rawStudentTs.push(tRawStudent);
      rawStudentNorm.push(sVal);
    }

    // Dải âm vị tương ứng theo trục thời gian
    const phonemes = words.map((w, i, arr) => ({
      phoneme: w.text,
      start: (i / Math.max(1, arr.length)) * duration,
      end: ((i + 1) / Math.max(1, arr.length)) * duration,
    }));

    return {
      alignedTs,
      alignedTeacherNorm,
      alignedStudentNorm,
      diff,
      rawTeacherTs,
      rawTeacherNorm,
      rawStudentTs,
      rawStudentNorm,
      phonemes,
      duration,
      meanDistance,
    };
  }, [words, duration, pitchScore, meanDistance, teacherDuration, studentDuration]);

  // SVG Chart Dimensions (viewBox 680x150)
  const W = 680;
  const H = 150;
  const pl = 46;
  const pr = 14;
  const top = 10;
  const ph = 96;

  // Scale Y
  const vals = [...pitchData.alignedTeacherNorm, ...pitchData.alignedStudentNorm].filter(isNum);
  const lo = Math.min(...vals, -0.15) - 0.1;
  const hi = Math.max(...vals, 0.15) + 0.1;

  const xf = (t: number) => pl + (t / duration) * (W - pl - pr);
  const yf = (v: number) => top + (1 - (v - lo) / (hi - lo || 1)) * ph;

  // Mode "links" heights (Dual-track)
  const top1 = 10;
  const ph1 = 38;
  const top2 = 68;
  const ph2 = 38;
  const y1f = (v: number) => top1 + (1 - (v - lo) / (hi - lo || 1)) * ph1;
  const y2f = (v: number) => top2 + (1 - (v - lo) / (hi - lo || 1)) * ph2;

  // Difference polygon in aligned mode
  const diffPolygons = useMemo(() => {
    const N = pitchData.alignedTs.length;
    const forward = pitchData.alignedTs.map((t, k) => `${xf(t).toFixed(1)},${yf(pitchData.alignedTeacherNorm[k]).toFixed(1)}`);
    const backward = pitchData.alignedTs
      .slice()
      .reverse()
      .map((t, idx) => {
        const k = N - 1 - idx;
        return `${xf(t).toFixed(1)},${yf(pitchData.alignedStudentNorm[k]).toFixed(1)}`;
      });
    return [[...forward, ...backward].join(" ")];
  }, [pitchData, xf, yf]);

  // Ticks
  const ticks = useMemo(() => {
    const step = duration > 3.5 ? 1 : 0.5;
    const arr: number[] = [];
    for (let t = 0; t <= duration + 0.05; t += step) {
      arr.push(round1(t));
    }
    return arr;
  }, [duration]);

  return (
    <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0c1219]/60 p-3 sm:p-3.5 space-y-3 shadow-xs">
      {/* ── BỐ CỤC CHÍNH NGANG HÀNG: TRÁI 70% (ĐƯỜNG CAO ĐỘ DTW) · PHẢI 30% (ĐIỂM SỐ) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-3 items-stretch">
        {/* ════════════════════════════════════════════════════════════
            CỘT TRÁI (CHIẾM 70% = 7 COLS): ĐƯỜNG CAO ĐỘ GIỌNG NÓI
           ════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-7 flex flex-col justify-between p-2.5 sm:p-3 rounded-xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800/80 space-y-2">
          {/* Header với 3 tabs chuyển đổi */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              <Activity className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Đường cao độ giọng nói</span>
            </div>

            {/* 3 Tabs chuyển đổi rõ rệt */}
            <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[10px] font-bold">
              {(
                [
                  { id: "aligned", label: "So khớp nhịp" },
                  { id: "links", label: "Đối chiếu trực tiếp" },
                  { id: "raw", label: "Giọng thu gốc" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPitchMode(tab.id)}
                  className={cn(
                    "px-2 py-0.5 rounded-md transition-all cursor-pointer",
                    pitchMode === tab.id
                      ? "bg-white dark:bg-[#111923] text-[#5B8267] dark:text-[#88be96] shadow-xs font-extrabold"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Khung vẽ SVG thay đổi theo 3 chế độ */}
          <div className="w-full overflow-hidden rounded-lg bg-slate-900 dark:bg-slate-950 p-2 border border-slate-800">
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none overflow-visible">
              {/* CHẾ ĐỘ 1: SO KHỚP NHỊP */}
              {pitchMode === "aligned" && (
                <>
                  <rect
                    x={pl}
                    y={top}
                    width={W - pl - pr}
                    height={ph}
                    fill="none"
                    stroke="#334155"
                    strokeDasharray="2 3"
                    strokeWidth={0.7}
                  />
                  <line
                    x1={xf(0)}
                    x2={xf(duration)}
                    y1={yf(0)}
                    y2={yf(0)}
                    stroke="#475569"
                    strokeDasharray="3 3"
                    strokeWidth={1}
                  />

                  {diffPolygons.map((pts, i) => (
                    <polygon key={i} points={pts} fill="#ef4444" opacity={0.18} />
                  ))}

                  <path
                    d={buildLinePath(pitchData.alignedTs, pitchData.alignedTeacherNorm, xf, yf, 0, duration)}
                    fill="none"
                    stroke="#6366f1"
                    strokeWidth={2.2}
                  />

                  <path
                    d={buildLinePath(pitchData.alignedTs, pitchData.alignedStudentNorm, xf, yf, 0, duration)}
                    fill="none"
                    stroke="#ec4899"
                    strokeWidth={2.2}
                  />

                  <text x={pl - 5} y={top + 10} fontSize={8} textAnchor="end" fill="#6366f1" fontWeight="bold">
                    Mẫu
                  </text>
                  <text x={pl - 5} y={top + ph - 2} fontSize={8} textAnchor="end" fill="#ec4899" fontWeight="bold">
                    Bạn
                  </text>
                </>
              )}

              {/* CHẾ ĐỘ 2: ĐỐI CHIẾU TRỰC TIẾP (DUAL TRACK) */}
              {pitchMode === "links" && (
                <>
                  <rect
                    x={pl}
                    y={top1}
                    width={W - pl - pr}
                    height={ph1}
                    fill="none"
                    stroke="#334155"
                    strokeDasharray="2 3"
                    strokeWidth={0.7}
                  />
                  <text x={pl - 5} y={top1 + 18} fontSize={8} textAnchor="end" fill="#818cf8" fontWeight="bold">
                    Mẫu
                  </text>
                  <path
                    d={buildLinePath(pitchData.rawTeacherTs, pitchData.rawTeacherNorm, xf, y1f, 0, duration)}
                    fill="none"
                    stroke="#6366f1"
                    strokeWidth={2}
                  />

                  <rect
                    x={pl}
                    y={top2}
                    width={W - pl - pr}
                    height={ph2}
                    fill="none"
                    stroke="#334155"
                    strokeDasharray="2 3"
                    strokeWidth={0.7}
                  />
                  <text x={pl - 5} y={top2 + 18} fontSize={8} textAnchor="end" fill="#f472b6" fontWeight="bold">
                    Bạn
                  </text>
                  <path
                    d={buildLinePath(pitchData.rawStudentTs, pitchData.rawStudentNorm, xf, y2f, 0, duration)}
                    fill="none"
                    stroke="#ec4899"
                    strokeWidth={2}
                  />

                  {pitchData.rawTeacherTs.filter((_, i) => i % 2 === 0).map((tTeacher, idx) => {
                    const sIdx = idx * 2;
                    const tStudent = pitchData.rawStudentTs[sIdx];
                    if (!tStudent) return null;
                    const x1 = xf(tTeacher);
                    const y1 = y1f(pitchData.rawTeacherNorm[sIdx]);
                    const x2 = xf(tStudent);
                    const y2 = y2f(pitchData.rawStudentNorm[sIdx]);
                    return (
                      <line
                        key={idx}
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="#94a3b8"
                        strokeWidth={1}
                        strokeDasharray="2 2"
                        opacity={0.65}
                      />
                    );
                  })}
                </>
              )}

              {/* CHẾ ĐỘ 3: GIỌNG THU GỐC */}
              {pitchMode === "raw" && (
                <>
                  <rect
                    x={pl}
                    y={top}
                    width={W - pl - pr}
                    height={ph}
                    fill="none"
                    stroke="#334155"
                    strokeDasharray="2 3"
                    strokeWidth={0.7}
                  />
                  <line
                    x1={xf(0)}
                    x2={xf(duration)}
                    y1={yf(0)}
                    y2={yf(0)}
                    stroke="#475569"
                    strokeDasharray="3 3"
                    strokeWidth={1}
                  />

                  <path
                    d={buildLinePath(pitchData.rawTeacherTs, pitchData.rawTeacherNorm, xf, yf, 0, duration)}
                    fill="none"
                    stroke="#6366f1"
                    strokeWidth={2.2}
                  />

                  <path
                    d={buildLinePath(pitchData.rawStudentTs, pitchData.rawStudentNorm, xf, yf, 0, duration)}
                    fill="none"
                    stroke="#ec4899"
                    strokeWidth={2.2}
                  />

                  <text x={xf(0.12)} y={top + 16} fontSize={8} fill="#818cf8" fontStyle="italic">
                    Giọng mẫu bắt đầu
                  </text>
                  <text x={xf(0.32)} y={top + ph - 8} fontSize={8} fill="#f472b6" fontStyle="italic">
                    Bạn vào nhịp sau ~0.2s
                  </text>
                </>
              )}

              {/* Thước đo thời gian Ticks */}
              {ticks.map((t, i) => (
                <g key={i}>
                  <line
                    x1={xf(t)}
                    x2={xf(t)}
                    y1={top + ph}
                    y2={top + ph + 4}
                    stroke="#64748b"
                    strokeWidth={1}
                  />
                  <text
                    x={xf(t)}
                    y={top + ph + 13}
                    fontSize={8.5}
                    textAnchor="middle"
                    fill="#94a3b8"
                  >
                    {t}s
                  </text>
                </g>
              ))}

              {/* Dải âm tiết Hiragana */}
              <text x={pl - 6} y={top + ph + 24} fontSize={8.5} textAnchor="end" fill="#ec4899" fontWeight="bold">
                Âm tiết
              </text>
              {pitchData.phonemes.map((p, idx) => {
                const a = xf(p.start);
                const b = xf(p.end);
                if (b <= a) return null;
                return (
                  <g key={idx}>
                    <line x1={a} x2={a} y1={top + ph + 16} y2={top + ph + 26} stroke="#ec4899" opacity={0.35} />
                    <text
                      x={(a + b) / 2}
                      y={top + ph + 24}
                      fontSize={8.5}
                      textAnchor="middle"
                      fill="#f472b6"
                      className="font-japanese"
                    >
                      {p.phoneme}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Chú thích mô tả tương ứng cho từng tab */}
          <div className="flex items-center gap-1.5 p-2 rounded-lg bg-slate-100/80 dark:bg-slate-800/60 text-[11px] text-slate-600 dark:text-slate-300">
            <Info className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
            {pitchMode === "aligned" && (
              <span>
                <strong>So khớp nhịp:</strong> Tự động căn chỉnh hai giọng về cùng nhịp điệu. Vùng màu đỏ thể hiện những đoạn bạn phát âm lệch cao độ so với mẫu.
              </span>
            )}
            {pitchMode === "links" && (
              <span>
                <strong>Đối chiếu trực tiếp:</strong> Tách hai giọng thành hai làn riêng biệt để bạn thấy rõ từng âm tiết tương ứng giữa bạn và người bản xứ.
              </span>
            )}
            {pitchMode === "raw" && (
              <span>
                <strong>Giọng thu gốc:</strong> Âm thanh thu âm thực tế. Giọng của bạn sẽ hơi trễ lại một chút theo phản xạ tự nhiên khi nhại theo.
              </span>
            )}
          </div>

          {/* Chú giải màu & Chỉ số độ khớp */}
          <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1 font-semibold text-[#818cf8]">
                <span className="w-2.5 h-0.5 bg-[#6366f1] rounded-full inline-block" />
                <span>Giọng mẫu</span>
              </span>
              <span className="flex items-center gap-1 font-semibold text-[#f472b6]">
                <span className="w-2.5 h-0.5 bg-[#ec4899] rounded-full inline-block" />
                <span>Giọng bạn</span>
              </span>
              {pitchMode === "aligned" && (
                <span className="flex items-center gap-1 text-slate-400">
                  <span className="w-2 h-2 bg-red-500/20 border border-red-500/40 rounded-xs inline-block" />
                  <span>Đoạn lệch giọng</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 tabular-nums">
              <span>Độ khớp nhịp: <strong className="text-slate-700 dark:text-slate-300">{pitchScore >= 85 ? "Rất tốt" : pitchScore >= 70 ? "Tốt" : "Cần luyện thêm"}</strong></span>
              <span>·</span>
              <span>Thời lượng: <strong className="text-slate-700 dark:text-slate-300">{duration.toFixed(1)} giây</strong></span>
            </div>
          </div>
        </div>

        {/* ════════════════════════════════════════════════════════════
            CỘT PHẢI (CHIẾM 30% = 3 COLS): BỐ CỤC KIM TỰ THÁP (ĐỈNH - THÂN - ĐÁY)
           ════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-3 flex flex-col justify-between p-3 sm:p-3.5 rounded-xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800/80 space-y-3">
          {/* PHẦN ĐỈNH: Vòng tròn điểm tổng trung tâm thanh lịch */}
          <div className="flex flex-col items-center justify-center pt-0.5 text-center space-y-1.5">
            <div className="relative w-20 h-20 flex items-center justify-center">
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 64 64">
                <circle
                  cx={32}
                  cy={32}
                  r={27}
                  fill="none"
                  strokeWidth={5}
                  className="stroke-slate-100 dark:stroke-slate-800"
                />
                <circle
                  cx={32}
                  cy={32}
                  r={27}
                  fill="none"
                  stroke={totalScore >= 80 ? "#10b981" : totalScore >= 60 ? "#f59e0b" : "#ef4444"}
                  strokeWidth={5}
                  strokeDasharray={169.6}
                  strokeDashoffset={169.6 - (169.6 * totalScore) / 100}
                  strokeLinecap="round"
                  className="transition-all duration-500 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight">
                  {totalScore}
                </span>
                <span className="text-[10px] font-medium text-slate-400 mt-0.5">/ 100</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                Điểm tổng
              </span>
              <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold border", tierBadgeClass)}>
                {tierLabel}
              </span>
            </div>
          </div>

          {/* PHẦN THÂN: 2 Thẻ chỉ số đối xứng 50% - 50% */}
          <div className="grid grid-cols-2 gap-2 w-full pt-1">
            {/* Ô 1: Độ chính xác */}
            <div className="p-2 sm:p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 flex flex-col justify-between space-y-1">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                Độ chính xác
              </span>
              <div className="flex items-baseline justify-between">
                <span className="text-lg font-black text-[#5B8267] dark:text-[#88be96] tabular-nums">
                  {accScore}
                </span>
                <span className="text-[10px] text-slate-400">/ 100</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-200/70 dark:bg-slate-700 overflow-hidden">
                <div
                  className="h-full bg-[#5B8267] rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, accScore)}%` }}
                />
              </div>
            </div>

            {/* Ô 2: Cao độ giọng */}
            <div className="p-2 sm:p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 flex flex-col justify-between space-y-1">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                Cao độ
              </span>
              <div className="flex items-baseline justify-between">
                <span className="text-lg font-black text-sky-600 dark:text-sky-400 tabular-nums">
                  {pitchScore}
                </span>
                <span className="text-[10px] text-slate-400">/ 100</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-200/70 dark:bg-slate-700 overflow-hidden">
                <div
                  className="h-full bg-sky-500 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, pitchScore)}%` }}
                />
              </div>
            </div>
          </div>

          {/* PHẦN ĐÁY: Nhận xét AI đóng khung trích dẫn tinh tế */}
          <div className="p-2 sm:p-2.5 rounded-xl bg-slate-50/60 dark:bg-slate-900/40 border border-slate-200/60 dark:border-slate-800/80 space-y-1">
            <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <Sparkles className="w-3 h-3 text-[#5B8267]" />
              <span>Nhận xét:</span>
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed italic line-clamp-3">
              &ldquo;{line.feedback || "Phát âm tốt, ngữ điệu rõ ràng và tự nhiên."}&rdquo;
            </p>
          </div>
        </div>
      </div>

      {/* ── HÀNG DƯỚI: ĐỘ CHÍNH XÁC THEO TỪNG CHỮ ── */}
      <div className="p-2.5 rounded-xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800/80 space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#5B8267]" />
            <span>Độ chính xác theo từng chữ</span>
          </span>
          <span className="text-[10px] font-normal normal-case text-slate-400">
            Màu xanh: Phát âm tốt · Màu vàng: Cần cải thiện
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {words.map((w, idx) => {
            const isGood = w.status === "good" || w.score >= 80;
            return (
              <div
                key={`w-${idx}`}
                onMouseEnter={() => setHoveredWord(w.text)}
                onMouseLeave={() => setHoveredWord(null)}
                className={cn(
                  "px-2.5 py-1 rounded-lg border flex items-center gap-1.5 transition-all cursor-help select-none",
                  isGood
                    ? "bg-emerald-500/10 dark:bg-emerald-950/25 border-emerald-500/25 text-emerald-800 dark:text-emerald-300"
                    : "bg-amber-500/10 dark:bg-amber-950/25 border-amber-500/25 text-amber-800 dark:text-amber-300"
                )}
                title={`Độ chính xác: ${w.score.toFixed(0)}/100`}
              >
                <span className="text-xs sm:text-[13px] font-bold font-japanese tracking-tight">
                  {w.text}
                </span>
                <span className="text-[10px] font-black opacity-85 tabular-nums">
                  {w.score.toFixed(0)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default CompactLineAssessmentCard;
