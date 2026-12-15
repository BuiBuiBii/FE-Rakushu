"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import {
  Sparkles,
  RefreshCw,
  Volume2,
  Play,
  AlertCircle,
  SkipForward,
  CheckCircle2,
  Info,
  Activity,
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Filter,
  Award,
} from "lucide-react";

import { shadowingAttemptApi } from "@/api/shadowing-attempt.api";
import { systemConfigurationApi } from "@/api/system-configuration.api";
import { getApiErrorMessage } from "@/lib/api-error";
import { ShadowingRoleLineDto } from "@/types/shadowing";
import {
  ShadowingSessionMemberDto,
  SessionRoleDto,
  SessionProgressLineDto,
} from "@/types/shadowing-session";
import {
  AttemptSummaryDto,
  AttemptDetailDto,
  AttemptWithAssessmentsDto,
  AssessmentDetailDto,
  AssessmentWithDetailsDto,
} from "@/types/shadowing-attempt";
import { formatDateTime, isSameId, normalizeState } from "./room-utils";

/* ===================== Helper Functions & Types ===================== */

interface AzurePhonemeDto {
  Phoneme?: string;
  Syllable?: string;
  AccuracyScore?: number;
}

interface AzureWordDto {
  Word?: string;
  Offset?: number;
  Duration?: number;
  AccuracyScore?: number;
  ErrorType?: string;
  Confidence?: number;
  Syllables?: AzurePhonemeDto[];
  Phonemes?: AzurePhonemeDto[];
}

interface AzureNBestDto {
  AccuracyScore?: number;
  FluencyScore?: number;
  CompletenessScore?: number;
  PronScore?: number;
  Words?: AzureWordDto[];
}

interface AzureAssessmentJson {
  RecognitionStatus?: string;
  DisplayText?: string;
  NBest?: AzureNBestDto[];
}

interface PitchPhonemeDto {
  phoneme: string;
  start: number;
  end: number;
}

interface PitchTrackDto {
  duration?: number;
  begin_ts?: number;
  end_ts?: number;
  pitch?: {
    norm?: (number | null)[];
    ts?: number[];
  };
  phonemes?: PitchPhonemeDto[];
}

interface PitchAlignedDto {
  teacher_ts?: number[];
  student_ts?: number[];
  teacher_pitch_norm?: (number | null)[];
  student_pitch_norm?: (number | null)[];
  diff_ts?: number[];
  diff?: (number | null)[];
}

interface PitchAssessmentJson {
  score?: number | string | null;
  Score?: number | string | null;
  pitch_score?: number | string | null;
  pitchScore?: number | string | null;
  similarity_score?: number | string | null;
  pitch_similarity_score?: number | string | null;
  overall_score?: number | string | null;
  mean_distance?: number | null;
  teacher?: PitchTrackDto;
  student?: PitchTrackDto;
  aligned?: PitchAlignedDto;
}

type PitchMode = "aligned" | "links" | "raw";

interface TooltipState {
  x: number;
  y: number;
  content: React.ReactNode;
}

export const SHADOWING_PASS_ACCURACY_CONFIG_KEY =
  "Operation_ShadowingPassAccuracyScore";
export const DEFAULT_SHADOWING_PASS_ACCURACY_SCORE = 50;

let cachedPassAccuracyPromise: Promise<number> | null = null;

export function fetchShadowingPassAccuracyScore(): Promise<number> {
  if (!cachedPassAccuracyPromise) {
    cachedPassAccuracyPromise = (async () => {
      try {
        const groups = await systemConfigurationApi.getSystemConfigurations();
        if (Array.isArray(groups)) {
          for (const group of groups) {
            const matched = group.configurations?.find(
              (cfg) =>
                cfg.configKey?.toLowerCase() ===
                SHADOWING_PASS_ACCURACY_CONFIG_KEY.toLowerCase()
            );
            if (matched) {
              const parsed = Number(matched.configValue);
              if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 100) {
                return parsed;
              }
              break;
            }
          }
        }
      } catch {
        // Tài khoản Learner có thể không có quyền gọi endpoint Admin, giữ ngưỡng mặc định
      }
      return DEFAULT_SHADOWING_PASS_ACCURACY_SCORE;
    })();
  }
  return cachedPassAccuracyPromise;
}

export function useShadowingPassAccuracyScore(): number {
  const [passAccuracyScore, setPassAccuracyScore] = useState<number>(
    DEFAULT_SHADOWING_PASS_ACCURACY_SCORE
  );

  useEffect(() => {
    let isMounted = true;
    fetchShadowingPassAccuracyScore().then((score) => {
      if (isMounted) setPassAccuracyScore(score);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  return passAccuracyScore;
}

export const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
export const round1 = (v: number) => Math.round(v * 10) / 10;
const round2 = (v: number) => Math.round(v * 100) / 100;
const ticksToSec = (ticks: number) => ticks / 1e7;

function toNum(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string") {
    const trimmed = v.trim();
    if (!trimmed) return null;
    const parsed = Number(trimmed);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function safeJsonParse<T>(raw: unknown): T | null {
  if (raw == null || raw === "") return null;
  if (typeof raw === "object") return raw as T;
  if (typeof raw !== "string") return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function resolvePitchScore(
  ad?: AssessmentDetailDto | null,
  pitchJson?: PitchAssessmentJson | null
): number | null {
  const adRec = ad as (AssessmentDetailDto & Record<string, unknown>) | null | undefined;
  const parsedPitch =
    pitchJson !== undefined
      ? pitchJson
      : safeJsonParse<PitchAssessmentJson>(ad?.pitchSimilarityAssessmentResponse);

  const candidates: unknown[] = [
    ad?.pitchSimilarityScore,
    adRec?.PitchSimilarityScore,
    adRec?.pitchScore,
    adRec?.PitchScore,
    parsedPitch?.score,
    parsedPitch?.Score,
    parsedPitch?.pitch_score,
    parsedPitch?.pitchScore,
    parsedPitch?.similarity_score,
    parsedPitch?.pitch_similarity_score,
    parsedPitch?.overall_score,
  ];

  for (const c of candidates) {
    const n = toNum(c);
    if (n != null) return n;
  }
  return null;
}

export interface ScoreTierStyle {
  textClass: string;
  underlineColor: string;
  bgColor: string;
  borderColor: string;
  hoverBgColor: string;
}

export function getScoreTier(score?: number | null): ScoreTierStyle {
  if (!isNum(score)) {
    return {
      textClass: "text-slate-700 dark:text-slate-200",
      underlineColor: "#94a3b8",
      bgColor: "rgba(148, 163, 184, 0.14)",
      borderColor: "rgba(148, 163, 184, 0.45)",
      hoverBgColor: "rgba(148, 163, 184, 0.16)",
    };
  }
  if (score < 30) {
    return {
      textClass: "text-red-600 dark:text-red-400",
      underlineColor: "#dc2626",
      bgColor: "rgba(220, 38, 38, 0.14)",
      borderColor: "rgba(220, 38, 38, 0.55)",
      hoverBgColor: "rgba(220, 38, 38, 0.14)",
    };
  }
  if (score < 60) {
    return {
      textClass: "text-orange-600 dark:text-orange-400",
      underlineColor: "#ea580c",
      bgColor: "rgba(234, 88, 12, 0.14)",
      borderColor: "rgba(234, 88, 12, 0.55)",
      hoverBgColor: "rgba(234, 88, 12, 0.14)",
    };
  }
  if (score < 80) {
    return {
      textClass: "text-amber-600 dark:text-amber-400",
      underlineColor: "#ca8a04",
      bgColor: "rgba(234, 179, 8, 0.16)",
      borderColor: "rgba(202, 138, 4, 0.55)",
      hoverBgColor: "rgba(234, 179, 8, 0.18)",
    };
  }
  return {
    textClass: "text-emerald-600 dark:text-emerald-400",
    underlineColor: "#16a34a",
    bgColor: "rgba(22, 163, 74, 0.14)",
    borderColor: "rgba(22, 163, 74, 0.55)",
    hoverBgColor: "rgba(22, 163, 74, 0.15)",
  };
}

export function getScoreBadgeStyle(score?: number | null): React.CSSProperties {
  if (!isNum(score)) return {};
  const tier = getScoreTier(score);
  return {
    backgroundColor: tier.bgColor,
    borderColor: tier.borderColor,
  };
}

export function isCuratorAssessmentType(type?: string | null): boolean {
  if (!type) return false;
  const norm = type.toLowerCase().trim();
  return norm === "curatorreevaluation" || norm.includes("curator");
}

export function getAssessmentTypeLabel(type?: string | null): string {
  if (type === "Automated") return "Đánh giá ban đầu";
  if (isCuratorAssessmentType(type)) return "Curator đánh giá lại";
  return type || "Đánh giá";
}

function getCreatedAtMs(createdAt?: string | null): number {
  if (!createdAt) return 0;
  const t = Date.parse(createdAt);
  return Number.isNaN(t) ? 0 : t;
}

/**
 * Sắp xếp danh sách đánh giá theo thứ tự ưu tiên:
 * 1. Đánh giá của Curator (CuratorReevaluation) lên trước (ưu tiên mới nhất)
 * 2. Đánh giá tự động của AI (Automated) phía sau để đối chiếu trước/sau chấm
 */
export function sortAssessmentsCuratorFirst(
  assessments?: AssessmentWithDetailsDto[] | null
): AssessmentWithDetailsDto[] {
  if (!assessments || assessments.length === 0) return [];
  return [...assessments].sort((a, b) => {
    const aCur = isCuratorAssessmentType(a.type) ? 1 : 0;
    const bCur = isCuratorAssessmentType(b.type) ? 1 : 0;
    if (bCur !== aCur) return bCur - aCur;
    const ta = getCreatedAtMs(a.createdAt);
    const tb = getCreatedAtMs(b.createdAt);
    if (tb !== ta) return tb - ta;
    return 0;
  });
}

/** Chọn bản đánh giá chính thức (luôn ưu tiên Curator trước AI tự động) */
export function selectPrimaryAssessment(
  assessments?: AssessmentWithDetailsDto[] | null
): AssessmentWithDetailsDto | null {
  return sortAssessmentsCuratorFirst(assessments)[0] ?? null;
}

export interface LineAssessmentEntry {
  ad: AssessmentDetailDto;
  type?: string | null;
  createdAt?: string | null;
  isCurator: boolean;
}

/**
 * Trả về danh sách chi tiết đánh giá của một attemptDetail theo thứ tự ưu tiên Curator -> AI.
 */
export function resolveLineAssessmentEntries(
  assessments?: AssessmentWithDetailsDto[] | null,
  attemptDetailId?: string | null
): LineAssessmentEntry[] {
  if (!assessments?.length || !attemptDetailId) return [];
  const sortedAsms = sortAssessmentsCuratorFirst(assessments);
  const entries: LineAssessmentEntry[] = [];
  sortedAsms.forEach((asm) => {
    (asm.details || []).forEach((ad) => {
      if (isSameId(ad.attemptDetailId, attemptDetailId)) {
        entries.push({
          ad,
          type: asm.type,
          createdAt: asm.createdAt,
          isCurator: isCuratorAssessmentType(asm.type),
        });
      }
    });
  });
  return entries;
}

export interface AssessmentDisplayScores {
  accuracyScore: number | null;
  pitchScore: number | null;
  totalScore: number | null;
  isPitchThresholdMet: boolean;
}

export function getAssessmentDisplayScores(
  ad?: AssessmentDetailDto | null,
  passAccuracyScore: number = DEFAULT_SHADOWING_PASS_ACCURACY_SCORE
): AssessmentDisplayScores {
  if (!ad) {
    return {
      accuracyScore: null,
      pitchScore: null,
      totalScore: null,
      isPitchThresholdMet: false,
    };
  }
  const azure = safeJsonParse<AzureAssessmentJson>(ad.accuracyAssessmentResponse);
  const pitchJson = safeJsonParse<PitchAssessmentJson>(ad.pitchSimilarityAssessmentResponse);
  const nbest = azure?.NBest?.[0];

  const accuracyScore =
    toNum(ad.accuracyScore) ??
    toNum(nbest?.AccuracyScore) ??
    toNum(nbest?.PronScore) ??
    null;
  const resolvedPitch = resolvePitchScore(ad, pitchJson);
  const isPitchThresholdMet =
    accuracyScore != null
      ? accuracyScore >= passAccuracyScore
      : resolvedPitch != null;
  const pitchScore =
    isPitchThresholdMet && resolvedPitch != null ? resolvedPitch : null;

  let totalScore: number | null = null;
  if (accuracyScore != null && pitchScore != null) {
    totalScore = round1((accuracyScore + pitchScore) / 2);
  } else if (accuracyScore != null) {
    // Khi không chấm cao độ (độ chính xác dưới ngưỡng), phần cao độ tính là 0 -> (accuracy + 0) / 2 để khớp với overallScore từ backend
    totalScore = round1(accuracyScore / 2);
  } else if (pitchScore != null) {
    totalScore = round1(pitchScore);
  }

  return {
    accuracyScore: accuracyScore != null ? round1(accuracyScore) : null,
    pitchScore: pitchScore != null ? round1(pitchScore) : null,
    totalScore,
    isPitchThresholdMet,
  };
}

export function getDetailTotalScore(
  ad?: AssessmentDetailDto | null,
  passAccuracyScore: number = DEFAULT_SHADOWING_PASS_ACCURACY_SCORE
): number | null {
  return getAssessmentDisplayScores(ad, passAccuracyScore).totalScore;
}

export function formatLineMetricSubLabel(
  accuracyScore: number | null,
  pitchScore: number | null,
  passAccuracyScore: number = DEFAULT_SHADOWING_PASS_ACCURACY_SCORE
): string {
  const parts: string[] = [];
  if (isNum(accuracyScore)) {
    parts.push(`Độ chính xác ${round1(accuracyScore)}`);
  }
  if (isNum(pitchScore)) {
    parts.push(`Cao độ ${round1(pitchScore)}`);
  } else if (isNum(accuracyScore) && accuracyScore < passAccuracyScore) {
    parts.push(`Chưa đánh giá cao độ (< ${passAccuracyScore}%)`);
  }
  return parts.join(" · ");
}

export function getAttemptStatusBadge(status?: string | null): { label: string; className: string } {
  const norm = normalizeState(status);
  if (norm === "Assessed") {
    return {
      label: "Đã chấm điểm",
      className:
        "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    };
  }
  if (norm === "Completed") {
    return {
      label: "Đã hoàn thành (chờ chấm)",
      className:
        "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30",
    };
  }
  if (norm === "Cancelled" || norm === "AttemptCancelled") {
    return {
      label: "Đã huỷ",
      className: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30",
    };
  }
  return {
    label: status || "Đang xử lý",
    className: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700",
  };
}

/* ===================== Floating Portal Tooltip ===================== */

function FloatingTooltipPortal({ tooltip }: { tooltip: TooltipState | null }) {
  const tipRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{ left: number; top: number }>({ left: 0, top: 0 });

  useEffect(() => {
    if (!tooltip || typeof window === "undefined") return;
    const el = tipRef.current;
    const width = el?.offsetWidth || 280;
    const height = el?.offsetHeight || 180;
    let x = tooltip.x + 14;
    let y = tooltip.y + 14;
    if (x + width > window.innerWidth - 8) x = tooltip.x - width - 14;
    if (y + height > window.innerHeight - 8) y = tooltip.y - height - 14;
    setCoords({ left: Math.max(8, x), top: Math.max(8, y) });
  }, [tooltip]);

  if (!tooltip || typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={tipRef}
      style={{ left: coords.left, top: coords.top }}
      className="fixed z-[9999] pointer-events-none max-w-[340px] rounded-xl bg-slate-900 dark:bg-slate-950 text-slate-100 border border-slate-700 px-3 py-2.5 text-xs shadow-xl"
    >
      {tooltip.content}
    </div>,
    document.body
  );
}

/* ===================== Azure Word Breakdown ===================== */

function renderWordTooltipContent(word: AzureWordDto): React.ReactNode {
  const t0 = ticksToSec(word.Offset || 0);
  const dur = ticksToSec(word.Duration || 0);
  const phonemes = word.Phonemes || [];
  const syllables = word.Syllables || [];
  const weakest = phonemes.length
    ? phonemes.reduce<{ score: number; index: number }>(
      (min, p, idx) => {
        const s = p.AccuracyScore ?? 100;
        return s < min.score ? { score: s, index: idx } : min;
      },
      { score: 101, index: 0 }
    )
    : null;

  const renderCells = (arr: AzurePhonemeDto[], title: string) => {
    if (!arr.length) return null;
    return (
      <div className="mt-2">
        <div className="text-[11px] text-slate-400 mb-1">
          {title} ({arr.length})
        </div>
        <div className="flex flex-wrap gap-1">
          {arr.map((item, i) => (
            <span
              key={i}
              style={getScoreBadgeStyle(item.AccuracyScore)}
              className="inline-flex flex-col items-center min-w-[26px] px-1.5 py-0.5 rounded border text-[11px] leading-tight"
            >
              {(item.Phoneme || item.Syllable) && (
                <span className="opacity-80">{item.Phoneme || item.Syllable}</span>
              )}
              <span className="font-bold">{Math.round(item.AccuracyScore ?? 0)}</span>
            </span>
          ))}
        </div>
      </div>
    );
  };

  const errorLabel =
    !word.ErrorType || word.ErrorType === "None"
      ? "Không có"
      : word.ErrorType === "Mispronunciation"
        ? "Phát âm sai"
        : word.ErrorType === "Omission"
          ? "Bỏ sót từ"
          : word.ErrorType === "Insertion"
            ? "Thêm từ"
            : word.ErrorType;

  return (
    <div className="space-y-1">
      <div className="font-bold text-sm">
        {word.Word || "—"} · Độ chính xác{" "}
        <span className="text-emerald-400">{Math.round(word.AccuracyScore ?? 0)}/100</span>
      </div>
      <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-[11px]">
        <span className="text-slate-400">Lỗi:</span>
        <span>{errorLabel}</span>
        <span className="text-slate-400">Thời gian:</span>
        <span>
          {round2(t0)}s → {round2(t0 + dur)}s (dài {round2(dur)}s)
        </span>
        {isNum(word.Confidence) && word.Confidence > 0 && (
          <>
            <span className="text-slate-400">Độ tin cậy:</span>
            <span>{round2(word.Confidence)}</span>
          </>
        )}
        {weakest && weakest.score < 80 && (
          <>
            <span className="text-slate-400">Âm yếu nhất:</span>
            <span className="text-amber-300">
              #{weakest.index + 1} ({Math.round(weakest.score)})
            </span>
          </>
        )}
      </div>
      {renderCells(syllables, "Âm tiết")}
      {renderCells(phonemes, "Âm vị")}
    </div>
  );
}

interface ScoreMetricPoint {
  key: string;
  label: string;
  score: number | null;
  emptyReason?: string;
}

function extractAssessmentMetricPoints(
  ad: AssessmentDetailDto,
  passAccuracyScore: number = DEFAULT_SHADOWING_PASS_ACCURACY_SCORE
): {
  metrics: ScoreMetricPoint[];
  pitchScore: number | null;
} {
  const azure = safeJsonParse<AzureAssessmentJson>(ad.accuracyAssessmentResponse);
  const pitchJson = safeJsonParse<PitchAssessmentJson>(ad.pitchSimilarityAssessmentResponse);
  const nbest = azure?.NBest?.[0];

  const acc = toNum(ad.accuracyScore) ?? toNum(nbest?.AccuracyScore) ?? toNum(nbest?.PronScore);
  const fluency = toNum(nbest?.FluencyScore);
  const completeness = toNum(nbest?.CompletenessScore);
  const pron = toNum(nbest?.PronScore);
  const resolvedPitch = resolvePitchScore(ad, pitchJson);
  const isAccuracyBelowThreshold = acc != null && acc < passAccuracyScore;
  const pitch = !isAccuracyBelowThreshold ? resolvedPitch : null;

  const metrics: ScoreMetricPoint[] = [];
  if (acc != null) metrics.push({ key: "accuracy", label: "Độ chính xác", score: round1(acc) });
  if (fluency != null) metrics.push({ key: "fluency", label: "Độ trôi chảy", score: round1(fluency) });
  if (completeness != null) {
    metrics.push({ key: "completeness", label: "Độ đầy đủ", score: round1(completeness) });
  }
  if (pron != null) metrics.push({ key: "pronunciation", label: "Phát âm", score: round1(pron) });
  metrics.push({
    key: "pitch",
    label: "Cao độ",
    score: pitch != null ? round1(pitch) : null,
    emptyReason: isAccuracyBelowThreshold
      ? `Độ chính xác (${round1(acc)}%) cần đạt từ ${passAccuracyScore}% trở lên để đánh giá cao độ.`
      : undefined,
  });

  return {
    metrics,
    pitchScore: pitch != null ? round1(pitch) : null,
  };
}

function ScoreCircleGraph({ score }: { score: number }) {
  const size = 86;
  const strokeWidth = 7.5;
  const center = size / 2;
  const radius = center - strokeWidth / 2 - 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const dashOffset = circumference * (1 - clamped / 100);
  const tier = getScoreTier(score);

  return (
    <div className="flex flex-col items-center justify-center shrink-0 gap-1">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            className="stroke-slate-200 dark:stroke-slate-800"
          />
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={tier.underlineColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            className="transition-all duration-500 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
          <span className={`text-lg font-extrabold tabular-nums ${tier.textClass}`}>
            {round1(score)}
          </span>
          <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 mt-0.5">
            / 100
          </span>
        </div>
      </div>
      <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
        Điểm tổng
      </span>
    </div>
  );
}

function buildSmoothWavePath(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const dx = p1.x - p0.x;
    const cx1 = p0.x + dx * 0.45;
    const cx2 = p0.x + dx * 0.55;
    d += ` C${cx1.toFixed(1)} ${p0.y.toFixed(1)}, ${cx2.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

function MetricsLineGraph({
  metrics,
  onHoverTooltip,
}: {
  metrics: ScoreMetricPoint[];
  onHoverTooltip: (tip: TooltipState | null) => void;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const gradId = React.useId();
  const barGradId = React.useId();

  if (metrics.length === 0) return null;

  const W = 420;
  const H = 136;
  const pl = 34;
  const pr = 26;
  const pt = 20;
  const pb = 24;
  const cw = W - pl - pr;
  const ch = H - pt - pb;

  const getX = (idx: number) =>
    metrics.length === 1 ? pl + cw / 2 : pl + (idx / (metrics.length - 1)) * cw;
  const getY = (val: number) => {
    const clamped = Math.max(0, Math.min(100, val));
    return pt + (1 - clamped / 100) * ch;
  };

  const points = metrics.map((m, idx) => {
    const hasScore = m.score != null && isNum(m.score);
    return {
      ...m,
      hasScore,
      x: getX(idx),
      y: hasScore ? getY(m.score as number) : getY(0),
      tier: getScoreTier(m.score),
    };
  });

  // Build connected smooth wave segments across consecutive points that have valid numeric scores
  const numericRuns: (typeof points)[] = [];
  let currentRun: typeof points = [];
  points.forEach((p) => {
    if (p.hasScore) {
      currentRun.push(p);
    } else if (currentRun.length > 0) {
      numericRuns.push(currentRun);
      currentRun = [];
    }
  });
  if (currentRun.length > 0) numericRuns.push(currentRun);

  const linePaths = numericRuns
    .filter((run) => run.length > 1)
    .map((run) => buildSmoothWavePath(run));

  const areaPaths = numericRuns
    .filter((run) => run.length > 1)
    .map((run) => {
      const lp = buildSmoothWavePath(run);
      return `${lp} L${run[run.length - 1].x.toFixed(1)} ${(pt + ch).toFixed(1)} L${run[0].x.toFixed(1)} ${(pt + ch).toFixed(1)} Z`;
    });

  // Generate audio-style waveform bars interpolated smoothly across metric scores
  const BAR_COUNT = 49;
  const barWidth = 3.2;
  const waveBars = Array.from({ length: BAR_COUNT }, (_, bIdx) => {
    const t = bIdx / (BAR_COUNT - 1);
    const x = pl + t * cw;
    const pos = points.length <= 1 ? 0 : t * (points.length - 1);
    const i0 = Math.floor(pos);
    const i1 = Math.min(points.length - 1, i0 + 1);
    const localT = pos - i0;

    const p0 = points[i0];
    const p1 = points[i1];
    const v0 = p0.hasScore ? (p0.score as number) : 0;
    const v1 = p1.hasScore ? (p1.score as number) : 0;
    const hasData = p0.hasScore || p1.hasScore;

    const mu = (1 - Math.cos(localT * Math.PI)) / 2;
    const baseVal = v0 * (1 - mu) + v1 * mu;
    const ripple =
      Math.sin(localT * Math.PI) *
      Math.sin(bIdx * 1.85) *
      Math.min(9, baseVal * 0.18);
    const barVal = hasData ? Math.max(0, Math.min(100, baseVal + ripple)) : 0;

    const nearestIdx = Math.round(pos);
    const nearestPoint = points[nearestIdx];
    const yTop = getY(barVal);
    const height = hasData && barVal > 0 ? Math.max(3, pt + ch - yTop) : 2;
    const y = pt + ch - height;

    return {
      bIdx,
      x: x - barWidth / 2,
      y,
      height,
      hasData,
      nearestIdx,
      color: nearestPoint?.hasScore ? nearestPoint.tier.underlineColor : "#94a3b8",
    };
  });

  const gridValues = [100, 50, 0];

  return (
    <div className="flex-1 min-w-0 w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto block select-none overflow-visible"
        onMouseLeave={() => {
          setHoverIdx(null);
          onHoverTooltip(null);
        }}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5B8267" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#5B8267" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id={barGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5B8267" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#5B8267" stopOpacity="0.25" />
          </linearGradient>
        </defs>

        {gridValues.map((gv) => {
          const gy = getY(gv);
          return (
            <g key={gv}>
              <line
                x1={pl}
                x2={W - pr}
                y1={gy}
                y2={gy}
                strokeDasharray={gv === 0 ? undefined : "3 3"}
                className="stroke-slate-200 dark:stroke-slate-800"
              />
              <text
                x={pl - 6}
                y={gy + 3}
                fontSize={9}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500 tabular-nums"
              >
                {gv}
              </text>
            </g>
          );
        })}

        {areaPaths.map((ap, i) => (
          <path key={`area-${i}`} d={ap} fill={`url(#${gradId})`} />
        ))}

        {/* Audio-style Waveform Bars */}
        {waveBars.map((bar) => {
          const isNearHovered = hoverIdx != null && bar.nearestIdx === hoverIdx;
          return (
            <rect
              key={`wb-${bar.bIdx}`}
              x={bar.x}
              y={bar.y}
              width={barWidth}
              height={bar.height}
              rx={1.6}
              fill={
                !bar.hasData
                  ? "#cbd5e1"
                  : isNearHovered
                    ? bar.color
                    : `url(#${barGradId})`
              }
              opacity={!bar.hasData ? 0.35 : isNearHovered ? 0.9 : 0.52}
              className="transition-all duration-150"
            />
          );
        })}

        {linePaths.map((lp, i) => (
          <path
            key={`line-${i}`}
            d={lp}
            fill="none"
            stroke="#5B8267"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}

        {points.map((p, idx) => {
          const isHovered = hoverIdx === idx;
          const labelY = p.hasScore && (p.score as number) > 86 ? p.y + 14 : p.y - 8;
          const tooltipBody = (
            <div className="space-y-0.5">
              <div className="font-bold">{p.label}</div>
              <div className="text-[11px] text-slate-300">
                {p.hasScore ? (
                  <>
                    Điểm: <strong className="text-white">{p.score}</strong> / 100
                  </>
                ) : (
                  <span>{p.emptyReason || `Chưa có điểm ${p.label} cho câu này`}</span>
                )}
              </div>
            </div>
          );

          return (
            <g key={p.key}>
              {isHovered && (
                <line
                  x1={p.x}
                  x2={p.x}
                  y1={pt}
                  y2={pt + ch}
                  stroke="#94a3b8"
                  strokeDasharray="2 2"
                />
              )}
              {p.hasScore ? (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isHovered ? 5.5 : 4}
                  fill={p.tier.underlineColor}
                  stroke="#ffffff"
                  strokeWidth={1.6}
                  className="transition-all"
                />
              ) : (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isHovered ? 5 : 3.8}
                  fill="#ffffff"
                  stroke="#94a3b8"
                  strokeWidth={1.5}
                  strokeDasharray="2 2"
                />
              )}
              <text
                x={p.x}
                y={labelY}
                fontSize={10}
                fontWeight="700"
                textAnchor="middle"
                fill={p.hasScore ? p.tier.underlineColor : "#94a3b8"}
                className="tabular-nums"
              >
                {p.hasScore ? p.score : "—"}
              </text>
              <text
                x={p.x}
                y={H - 6}
                fontSize={9.5}
                fontWeight={isHovered ? "700" : "500"}
                textAnchor="middle"
                className={
                  isHovered
                    ? "fill-slate-900 dark:fill-slate-100"
                    : p.hasScore
                      ? "fill-slate-500 dark:fill-slate-400"
                      : "fill-slate-400 dark:fill-slate-500"
                }
              >
                {p.label}
              </text>
              <circle
                cx={p.x}
                cy={p.y}
                r={18}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={(e) => {
                  setHoverIdx(idx);
                  onHoverTooltip({
                    x: e.clientX,
                    y: e.clientY,
                    content: tooltipBody,
                  });
                }}
                onMouseMove={(e) => {
                  onHoverTooltip({
                    x: e.clientX,
                    y: e.clientY,
                    content: tooltipBody,
                  });
                }}
                onMouseLeave={() => {
                  setHoverIdx(null);
                  onHoverTooltip(null);
                }}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function AzureAccuracyView({
  detail,
  onHoverTooltip,
}: {
  detail: AssessmentDetailDto;
  onHoverTooltip: (tip: TooltipState | null) => void;
}) {
  const [hoveredWordIdx, setHoveredWordIdx] = useState<number | null>(null);

  const parsed = useMemo(
    () => safeJsonParse<AzureAssessmentJson>(detail.accuracyAssessmentResponse),
    [detail.accuracyAssessmentResponse]
  );

  const nbest = parsed?.NBest?.[0];

  if (!parsed || !nbest) {
    return (
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {!parsed
          ? "Chưa có / không đọc được dữ liệu chi tiết Accuracy."
          : `Azure: ${parsed.RecognitionStatus || "Không có kết quả nhận diện giọng nói."}`}
      </p>
    );
  }

  const words = nbest.Words || [];

  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1.5 py-1">
      {words.map((word, idx) => {
        const isBad = Boolean(word.ErrorType && word.ErrorType !== "None");
        const tier = getScoreTier(word.AccuracyScore);
        const isHovered = hoveredWordIdx === idx;
        return (
          <span
            key={idx}
            onMouseEnter={() => setHoveredWordIdx(idx)}
            onMouseMove={(e) =>
              onHoverTooltip({
                x: e.clientX,
                y: e.clientY,
                content: renderWordTooltipContent(word),
              })
            }
            onMouseLeave={() => {
              setHoveredWordIdx(null);
              onHoverTooltip(null);
            }}
            style={{
              textDecorationLine: "underline",
              textDecorationColor: tier.underlineColor,
              textDecorationThickness: isHovered ? "3px" : "2px",
              textUnderlineOffset: "5px",
              textDecorationStyle: isBad ? "wavy" : "solid",
              backgroundColor: isHovered ? tier.hoverBgColor : "transparent",
            }}
            className={`inline-flex items-baseline px-1 py-0.5 rounded-md text-base sm:text-[17px] font-medium leading-relaxed cursor-help transition-colors ${tier.textClass}`}
          >
            {word.Word || "—"}
          </span>
        );
      })}
    </div>
  );
}

/* ===================== Pitch Contour + DTW SVG Chart ===================== */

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
    if (!isNum(x) || !isNum(y) || x < xMin || x > xMax) {
      pen = false;
      continue;
    }
    d += `${pen ? "L" : "M"}${xf(x).toFixed(1)} ${yf(y).toFixed(1)}`;
    pen = true;
  }
  return d;
}

function PitchContourChart({
  detail,
  onHoverTooltip,
}: {
  detail: AssessmentDetailDto;
  onHoverTooltip: (tip: TooltipState | null) => void;
}) {
  const [mode, setMode] = useState<PitchMode>("aligned");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const pitchData = useMemo(
    () => safeJsonParse<PitchAssessmentJson>(detail.pitchSimilarityAssessmentResponse),
    [detail.pitchSimilarityAssessmentResponse]
  );

  if (!pitchData || !pitchData.teacher || !pitchData.student) {
    return (
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Chưa có / không đọc được dữ liệu biểu đồ Pitch.
      </p>
    );
  }

  const Tc = pitchData.teacher;
  const St = pitchData.student;
  const Al = pitchData.aligned || {};

  const tN = Tc.pitch?.norm || [];
  const sN = St.pitch?.norm || [];
  const tT = Tc.pitch?.ts || [];
  const sT = St.pitch?.ts || [];

  const W = 680;
  const pl = 48;
  const pr = 12;
  const tb = Tc.begin_ts ?? 0;
  const te = Tc.end_ts ?? Tc.duration ?? 0;
  const sb = St.begin_ts ?? 0;
  const se = St.end_ts ?? St.duration ?? 0;

  const vals = [...tN, ...sN].filter(isNum);
  const lo = Math.min(...vals, -0.1) - 0.15;
  const hi = Math.max(...vals, 0.1) + 0.15;

  const BLUE = "#4f46e5";
  const PINK = "#db2777";

  const renderTicks = (x0: number, x1: number, xf: (t: number) => number, y: number) => {
    const step = x1 - x0 > 3 ? 1 : 0.5;
    const start = Math.ceil(x0 / step) * step;
    const ticks: number[] = [];
    for (let t = start; t <= x1 + 1e-6; t += step) {
      ticks.push(t);
    }
    return ticks.map((t, i) => (
      <g key={i}>
        <line
          x1={xf(t)}
          x2={xf(t)}
          y1={y}
          y2={y + 4}
          className="stroke-slate-400 dark:stroke-slate-500"
        />
        <text
          x={xf(t)}
          y={y + 14}
          fontSize={10}
          textAnchor="middle"
          className="fill-slate-500 dark:fill-slate-400"
        >
          {round2(t)}s
        </text>
      </g>
    ));
  };

  const renderPhonemeRow = (
    phs: PitchPhonemeDto[] | undefined,
    xmap: (t: number) => number | null,
    y: number,
    color: string
  ) =>
    (phs || []).map((p, idx) => {
      const a = xmap(p.start);
      const b = xmap(p.end);
      if (a == null || b == null || b <= a) return null;
      const w = b - a;
      return (
        <g key={idx}>
          <line x1={a} x2={a} y1={y - 9} y2={y + 3} stroke={color} opacity={0.5} />
          {w > 9 && (
            <text
              x={(a + b) / 2}
              y={y}
              fontSize={w > 16 ? 10 : 8}
              textAnchor="middle"
              fill={color}
            >
              {p.phoneme}
            </text>
          )}
        </g>
      );
    });

  let svgHeight = 260;
  let alignedX0 = 0;
  let alignedX1 = 1;
  let alignedXf: (t: number) => number = () => pl;
  let svgContent: React.ReactNode = null;

  if (mode === "aligned") {
    const ats = Al.teacher_ts || [];
    const asx = Al.student_ts || [];
    const tp = Al.teacher_pitch_norm || [];
    const sp = Al.student_pitch_norm || [];
    const N = Math.min(ats.length, asx.length, tp.length, sp.length);

    if (!N) {
      svgContent = null;
    } else {
      const x0 = Math.min(...ats.slice(0, N));
      const x1 = Math.max(...ats.slice(0, N));
      alignedX0 = x0;
      alignedX1 = x1;
      const top = 10;
      const ph = 170;
      const xf = (t: number) => pl + ((t - x0) / (x1 - x0 || 1)) * (W - pl - pr);
      alignedXf = xf;
      const yf = (v: number) => top + (1 - (v - lo) / (hi - lo)) * ph;

      // Difference polygons between voiced teacher & student curves
      const polygons: string[] = [];
      let run: number[] = [];
      const flush = () => {
        if (run.length > 1) {
          const forward = run.map((k) => `${xf(ats[k]).toFixed(1)},${yf(tp[k] as number).toFixed(1)}`);
          const backward = run
            .slice()
            .reverse()
            .map((k) => `${xf(ats[k]).toFixed(1)},${yf(sp[k] as number).toFixed(1)}`);
          polygons.push([...forward, ...backward].join(" "));
        }
        run = [];
      };
      for (let k = 0; k < N; k++) {
        if (isNum(tp[k]) && isNum(sp[k])) run.push(k);
        else flush();
      }
      flush();

      const stuMap = (t: number) => {
        let k = asx.findIndex((v, i) => i < N && v >= t - 1e-6);
        if (k < 0) k = N - 1;
        return xf(ats[k]);
      };
      const yP = top + ph + 30;

      const dts = Al.diff_ts || [];
      const dd = Al.diff || [];
      const mx = Math.max(0.1, ...dd.filter(isNum).map(Math.abs));
      const dTop = top + ph + 40;
      const dH = 60;
      svgHeight = dTop + dH + 8;
      const dy = (v: number) => dTop + dH / 2 - (v / mx) * (dH / 2 - 3);

      const cursorX =
        hoverIdx != null && ats[hoverIdx] != null ? xf(ats[hoverIdx]) : null;

      svgContent = (
        <>
          <rect
            x={pl}
            y={top}
            width={W - pl - pr}
            height={ph}
            fill="none"
            className="stroke-slate-200 dark:stroke-slate-700"
          />
          <line
            x1={xf(x0)}
            x2={xf(x1)}
            y1={yf(0)}
            y2={yf(0)}
            strokeDasharray="3 3"
            className="stroke-slate-200 dark:stroke-slate-700"
          />
          {polygons.map((pts, i) => (
            <polygon key={i} points={pts} fill="#ef4444" opacity={0.18} />
          ))}
          <path
            d={buildLinePath(ats.slice(0, N), tp, xf, yf, -1e9, 1e9)}
            fill="none"
            stroke={BLUE}
            strokeWidth={2.2}
          />
          <path
            d={buildLinePath(ats.slice(0, N), sp, xf, yf, -1e9, 1e9)}
            fill="none"
            stroke={PINK}
            strokeWidth={2.2}
          />
          {renderTicks(x0, x1, xf, top + ph)}

          <text x={pl - 4} y={yP} fontSize={9} textAnchor="end" fill={PINK}>
            người nói
          </text>
          {renderPhonemeRow(
            (St.phonemes || []).filter((p) => p.start >= sb - 0.02 && p.end <= se + 0.05),
            stuMap,
            yP,
            PINK
          )}

          {/* Deviation Sub-chart */}
          <rect
            x={pl}
            y={dTop}
            width={W - pl - pr}
            height={dH}
            fill="none"
            className="stroke-slate-200 dark:stroke-slate-700"
          />
          <line
            x1={pl}
            x2={W - pr}
            y1={dTop + dH / 2}
            y2={dTop + dH / 2}
            className="stroke-slate-200 dark:stroke-slate-700"
          />
          <path
            d={buildLinePath(dts, dd, xf, dy, -1e9, 1e9)}
            fill="none"
            stroke="#ef4444"
            strokeWidth={1.5}
          />
          <text
            x={pl + 4}
            y={dTop + 11}
            fontSize={10}
            className="fill-slate-500 dark:fill-slate-400"
          >
            lệch (gốc − người nói), ±{round2(mx)}
          </text>

          {cursorX != null && (
            <line
              x1={cursorX}
              x2={cursorX}
              y1={top}
              y2={dTop + dH}
              stroke="#64748b"
              strokeDasharray="3 3"
            />
          )}
        </>
      );
    }
  } else if (mode === "raw") {
    const x0 = -0.05;
    const x1 = Math.max(te - tb, se - sb) + 0.05;
    const top = 10;
    const ph = 190;
    const xf = (t: number) => pl + ((t - x0) / (x1 - x0 || 1)) * (W - pl - pr);
    const yf = (v: number) => top + (1 - (v - lo) / (hi - lo)) * ph;
    svgHeight = top + ph + 44;
    const yP = top + ph + 30;

    svgContent = (
      <>
        <rect
          x={pl}
          y={top}
          width={W - pl - pr}
          height={ph}
          fill="none"
          className="stroke-slate-200 dark:stroke-slate-700"
        />
        <line
          x1={xf(x0)}
          x2={xf(x1)}
          y1={yf(0)}
          y2={yf(0)}
          strokeDasharray="3 3"
          className="stroke-slate-200 dark:stroke-slate-700"
        />
        <path
          d={buildLinePath(
            tT.map((t) => t - tb),
            tN,
            xf,
            yf,
            x0,
            x1
          )}
          fill="none"
          stroke={BLUE}
          strokeWidth={2.2}
        />
        <path
          d={buildLinePath(
            sT.map((t) => t - sb),
            sN,
            xf,
            yf,
            x0,
            x1
          )}
          fill="none"
          stroke={PINK}
          strokeWidth={2.2}
        />
        {renderTicks(x0, x1, xf, top + ph)}
        <text x={pl - 4} y={yP} fontSize={9} textAnchor="end" fill={PINK}>
          người nói
        </text>
        {renderPhonemeRow(St.phonemes, (t) => xf(t - sb), yP, PINK)}
      </>
    );
  } else {
    // links mode
    const ats = Al.teacher_ts || [];
    const asx = Al.student_ts || [];
    const tp = Al.teacher_pitch_norm || [];
    const sp = Al.student_pitch_norm || [];
    const N = Math.min(ats.length, asx.length, tp.length, sp.length);
    const x0 = -0.05;
    const x1 = Math.max(te - tb, se - sb) + 0.05;
    const ph = 105;
    const t1 = 10;
    const t2 = t1 + ph + 32;
    const xf = (t: number) => pl + ((t - x0) / (x1 - x0 || 1)) * (W - pl - pr);
    const y1f = (v: number) => t1 + (1 - (v - lo) / (hi - lo)) * ph;
    const y2f = (v: number) => t2 + (1 - (v - lo) / (hi - lo)) * ph;
    svgHeight = t2 + ph + 34;

    const step = Math.max(1, Math.floor(N / 55));
    const linkLines: { x1: number; y1: number; x2: number; y2: number }[] = [];
    for (let k = 0; k < N; k += step) {
      if (!isNum(tp[k]) || !isNum(sp[k])) continue;
      linkLines.push({
        x1: xf(ats[k] - tb),
        y1: y1f(tp[k] as number),
        x2: xf(asx[k] - sb),
        y2: y2f(sp[k] as number),
      });
    }

    svgContent = (
      <>
        <rect
          x={pl}
          y={t1}
          width={W - pl - pr}
          height={ph}
          fill="none"
          className="stroke-slate-200 dark:stroke-slate-700"
        />
        <rect
          x={pl}
          y={t2}
          width={W - pl - pr}
          height={ph}
          fill="none"
          className="stroke-slate-200 dark:stroke-slate-700"
        />
        {linkLines.map((ln, idx) => (
          <line
            key={idx}
            x1={ln.x1}
            y1={ln.y1}
            x2={ln.x2}
            y2={ln.y2}
            stroke="#94a3b8"
            strokeWidth={0.8}
            opacity={0.75}
          />
        ))}
        <path
          d={buildLinePath(
            tT.map((t) => t - tb),
            tN,
            xf,
            y1f,
            x0,
            x1
          )}
          fill="none"
          stroke={BLUE}
          strokeWidth={2.2}
        />
        <path
          d={buildLinePath(
            sT.map((t) => t - sb),
            sN,
            xf,
            y2f,
            x0,
            x1
          )}
          fill="none"
          stroke={PINK}
          strokeWidth={2.2}
        />
        {renderPhonemeRow(St.phonemes, (t) => xf(t - sb), t2 + ph + 13, PINK)}
        {renderTicks(x0, x1, xf, t2 + ph + 16)}
        <text x={pl - 4} y={t1 + 12} fontSize={9} textAnchor="end" fill={BLUE}>
          gốc
        </text>
        <text x={pl - 4} y={t2 + 12} fontSize={9} textAnchor="end" fill={PINK}>
          người nói
        </text>
      </>
    );
  }

  const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (mode !== "aligned") return;
    const ats = Al.teacher_ts || [];
    if (!ats.length || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const xv = ((e.clientX - rect.left) / rect.width) * W;
    if (xv < pl || xv > W - pr) {
      setHoverIdx(null);
      onHoverTooltip(null);
      return;
    }

    const t = alignedX0 + ((xv - pl) / (W - pl - pr)) * (alignedX1 - alignedX0);
    let bestIdx = 0;
    let bestDiff = 1e9;
    for (let i = 0; i < ats.length; i++) {
      const diff = Math.abs(ats[i] - t);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    }
    setHoverIdx(bestIdx);

    const tpVal = Al.teacher_pitch_norm?.[bestIdx];
    const spVal = Al.student_pitch_norm?.[bestIdx];
    const tTime = ats[bestIdx];
    const sTime = Al.student_ts?.[bestIdx];
    const findPh = (arr: PitchPhonemeDto[] | undefined, time: number | undefined) =>
      time == null ? undefined : (arr || []).find((p) => time >= p.start && time < p.end)?.phoneme;

    const tPh = findPh(Tc.phonemes, tTime);
    const sPh = findPh(St.phonemes, sTime);

    onHoverTooltip({
      x: e.clientX,
      y: e.clientY,
      content: (
        <div className="space-y-1">
          <div className="font-bold">Căn DTW</div>
          <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-[11px]">
            <span className="text-slate-400">Thời gian gốc:</span>
            <span>
              {round2(tTime)}s {tPh ? `(${tPh})` : ""}
            </span>
            <span className="text-slate-400">Thời gian người nói:</span>
            <span>
              {isNum(sTime) ? `${round2(sTime)}s` : "—"} {sPh ? `(${sPh})` : ""}
            </span>
            <span className="text-slate-400">Cao độ gốc:</span>
            <span>{isNum(tpVal) ? round2(tpVal) : "— (vô thanh)"}</span>
            <span className="text-slate-400">Cao độ người nói:</span>
            <span>{isNum(spVal) ? round2(spVal) : "— (vô thanh)"}</span>
            {isNum(tpVal) && isNum(spVal) && (
              <>
                <span className="text-slate-400">Lệch:</span>
                <span>{round2(tpVal - spVal)}</span>
              </>
            )}
          </div>
        </div>
      ),
    });
  };

  // Silence unused lint on alignedXf when only aligned mode writes it
  void alignedXf;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3 text-[11px] text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-3.5 h-1 rounded bg-[#4f46e5]" />
            <span>Âm thanh gốc</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-3.5 h-1 rounded bg-[#db2777]" />
            <span>Người nói</span>
          </span>
        </div>

        <select
          value={mode}
          onChange={(e) => {
            setMode(e.target.value as PitchMode);
            setHoverIdx(null);
            onHoverTooltip(null);
          }}
          className="px-2.5 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#5B8267]"
        >
          <option value="aligned">Căn DTW – chồng đường cao độ</option>
          <option value="links">Đường nối DTW</option>
          <option value="raw">Đường cao độ thô theo thời gian</option>
        </select>
      </div>

      {svgContent ? (
        <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 p-2 overflow-hidden">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${svgHeight}`}
            className="w-full h-auto block select-none"
            onMouseMove={handleSvgMouseMove}
            onMouseLeave={() => {
              setHoverIdx(null);
              onHoverTooltip(null);
            }}
          >
            {svgContent}
          </svg>
        </div>
      ) : (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Không có dữ liệu căn chỉnh DTW cho biểu đồ này.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
        <span>
          Độ giống cao độ:{" "}
          <strong className="text-slate-800 dark:text-slate-200">
            {(() => {
              const p = resolvePitchScore(detail, pitchData);
              return p != null ? round1(p) : "—";
            })()}
          </strong>
        </span>
        <span>·</span>
        <span>
          Khoảng cách TB sau DTW:{" "}
          <strong className="text-slate-800 dark:text-slate-200">
            {isNum(pitchData.mean_distance) ? round2(pitchData.mean_distance) : "—"}
          </strong>{" "}
          (cao độ chuẩn hoá)
        </span>
        <span>·</span>
        <span>
          Thời lượng: gốc {round2(Tc.duration || 0)}s / người nói {round2(St.duration || 0)}s
        </span>
      </div>
    </div>
  );
}

export type AssessmentPhaseKind =
  | "after_curator"
  | "before_ai"
  | "curator_only"
  | "ai_only";

export function AssessmentDetailCard({
  ad,
  onHoverTooltip,
  assessmentPhase,
  createdAt,
  previousTotalScore,
  entries,
  activeEntryIndex = 0,
  onSelectEntryIndex,
}: {
  ad: AssessmentDetailDto;
  onHoverTooltip?: (tip: TooltipState | null) => void;
  assessmentPhase?: AssessmentPhaseKind;
  createdAt?: string | null;
  previousTotalScore?: number | null;
  entries?: LineAssessmentEntry[];
  activeEntryIndex?: number;
  onSelectEntryIndex?: (idx: number) => void;
}) {
  const [localTooltip, setLocalTooltip] = useState<TooltipState | null>(null);
  const [isAccuracyExpanded, setIsAccuracyExpanded] = useState<boolean>(false);
  const handleHoverTooltip = onHoverTooltip ?? setLocalTooltip;
  const passAccuracyScore = useShadowingPassAccuracyScore();

  useEffect(() => {
    setIsAccuracyExpanded(false);
  }, [ad.id]);

  const displayScores = useMemo(
    () => getAssessmentDisplayScores(ad, passAccuracyScore),
    [ad, passAccuracyScore]
  );
  const totalScore = displayScores.totalScore;
  const { metrics } = useMemo(
    () => extractAssessmentMetricPoints(ad, passAccuracyScore),
    [ad, passAccuracyScore]
  );
  const accuracySubMetrics = useMemo(
    () =>
      metrics.filter(
        (m) =>
          m.key === "fluency" ||
          m.key === "completeness" ||
          m.key === "pronunciation"
      ),
    [metrics]
  );

  const isCuratorCard =
    assessmentPhase === "after_curator" || assessmentPhase === "curator_only";
  const isBeforeCard = assessmentPhase === "before_ai";
  const hasMultipleEntries = Boolean(entries && entries.length > 1 && onSelectEntryIndex);
  const curatorScore = useMemo(() => {
    const cur = entries?.find((e) => e.isCurator);
    return cur ? getDetailTotalScore(cur.ad, passAccuracyScore) : null;
  }, [entries, passAccuracyScore]);
  const beforeScore = useMemo(() => {
    const prev = entries?.find((e) => !e.isCurator);
    return prev ? getDetailTotalScore(prev.ad, passAccuracyScore) : previousTotalScore ?? null;
  }, [entries, previousTotalScore, passAccuracyScore]);

  const displayAfterScore = isCuratorCard ? totalScore : curatorScore;
  const hasDelta = isNum(displayAfterScore) && isNum(beforeScore);
  const scoreDelta = hasDelta
    ? round1((displayAfterScore as number) - (beforeScore as number))
    : null;

  return (
    <div
      className={`rounded-xl p-3 space-y-3 transition-all ${isCuratorCard
        ? "border-2 border-[#5B8267]/60 dark:border-[#78A885]/60 bg-[#5B8267]/[0.05] dark:bg-[#5B8267]/[0.10] shadow-sm ring-1 ring-[#5B8267]/20"
        : isBeforeCard
          ? "border border-amber-500/45 dark:border-amber-500/35 bg-amber-500/[0.04] dark:bg-slate-950/40"
          : "border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30"
        }`}
    >
      {!onHoverTooltip && <FloatingTooltipPortal tooltip={localTooltip} />}

      {(assessmentPhase || hasMultipleEntries) && (
        <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-800/80">
          <div className="flex items-center gap-1.5 flex-wrap">
            {hasMultipleEntries && entries && onSelectEntryIndex ? (
              entries.map((entry, idx) => {
                const isActive = idx === activeEntryIndex;
                const label = entry.isCurator
                  ? "Sau chấm · Curator đánh giá"
                  : "Trước chấm · Đánh giá ban đầu";
                return (
                  <button
                    key={entry.ad.id}
                    type="button"
                    onClick={() => onSelectEntryIndex(idx)}
                    aria-pressed={isActive}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer border ${entry.isCurator
                      ? isActive
                        ? "bg-[#5B8267] text-white border-[#5B8267] shadow-2xs"
                        : "bg-[#5B8267]/10 text-[#5B8267] dark:text-[#78A885] border-[#5B8267]/30 hover:bg-[#5B8267]/20"
                      : isActive
                        ? "bg-amber-500 text-slate-950 border-amber-500 shadow-2xs"
                        : "bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/30 hover:bg-amber-500/20"
                      }`}
                  >
                    {entry.isCurator ? (
                      <Award className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Sparkles className="w-3 h-3 shrink-0" />
                    )}
                    <span>{label}</span>
                  </button>
                );
              })
            ) : isCuratorCard ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#5B8267] text-white shadow-2xs">
                <Award className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {assessmentPhase === "after_curator"
                    ? "Sau chấm · Curator đánh giá"
                    : "Curator đánh giá"}
                </span>
              </span>
            ) : isBeforeCard ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/35">
                <Sparkles className="w-3 h-3 shrink-0" />
                <span>Trước chấm · Đánh giá ban đầu</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                <Sparkles className="w-3 h-3 shrink-0 text-[#5B8267]" />
                <span>Đánh giá ban đầu</span>
              </span>
            )}

            {hasDelta && scoreDelta !== null && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border tabular-nums ${scoreDelta > 0
                  ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                  : scoreDelta < 0
                    ? "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300/60 dark:border-slate-700"
                  }`}
              >
                <span>
                  Trước {beforeScore} → Sau {displayAfterScore}
                </span>
                <span>
                  ({scoreDelta > 0 ? `+${scoreDelta}` : scoreDelta})
                </span>
              </span>
            )}
          </div>

          {createdAt && (
            <span className="text-[10.5px] text-slate-500 dark:text-slate-400 ml-auto shrink-0">
              {formatDateTime(createdAt)}
            </span>
          )}
        </div>
      )}
      {/* Circle Graph (Điểm tổng) + Accuracy & Pitch (kèm Xem thêm thành phần Accuracy) */}
      {(isNum(totalScore) || metrics.length > 0) && (
        <div className="rounded-xl border border-slate-200/70 dark:border-slate-800 bg-white/80 dark:bg-slate-900/50 p-3 space-y-3">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            {isNum(totalScore) && <ScoreCircleGraph score={totalScore} />}

            <div className="flex-1 min-w-0 w-full space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Điểm thành phần chính
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* Độ chính xác (Accuracy) + nút Xem thêm thành phần */}
                {(() => {
                  const accVal = displayScores.accuracyScore;
                  const accTier = getScoreTier(accVal);
                  return (
                    <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 p-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                          Độ chính xác
                        </span>
                        {accuracySubMetrics.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setIsAccuracyExpanded((v) => !v)}
                            aria-expanded={isAccuracyExpanded}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#5B8267]/12 hover:bg-[#5B8267]/20 text-[#5B8267] dark:text-[#78A885] transition-colors cursor-pointer"
                          >
                            <span>{isAccuracyExpanded ? "Thu gọn" : "Xem thêm"}</span>
                            {isAccuracyExpanded ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                          </button>
                        )}
                      </div>

                      <div className="flex items-baseline gap-1">
                        <span className={`text-xl font-extrabold tabular-nums ${accTier.textClass}`}>
                          {isNum(accVal) ? accVal : "—"}
                        </span>
                        {isNum(accVal) && (
                          <span className="text-[11px] text-slate-400 dark:text-slate-500">/ 100</span>
                        )}
                      </div>

                      <div className="w-full h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${isNum(accVal) ? Math.max(0, Math.min(100, accVal)) : 0}%`,
                            backgroundColor: accTier.underlineColor,
                          }}
                        />
                      </div>
                    </div>
                  );
                })()}

                {/* Cao độ (Pitch) */}
                {(() => {
                  const pitchVal = displayScores.pitchScore;
                  const pitchTier = getScoreTier(pitchVal);
                  const isBelowThreshold =
                    isNum(displayScores.accuracyScore) && !displayScores.isPitchThresholdMet;
                  return (
                    <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 p-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                          Cao độ
                        </span>
                        {isBelowThreshold && (
                          <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400">
                            &lt; {passAccuracyScore}%
                          </span>
                        )}
                      </div>

                      {isNum(pitchVal) ? (
                        <div className="flex items-baseline gap-1">
                          <span className={`text-xl font-extrabold tabular-nums ${pitchTier.textClass}`}>
                            {pitchVal}
                          </span>
                          <span className="text-[11px] text-slate-400 dark:text-slate-500">/ 100</span>
                        </div>
                      ) : (
                        <div className="text-xs font-medium text-slate-400 dark:text-slate-500 py-1">
                          {isBelowThreshold ? "Chưa đánh giá cao độ" : "—"}
                        </div>
                      )}

                      <div className="w-full h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${isNum(pitchVal) ? Math.max(0, Math.min(100, pitchVal)) : 0}%`,
                            backgroundColor: pitchTier.underlineColor,
                          }}
                        />
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>

          {/* Biểu đồ điểm thành phần (chỉ sổ ra khi bấm Xem thêm ở Độ chính xác) */}
          {isAccuracyExpanded && accuracySubMetrics.length > 0 && metrics.length > 0 && (
            <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-800 space-y-1 animate-in fade-in duration-150">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Biểu đồ điểm thành phần
              </div>
              <MetricsLineGraph metrics={metrics} onHoverTooltip={handleHoverTooltip} />
            </div>
          )}
        </div>
      )}

      {ad.feedback && (
        <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
          {ad.feedback}
        </p>
      )}

      {/* Word-level Accuracy Breakdown */}
      <div className="pt-1 border-t border-slate-200/70 dark:border-slate-800 space-y-1.5">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Độ chính xác theo từng chữ
        </div>
        <AzureAccuracyView detail={ad} onHoverTooltip={handleHoverTooltip} />
      </div>

      {/* Pitch Contour DTW Chart */}
      <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 space-y-1.5">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <Activity className="w-3.5 h-3.5 text-[#5B8267]" />
          <span>Đường cao độ (căn DTW)</span>
        </div>
        {isNum(displayScores.accuracyScore) && !displayScores.isPitchThresholdMet ? (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="font-semibold">Chưa đánh giá cao độ cho câu này</div>
              <p className="text-[11px] opacity-90">
                Độ chính xác hiện tại ({displayScores.accuracyScore}%) chưa đạt ngưỡng tối thiểu {passAccuracyScore}% để đánh giá cao độ.
              </p>
            </div>
          </div>
        ) : (
          <PitchContourChart detail={ad} onHoverTooltip={handleHoverTooltip} />
        )}
      </div>
    </div>
  );
}

/**
 * Hiển thị 1 thẻ đánh giá tại một thời điểm (luôn ưu tiên Curator ở vị trí đầu tiên),
 * cho phép chuyển qua lại giữa "Sau chấm · Curator" và "Trước chấm · Đánh giá ban đầu" bằng nút mũi tên hoặc badge trên cùng 1 hàng.
 */
function AssessmentDetailSwitcher({
  entries,
  onHoverTooltip,
  resetKey,
}: {
  entries: LineAssessmentEntry[];
  onHoverTooltip: (tip: TooltipState | null) => void;
  resetKey?: string | null;
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
  }, [resetKey, entries.length]);

  const safeIndex = activeIndex >= 0 && activeIndex < entries.length ? activeIndex : 0;
  const activeEntry = entries[safeIndex];
  if (!activeEntry) return null;

  const hasCurator = entries.some((e) => e.isCurator);
  const beforeEntry = entries.find((e) => !e.isCurator) || null;
  const beforeScore = beforeEntry ? getDetailTotalScore(beforeEntry.ad) : null;

  const phase: AssessmentPhaseKind = activeEntry.isCurator
    ? beforeEntry
      ? "after_curator"
      : "curator_only"
    : hasCurator
      ? "before_ai"
      : "ai_only";

  return (
    <AssessmentDetailCard
      ad={activeEntry.ad}
      onHoverTooltip={onHoverTooltip}
      assessmentPhase={phase}
      createdAt={activeEntry.createdAt}
      previousTotalScore={activeEntry.isCurator ? beforeScore : null}
      entries={entries}
      activeEntryIndex={safeIndex}
      onSelectEntryIndex={setActiveIndex}
    />
  );
}

/* ===================== Main RoomAssessments Component ===================== */

export interface RoomAssessmentsProps {
  sessionId: string;
  isVisible: boolean;
  members: ShadowingSessionMemberDto[];
  roles?: SessionRoleDto[];
  roleLines: ShadowingRoleLineDto[];
  progressMap: Map<string, SessionProgressLineDto>;
  myMember?: ShadowingSessionMemberDto;
  myAttempt: AttemptSummaryDto | null;
  allAttempts: AttemptSummaryDto[];
  currentUserId: string | null;
  onPlayAudioUrl: (url: string, who: string, text?: string | null) => void;
  onPlayOriginalLine: (line: ShadowingRoleLineDto) => void;
}

export function RoomAssessments({
  sessionId,
  isVisible,
  members,
  roles = [],
  roleLines,
  progressMap,
  myMember,
  myAttempt,
  allAttempts,
  currentUserId,
  onPlayAudioUrl,
  onPlayOriginalLine,
}: RoomAssessmentsProps) {
  const passAccuracyScore = useShadowingPassAccuracyScore();
  const [selectedMemberId, setSelectedMemberId] = useState<string>("");
  const [assessmentData, setAssessmentData] = useState<AttemptWithAssessmentsDto | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [onlyOwnRoleLines, setOnlyOwnRoleLines] = useState<boolean>(true);
  const [selectedDetailId, setSelectedDetailId] = useState<string | null>(null);

  const loadedKeyRef = useRef<string | null>(null);

  // Build map from member.id -> attemptId using both progressMap and allAttempts
  const memberAttemptMap = useMemo(() => {
    const map = new Map<string, string>();

    const resolveMemberId = (candidateId?: string | null) => {
      if (!candidateId) return null;
      const found = members.find(
        (m) => isSameId(m.id, candidateId) || isSameId(m.user?.id, candidateId)
      );
      return found ? found.id : candidateId;
    };

    allAttempts.forEach((att) => {
      const mid = resolveMemberId(att.memberId);
      if (mid && att.id) map.set(mid, att.id);
    });

    progressMap.forEach((prog) => {
      if (prog.memberId && prog.attemptId) {
        const mid = resolveMemberId(prog.memberId);
        if (mid && !map.has(mid)) {
          map.set(mid, prog.attemptId);
        }
      }
    });

    if (myMember?.id && myAttempt?.id) {
      map.set(myMember.id, myAttempt.id);
    }

    return map;
  }, [members, allAttempts, progressMap, myMember?.id, myAttempt?.id]);

  // Selectable members (any member with an attemptId or current user)
  const selectableMembers = useMemo(() => {
    return members.filter(
      (m) =>
        memberAttemptMap.has(m.id) ||
        (myMember?.id && isSameId(m.id, myMember.id)) ||
        isSameId(m.user?.id, currentUserId)
    );
  }, [members, memberAttemptMap, myMember?.id, currentUserId]);

  // Initialize or keep valid selectedMemberId
  useEffect(() => {
    if (!selectableMembers.length) return;
    const stillValid = selectableMembers.some((m) => isSameId(m.id, selectedMemberId));
    if (!stillValid) {
      const preferred =
        (myMember?.id && selectableMembers.find((m) => isSameId(m.id, myMember.id))?.id) ||
        selectableMembers[0]?.id ||
        "";
      setSelectedMemberId(preferred);
    }
  }, [selectableMembers, selectedMemberId, myMember?.id]);

  const activeMember = useMemo(
    () => members.find((m) => isSameId(m.id, selectedMemberId)) || myMember,
    [members, selectedMemberId, myMember]
  );

  const isMine = useMemo(() => {
    if (!activeMember) return true;
    return Boolean(
      (myMember?.id && isSameId(activeMember.id, myMember.id)) ||
      isSameId(activeMember.user?.id, currentUserId)
    );
  }, [activeMember, myMember?.id, currentUserId]);

  const resolvedAttemptId = useMemo(() => {
    if (selectedMemberId && memberAttemptMap.has(selectedMemberId)) {
      return memberAttemptMap.get(selectedMemberId) || null;
    }
    return isMine ? myAttempt?.id || null : null;
  }, [selectedMemberId, memberAttemptMap, isMine, myAttempt?.id]);

  const fetchAssessments = useCallback(
    async (
      targetMemberId: string,
      targetUserId: string | null | undefined,
      targetAttemptId: string,
      mine: boolean
    ) => {
      if (!sessionId || !targetAttemptId) return;
      try {
        setLoading(true);
        setError(null);

        const candidateMemberIds: (string | undefined)[] = mine
          ? [undefined]
          : Array.from(
            new Set(
              [targetMemberId, targetUserId].filter(
                (id): id is string => Boolean(id)
              )
            )
          );

        let effectiveMemberId: string | undefined = candidateMemberIds[0];
        let firstPageRes: AttemptWithAssessmentsDto | null = null;
        let lastErr: unknown = null;

        for (let i = 0; i < candidateMemberIds.length; i++) {
          const candidateId = candidateMemberIds[i];
          try {
            firstPageRes = await shadowingAttemptApi.getShadowingAttemptAssessments(
              sessionId,
              targetAttemptId,
              {
                pageNumber: 1,
                pageSize: 100,
                ...(candidateId ? { memberId: candidateId } : {}),
              }
            );
            effectiveMemberId = candidateId;
            lastErr = null;
            break;
          } catch (err: unknown) {
            lastErr = err;
            const status = (err as { response?: { status?: number } })?.response?.status;
            const canRetry =
              !mine &&
              i < candidateMemberIds.length - 1 &&
              (status === 400 || status === 403 || status === 404);
            if (!canRetry) {
              throw err;
            }
          }
        }

        if (!firstPageRes) {
          throw lastErr || new Error("Không thể tải kết quả đánh giá phát âm lúc này.");
        }

        let combined: AttemptWithAssessmentsDto = firstPageRes;
        let allItems: NonNullable<
          NonNullable<AttemptWithAssessmentsDto["details"]>["items"]
        > = [...(firstPageRes.details?.items || [])];

        let page = 2;
        let hasNext = Boolean(firstPageRes.details?.hasNextPage);
        while (hasNext && page <= 30) {
          const res = await shadowingAttemptApi.getShadowingAttemptAssessments(
            sessionId,
            targetAttemptId,
            {
              pageNumber: page,
              pageSize: 100,
              ...(effectiveMemberId ? { memberId: effectiveMemberId } : {}),
            }
          );

          if (res.details?.items?.length) {
            allItems = [...allItems, ...res.details.items];
          }

          hasNext = Boolean(res.details?.hasNextPage);
          page++;
        }

        if (combined.details) {
          combined = {
            ...combined,
            details: {
              ...combined.details,
              items: allItems,
            },
          };
        }

        setAssessmentData(combined);
        loadedKeyRef.current = `${targetMemberId}:${targetAttemptId}:${mine ? myAttempt?.status || "" : ""}`;
      } catch (err: unknown) {
        setError(
          getApiErrorMessage(err, "Không thể tải kết quả đánh giá phát âm lúc này.")
        );
      } finally {
        setLoading(false);
      }
    },
    [sessionId, myAttempt?.status]
  );

  // Trigger single initial fetch when all dialogue lines complete (NO polling!)
  useEffect(() => {
    if (!isVisible || !selectedMemberId || !resolvedAttemptId) return;
    const targetKey = `${selectedMemberId}:${resolvedAttemptId}:${isMine ? myAttempt?.status || "" : ""}`;
    if (loadedKeyRef.current === targetKey) return;
    loadedKeyRef.current = targetKey;
    fetchAssessments(
      selectedMemberId,
      activeMember?.user?.id,
      resolvedAttemptId,
      isMine
    );
  }, [
    isVisible,
    selectedMemberId,
    activeMember?.user?.id,
    resolvedAttemptId,
    isMine,
    myAttempt?.status,
    fetchAssessments,
  ]);

  const sortedDetails = useMemo(() => {
    const items = [...(assessmentData?.details?.items || [])];
    const orderIndex = (roleLineId: string) => {
      const idx = roleLines.findIndex((l) => isSameId(l.id, roleLineId));
      return idx < 0 ? 9999 : idx;
    };
    return items.sort((a, b) => orderIndex(a.roleLineId) - orderIndex(b.roleLineId));
  }, [assessmentData?.details?.items, roleLines]);

  const activeRoleId =
    activeMember?.shadowingRoleId ||
    activeMember?.role?.id ||
    assessmentData?.attempt?.roleId ||
    null;

  const activeRoleName =
    activeMember?.role?.speakerName ||
    roles.find((r) => isSameId(r.id, activeRoleId))?.speakerName ||
    null;

  const roleFilteredDetails = useMemo(() => {
    if (!activeRoleId) return sortedDetails;
    return sortedDetails.filter((item) => {
      const line = roleLines.find((l) => isSameId(l.id, item.roleLineId));
      return !line?.shadowingRoleId || isSameId(line.shadowingRoleId, activeRoleId);
    });
  }, [sortedDetails, roleLines, activeRoleId]);

  const canToggleAllLines =
    Boolean(activeRoleId) &&
    roleFilteredDetails.length > 0 &&
    roleFilteredDetails.length < sortedDetails.length;

  const displayedDetails =
    onlyOwnRoleLines && activeRoleId && roleFilteredDetails.length > 0
      ? roleFilteredDetails
      : sortedDetails;

  const activeDetailIndex = selectedDetailId
    ? displayedDetails.findIndex((d) => isSameId(d.id, selectedDetailId))
    : -1;
  const activeDetailItem =
    activeDetailIndex >= 0 ? displayedDetails[activeDetailIndex] : null;

  if (!isVisible) return null;

  const assessments = sortAssessmentsCuratorFirst(assessmentData?.assessments);
  const isAllDetailsSkipped =
    sortedDetails.length > 0 &&
    sortedDetails.every((d) => Boolean(d.isSkipped)) &&
    (assessmentData?.missingLines?.length ?? 0) === 0;
  const attemptStatus =
    isAllDetailsSkipped && assessments.length === 0
      ? "Cancelled"
      : assessmentData?.attempt?.status || (isMine ? myAttempt?.status : undefined);
  const statusBadge = getAttemptStatusBadge(attemptStatus);
  const hasCuratorAssessment = assessments.some((a) => isCuratorAssessmentType(a.type));
  const beforeAiOverallAsm = assessments.find((a) => !isCuratorAssessmentType(a.type)) || null;

  const missingLines = assessmentData?.missingLines || [];
  const activeMemberName = activeMember?.user?.fullName || "Thành viên";

  const getMatchingEntries = (attemptDetailId: string): LineAssessmentEntry[] => {
    return resolveLineAssessmentEntries(assessments, attemptDetailId);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
      <FloatingTooltipPortal tooltip={tooltip} />

      {/* Header + Member Filter + Manual Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="w-8 h-8 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-[#78A885] flex items-center justify-center flex-none">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Đánh giá phát âm
              </h2>
              {resolvedAttemptId && attemptStatus && (
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusBadge.className}`}
                >
                  {statusBadge.label}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Phân tích phát âm chi tiết theo từng từ, âm vị và đường cao độ DTW
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {selectableMembers.length > 0 && (
            <select
              value={selectedMemberId}
              onChange={(e) => {
                loadedKeyRef.current = null;
                setAssessmentData(null);
                setError(null);
                setSelectedDetailId(null);
                setOnlyOwnRoleLines(true);
                setSelectedMemberId(e.target.value);
              }}
              aria-label="Chọn thành viên để xem đánh giá"
              className="px-3 py-1.5 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#5B8267]"
            >
              {selectableMembers.map((m) => {
                const me =
                  (myMember?.id && isSameId(m.id, myMember.id)) ||
                  isSameId(m.user?.id, currentUserId);
                return (
                  <option key={m.id} value={m.id}>
                    {m.user?.fullName || m.role?.speakerName || m.id}
                    {me ? " (Bạn)" : ""}
                  </option>
                );
              })}
            </select>
          )}

          <button
            type="button"
            disabled={loading || !resolvedAttemptId}
            onClick={() => {
              if (!selectedMemberId || !resolvedAttemptId) return;
              setSelectedDetailId(null);
              fetchAssessments(
                selectedMemberId,
                activeMember?.user?.id,
                resolvedAttemptId,
                isMine
              );
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>{loading ? "Đang tải..." : "Tải đánh giá"}</span>
          </button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/20 px-3.5 py-2.5 flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300">
          <AlertCircle className="w-4 h-4 flex-none mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* No Attempt Yet */}
      {!resolvedAttemptId && !loading && (
        <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
          Chưa tìm thấy lượt luyện tập (attempt) của thành viên này để xem đánh giá.
        </div>
      )}

      {/* Loading First Fetch */}
      {loading && !assessmentData && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
          Đang tải dữ liệu đánh giá phát âm và biểu đồ cao độ...
        </div>
      )}

      {/* Loaded Assessment Data */}
      {assessmentData && (
        <div className="space-y-4">
          {/* Overall Assessment Summaries */}
          {assessments.length === 0 ? (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 px-4 py-3 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
              <Info className="w-4 h-4 text-amber-500 flex-none mt-0.5" />
              <span>
                {normalizeState(attemptStatus) === "Cancelled"
                  ? "Lượt luyện tập này đã bị huỷ nên không có kết quả đánh giá."
                  : "Chưa có kết quả đánh giá. Hãy bấm nút “Tải đánh giá” để cập nhật kết quả mới nhất."}
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {assessments.map((asm) => {
                const isCurator = isCuratorAssessmentType(asm.type);
                const isBeforeAi = !isCurator && hasCuratorAssessment;
                const prevOverall =
                  isCurator && beforeAiOverallAsm && isNum(beforeAiOverallAsm.overallScore)
                    ? round1(beforeAiOverallAsm.overallScore)
                    : null;
                const curOverall = isNum(asm.overallScore) ? round1(asm.overallScore) : null;
                const overallDelta =
                  prevOverall !== null && curOverall !== null
                    ? round1(curOverall - prevOverall)
                    : null;

                return (
                  <div
                    key={asm.id}
                    className={`rounded-xl p-3.5 sm:p-4 space-y-2.5 transition-all ${isCurator
                      ? "border-2 border-[#5B8267]/60 dark:border-[#78A885]/60 bg-[#5B8267]/[0.05] dark:bg-[#5B8267]/[0.10] shadow-sm ring-1 ring-[#5B8267]/20"
                      : isBeforeAi
                        ? "border border-amber-500/40 dark:border-amber-500/30 bg-amber-500/[0.03] dark:bg-slate-800/30"
                        : "border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40"
                      }`}
                  >
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        {isNum(asm.overallScore) && (
                          <div
                            style={getScoreBadgeStyle(asm.overallScore)}
                            className="inline-flex items-center gap-2 px-3 py-1 rounded-xl border text-slate-900 dark:text-slate-100"
                          >
                            <Award className="w-4 h-4 shrink-0" />
                            <span className="text-[11px] font-semibold uppercase tracking-wide opacity-80">
                              Điểm tổng quan
                            </span>
                            <span className="text-base font-extrabold leading-none">
                              {round1(asm.overallScore)}
                            </span>
                            <span className="text-[11px] font-medium opacity-75">/ 100</span>
                          </div>
                        )}

                        {isCurator ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#5B8267] text-white shadow-2xs">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>
                              {beforeAiOverallAsm
                                ? "Sau chấm · Curator đánh giá"
                                : "Curator đánh giá"}
                            </span>
                          </span>
                        ) : isBeforeAi ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/35">
                            <Sparkles className="w-3 h-3" />
                            <span>Trước chấm · Đánh giá ban đầu</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#78A885]">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{getAssessmentTypeLabel(asm.type)}</span>
                          </span>
                        )}

                        {overallDelta !== null && prevOverall !== null && curOverall !== null && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border tabular-nums ${overallDelta > 0
                              ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                              : overallDelta < 0
                                ? "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300/60 dark:border-slate-700"
                              }`}
                          >
                            <span>
                              Trước {prevOverall} → Sau {curOverall}
                            </span>
                            <span>
                              ({overallDelta > 0 ? `+${overallDelta}` : overallDelta})
                            </span>
                          </span>
                        )}
                      </div>

                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {formatDateTime(asm.createdAt)}
                      </span>
                    </div>

                    {asm.overallFeedback && (
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                        {asm.overallFeedback}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Step-by-Step Line Summary List OR Selected AssessmentDetail */}
          {displayedDetails.length > 0 && (
            activeDetailItem ? (
              (() => {
                const line = roleLines.find((l) => isSameId(l.id, activeDetailItem.roleLineId));
                const lineIndex = line ? roleLines.indexOf(line) + 1 : 0;
                const matchingEntries = getMatchingEntries(activeDetailItem.id);
                const lineRoleName =
                  roles.find((r) => isSameId(r.id, line?.shadowingRoleId))?.speakerName ||
                  activeRoleName;

                return (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-3.5 sm:p-4 space-y-3.5">
                    {/* Step-by-step Back & Navigation Header */}
                    <div className="flex items-center justify-between flex-wrap gap-2 pb-2.5 border-b border-slate-200/80 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => setSelectedDetailId(null)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Quay lại danh sách câu</span>
                      </button>

                      {displayedDetails.length > 1 && (
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mr-1">
                            Câu {activeDetailIndex + 1} / {displayedDetails.length}
                          </span>
                          <button
                            type="button"
                            disabled={activeDetailIndex <= 0}
                            onClick={() =>
                              activeDetailIndex > 0 &&
                              setSelectedDetailId(displayedDetails[activeDetailIndex - 1].id)
                            }
                            aria-label="Câu trước"
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-40 transition-colors"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={activeDetailIndex >= displayedDetails.length - 1}
                            onClick={() =>
                              activeDetailIndex < displayedDetails.length - 1 &&
                              setSelectedDetailId(displayedDetails[activeDetailIndex + 1].id)
                            }
                            aria-label="Câu tiếp theo"
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-40 transition-colors"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Selected Line Header */}
                    <div className="flex items-start justify-between flex-wrap gap-2">
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            Câu #{lineIndex || "?"}
                          </span>
                          {lineRoleName && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#5B8267]/10 text-[#5B8267] dark:text-[#78A885]">
                              {lineRoleName}
                            </span>
                          )}
                          {activeDetailItem.isSkipped && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
                              <SkipForward className="w-3 h-3" />
                              <span>Đã bỏ qua</span>
                            </span>
                          )}
                        </div>
                        {line?.text && (
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                            {line.text}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {activeDetailItem.audioUrl && !activeDetailItem.isSkipped && (
                          <button
                            type="button"
                            onClick={() =>
                              onPlayAudioUrl(
                                activeDetailItem.audioUrl as string,
                                activeMemberName,
                                line?.text
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
                          >
                            <Play className="w-3 h-3 text-[#5B8267]" />
                            <span>Bài của {isMine ? "bạn" : activeMemberName}</span>
                          </button>
                        )}
                        {line && (
                          <button
                            type="button"
                            onClick={() => onPlayOriginalLine(line)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
                          >
                            <Volume2 className="w-3 h-3 text-indigo-500" />
                            <span>Âm thanh gốc</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Line Assessment Detail Body */}
                    {matchingEntries.length > 0 ? (
                      <AssessmentDetailSwitcher
                        entries={matchingEntries}
                        onHoverTooltip={setTooltip}
                        resetKey={activeDetailItem.id}
                      />
                    ) : (
                      !activeDetailItem.isSkipped && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Câu này chưa có dữ liệu đánh giá chi tiết.
                        </p>
                      )
                    )}
                  </div>
                );
              })()
            ) : (
              <div className="space-y-2.5">
                {/* Auto-filter bar for member's own lines */}
                <div className="flex items-center justify-between flex-wrap gap-2 px-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                      <Filter className="w-3.5 h-3.5 text-[#5B8267]" />
                      <span>
                        {onlyOwnRoleLines && activeRoleId
                          ? `Câu thoại của ${isMine ? "bạn" : activeMemberName}${activeRoleName ? ` (${activeRoleName})` : ""
                          }`
                          : "Tất cả câu thoại"}
                      </span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {displayedDetails.length} câu
                    </span>
                  </div>

                  {canToggleAllLines && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDetailId(null);
                        setOnlyOwnRoleLines((prev) => !prev);
                      }}
                      className="text-[11px] font-semibold text-[#5B8267] hover:underline cursor-pointer"
                    >
                      {onlyOwnRoleLines
                        ? `Hiện tất cả (${sortedDetails.length})`
                        : `Chỉ lọc câu của ${isMine ? "bạn" : activeMemberName} (${roleFilteredDetails.length})`}
                    </button>
                  )}
                </div>

                {/* Compact Line Cards showing each line's summary score */}
                <div className="space-y-2">
                  {displayedDetails.map((detailItem) => {
                    const line = roleLines.find((l) => isSameId(l.id, detailItem.roleLineId));
                    const lineIndex = line ? roleLines.indexOf(line) + 1 : 0;
                    const matchingEntries = getMatchingEntries(detailItem.id);
                    const primaryEntry = matchingEntries[0] || null;
                    const primaryDetail = primaryEntry?.ad || null;
                    const beforeAiEntry = matchingEntries.find((e) => !e.isCurator) || null;
                    const beforeAiScore = beforeAiEntry
                      ? getDetailTotalScore(beforeAiEntry.ad, passAccuracyScore)
                      : null;
                    const {
                      totalScore: lineTotalScore,
                    } = getAssessmentDisplayScores(primaryDetail, passAccuracyScore);
                    const lineRoleName =
                      roles.find((r) => isSameId(r.id, line?.shadowingRoleId))?.speakerName ||
                      activeRoleName;

                    return (
                      <div
                        key={detailItem.id}
                        onClick={() => setSelectedDetailId(detailItem.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedDetailId(detailItem.id);
                          }
                        }}
                        className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-[#5B8267]/50 hover:bg-slate-50/70 dark:hover:bg-slate-800/60 p-3 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                              Câu #{lineIndex || "?"}
                            </span>
                            {lineRoleName && (
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#5B8267]/10 text-[#5B8267] dark:text-[#78A885]">
                                {lineRoleName}
                              </span>
                            )}
                            {detailItem.isSkipped && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
                                <SkipForward className="w-3 h-3" />
                                <span>Đã bỏ qua</span>
                              </span>
                            )}
                          </div>

                          {line?.text && (
                            <p className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 line-clamp-2">
                              {line.text}
                            </p>
                          )}

                          <div
                            className="flex items-center gap-1.5 flex-wrap pt-0.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {detailItem.audioUrl && !detailItem.isSkipped && (
                              <button
                                type="button"
                                onClick={() =>
                                  onPlayAudioUrl(
                                    detailItem.audioUrl as string,
                                    activeMemberName,
                                    line?.text
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
                              >
                                <Play className="w-3 h-3 text-[#5B8267]" />
                                <span>Bài của {isMine ? "bạn" : activeMemberName}</span>
                              </button>
                            )}
                            {line && (
                              <button
                                type="button"
                                onClick={() => onPlayOriginalLine(line)}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
                              >
                                <Volume2 className="w-3 h-3 text-indigo-500" />
                                <span>Âm thanh gốc</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-2.5 flex-none">
                          {isNum(lineTotalScore) ? (
                            <div className="flex flex-col sm:items-end gap-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap justify-end">
                                {primaryEntry?.isCurator && (
                                  <span className="px-1.5 py-0.5 rounded-full text-[9.5px] font-bold bg-[#5B8267] text-white">
                                    Curator
                                  </span>
                                )}
                                <span
                                  style={getScoreBadgeStyle(lineTotalScore)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-bold text-slate-900 dark:text-slate-100"
                                >
                                  <span>{lineTotalScore}</span>
                                  <span className="text-[10px] font-medium opacity-75">/ 100</span>
                                </span>
                              </div>
                              {primaryEntry?.isCurator && isNum(beforeAiScore) && (
                                <span className="text-[10px] font-medium text-amber-700 dark:text-amber-300">
                                  Trước chấm: {beforeAiScore}/100
                                </span>
                              )}
                            </div>
                          ) : (
                            !detailItem.isSkipped && (
                              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                                Chưa có điểm
                              </span>
                            )
                          )}

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedDetailId(detailItem.id);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 group-hover:bg-[#5B8267] group-hover:text-white group-hover:border-[#5B8267] text-slate-700 dark:text-slate-200 transition-colors"
                          >
                            <span>Chi tiết</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )
          )}

          {/* Missing Lines (Cancelled Attempt) */}
          {missingLines.length > 0 && (
            <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-3.5 space-y-1.5">
              <div className="text-xs font-bold text-rose-700 dark:text-rose-300">
                Câu thoại bị thiếu (lượt luyện tập đã huỷ)
              </div>
              <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                {missingLines.map((m) => (
                  <li key={m.roleLineId}>• {m.text || m.roleLineId}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ===================== Shared Session Assessment Hook & Line Detail Panel ===================== */

export interface MemberAssessmentEntry {
  memberId: string;
  attemptId: string;
  loading: boolean;
  error: string | null;
  data: AttemptWithAssessmentsDto | null;
}

export async function fetchAttemptAssessmentsWithFallback(
  sessionId: string,
  targetAttemptId: string,
  targetMemberId: string,
  targetUserId: string | null | undefined,
  mine: boolean
): Promise<AttemptWithAssessmentsDto> {
  const candidateMemberIds: (string | undefined)[] = mine
    ? [undefined]
    : Array.from(
      new Set(
        [targetMemberId, targetUserId].filter((id): id is string => Boolean(id))
      )
    );

  let effectiveMemberId: string | undefined = candidateMemberIds[0];
  let firstPageRes: AttemptWithAssessmentsDto | null = null;
  let lastErr: unknown = null;

  for (let i = 0; i < candidateMemberIds.length; i++) {
    const candidateId = candidateMemberIds[i];
    try {
      firstPageRes = await shadowingAttemptApi.getShadowingAttemptAssessments(
        sessionId,
        targetAttemptId,
        {
          pageNumber: 1,
          pageSize: 100,
          ...(candidateId ? { memberId: candidateId } : {}),
        }
      );
      effectiveMemberId = candidateId;
      lastErr = null;
      break;
    } catch (err: unknown) {
      lastErr = err;
      const status = (err as { response?: { status?: number } })?.response?.status;
      const canRetry =
        !mine &&
        i < candidateMemberIds.length - 1 &&
        (status === 400 || status === 403 || status === 404);
      if (!canRetry) {
        throw err;
      }
    }
  }

  if (!firstPageRes) {
    throw lastErr || new Error("Không thể tải kết quả đánh giá phát âm lúc này.");
  }

  let combined: AttemptWithAssessmentsDto = firstPageRes;
  let allItems: NonNullable<
    NonNullable<AttemptWithAssessmentsDto["details"]>["items"]
  > = [...(firstPageRes.details?.items || [])];

  let page = 2;
  let hasNext = Boolean(firstPageRes.details?.hasNextPage);
  while (hasNext && page <= 30) {
    const res = await shadowingAttemptApi.getShadowingAttemptAssessments(
      sessionId,
      targetAttemptId,
      {
        pageNumber: page,
        pageSize: 100,
        ...(effectiveMemberId ? { memberId: effectiveMemberId } : {}),
      }
    );

    if (res.details?.items?.length) {
      allItems = [...allItems, ...res.details.items];
    }

    hasNext = Boolean(res.details?.hasNextPage);
    page++;
  }

  if (combined.details) {
    combined = {
      ...combined,
      details: {
        ...combined.details,
        items: allItems,
      },
    };
  }

  return combined;
}

export interface UseSessionAssessmentsParams {
  sessionId: string;
  isVisible: boolean;
  members: ShadowingSessionMemberDto[];
  progressMap: Map<string, SessionProgressLineDto>;
  myMember?: ShadowingSessionMemberDto;
  myAttempt: AttemptSummaryDto | null;
  allAttempts: AttemptSummaryDto[];
  currentUserId: string | null;
}

export function useSessionAssessments({
  sessionId,
  isVisible,
  members,
  progressMap,
  myMember,
  myAttempt,
  allAttempts,
  currentUserId,
}: UseSessionAssessmentsParams) {
  const [assessmentsByMember, setAssessmentsByMember] = useState<
    Map<string, MemberAssessmentEntry>
  >(() => new Map());
  const loadedKeysRef = useRef<Map<string, string>>(new Map());

  const memberAttemptMap = useMemo(() => {
    const map = new Map<string, string>();

    const resolveMemberId = (candidateId?: string | null) => {
      if (!candidateId) return null;
      const found = members.find(
        (m) => isSameId(m.id, candidateId) || isSameId(m.user?.id, candidateId)
      );
      return found ? found.id : candidateId;
    };

    allAttempts.forEach((att) => {
      const mid = resolveMemberId(att.memberId);
      if (mid && att.id) map.set(mid, att.id);
    });

    progressMap.forEach((prog) => {
      if (prog.memberId && prog.attemptId) {
        const mid = resolveMemberId(prog.memberId);
        if (mid && !map.has(mid)) {
          map.set(mid, prog.attemptId);
        }
      }
    });

    if (myMember?.id && myAttempt?.id) {
      map.set(myMember.id, myAttempt.id);
    }

    return map;
  }, [members, allAttempts, progressMap, myMember?.id, myAttempt?.id]);

  const fetchForTargets = useCallback(
    async (
      targets: {
        member: ShadowingSessionMemberDto;
        attemptId: string;
        mine: boolean;
        key: string;
      }[],
      silent = false
    ) => {
      if (!sessionId || targets.length === 0) return;

      setAssessmentsByMember((prev) => {
        const next = new Map(prev);
        targets.forEach(({ member, attemptId }) => {
          const existing = next.get(member.id);
          if (silent && existing?.data) return;
          next.set(member.id, {
            memberId: member.id,
            attemptId,
            loading: true,
            error: null,
            data: existing?.data || null,
          });
        });
        return next;
      });

      await Promise.allSettled(
        targets.map(async ({ member, attemptId, mine, key }) => {
          try {
            const data = await fetchAttemptAssessmentsWithFallback(
              sessionId,
              attemptId,
              member.id,
              member.user?.id,
              mine
            );
            loadedKeysRef.current.set(member.id, key);
            setAssessmentsByMember((prev) => {
              const next = new Map(prev);
              next.set(member.id, {
                memberId: member.id,
                attemptId,
                loading: false,
                error: null,
                data,
              });
              return next;
            });
          } catch (err: unknown) {
            const msg = getApiErrorMessage(
              err,
              "Không thể tải kết quả đánh giá phát âm lúc này."
            );
            setAssessmentsByMember((prev) => {
              const next = new Map(prev);
              const existing = next.get(member.id);
              next.set(member.id, {
                memberId: member.id,
                attemptId,
                loading: false,
                error: msg,
                data: existing?.data || null,
              });
              return next;
            });
          }
        })
      );
    },
    [sessionId]
  );

  // Build fetch targets for every member who has an attemptId
  const allTargets = useMemo(() => {
    return members
      .map((member) => {
        const mine = Boolean(
          (myMember?.id && isSameId(member.id, myMember.id)) ||
          isSameId(member.user?.id, currentUserId)
        );
        const attemptId =
          memberAttemptMap.get(member.id) || (mine ? myAttempt?.id || "" : "");
        if (!attemptId) return null;
        const statusHint = mine ? myAttempt?.status || "" : "";
        const key = `${member.id}:${attemptId}:${statusHint}`;
        return { member, attemptId, mine, key };
      })
      .filter(
        (
          item
        ): item is {
          member: ShadowingSessionMemberDto;
          attemptId: string;
          mine: boolean;
          key: string;
        } => Boolean(item)
      );
  }, [members, memberAttemptMap, myMember?.id, currentUserId, myAttempt?.id, myAttempt?.status]);

  // Single initial fetch per member when all dialogue lines complete (NO polling!)
  useEffect(() => {
    if (!isVisible || allTargets.length === 0) return;
    const pending = allTargets.filter(
      (t) => loadedKeysRef.current.get(t.member.id) !== t.key
    );
    if (pending.length === 0) return;
    pending.forEach((t) => loadedKeysRef.current.set(t.member.id, t.key));
    fetchForTargets(pending);
  }, [isVisible, allTargets, fetchForTargets]);

  const refreshAllAssessments = useCallback(
    (silentOrEvent?: boolean | unknown) => {
      if (allTargets.length === 0) return;
      const isSilent = silentOrEvent === true;
      fetchForTargets(allTargets, isSilent);
    },
    [allTargets, fetchForTargets]
  );

  const isAnyLoading = useMemo(() => {
    return Array.from(assessmentsByMember.values()).some((entry) => entry.loading);
  }, [assessmentsByMember]);

  return {
    assessmentsByMember,
    refreshAllAssessments,
    isAnyLoading,
  };
}

export interface LineAssessmentDetailPanelProps {
  line: ShadowingRoleLineDto;
  lineNumber: number;
  ownerMember?: ShadowingSessionMemberDto | null;
  roleName?: string | null;
  isMine: boolean;
  attemptDetail: AttemptDetailDto | null;
  matchingDetails: AssessmentDetailDto[];
  matchingEntries?: LineAssessmentEntry[];
  isLoading?: boolean;
  error?: string | null;
  currentStepIndex: number;
  totalSteps: number;
  onBack: () => void;
  onPrevStep: () => void;
  onNextStep: () => void;
  onPlayAudioUrl?: (url: string, who: string, text?: string | null) => void;
  onPlayOriginalLine: (line: ShadowingRoleLineDto) => void;
}

export function LineAssessmentDetailPanel({
  line,
  lineNumber,
  ownerMember,
  roleName,
  isMine,
  attemptDetail,
  matchingDetails,
  matchingEntries,
  isLoading = false,
  error = null,
  currentStepIndex,
  totalSteps,
  onBack,
  onPrevStep,
  onNextStep,
  onPlayAudioUrl,
  onPlayOriginalLine,
}: LineAssessmentDetailPanelProps) {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const ownerName = ownerMember?.user?.fullName || "Thành viên";

  const orderedEntries: LineAssessmentEntry[] = useMemo(() => {
    if (matchingEntries && matchingEntries.length > 0) {
      return matchingEntries;
    }
    return matchingDetails.map((ad) => ({
      ad,
      type: null,
      createdAt: null,
      isCurator: false,
    }));
  }, [matchingEntries, matchingDetails]);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3 scrollbar-thin">
      <FloatingTooltipPortal tooltip={tooltip} />

      {/* Step-by-step Back & Navigation Header */}
      <div className="flex items-center justify-between flex-wrap gap-2 pb-2.5 border-b border-slate-200/80 dark:border-slate-800">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Quay lại danh sách câu</span>
        </button>

        {totalSteps > 1 && (
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mr-1">
              Câu {currentStepIndex + 1} / {totalSteps}
            </span>
            <button
              type="button"
              disabled={currentStepIndex <= 0}
              onClick={onPrevStep}
              aria-label="Câu trước"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={currentStepIndex >= totalSteps - 1}
              onClick={onNextStep}
              aria-label="Câu tiếp theo"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Line Header & Audio Playback */}
      <div className="flex items-start justify-between flex-wrap gap-2">
        <div className="space-y-1 min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Câu #{lineNumber}
            </span>
            {roleName && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#5B8267]/10 text-[#5B8267] dark:text-[#78A885]">
                {roleName}
              </span>
            )}
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              • {ownerName}
              {isMine ? " (Bạn)" : ""}
            </span>
            {attemptDetail?.isSkipped && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
                <SkipForward className="w-3 h-3" />
                <span>Đã bỏ qua</span>
              </span>
            )}
          </div>
          {line.text && (
            <p className="text-sm font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
              {line.text}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {attemptDetail?.audioUrl && !attemptDetail.isSkipped && onPlayAudioUrl && (
            <button
              type="button"
              onClick={() =>
                onPlayAudioUrl(attemptDetail.audioUrl as string, ownerName, line.text)
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg text-white bg-[#5B8267] hover:bg-[#476952] transition-colors cursor-pointer"
            >
              <Play className="w-3 h-3" />
              <span>Bản thu của {ownerName}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onPlayOriginalLine(line)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <Volume2 className="w-3 h-3 text-indigo-500" />
            <span>{line.audioUrl ? "Âm thanh mẫu" : "Đoạn video gốc"}</span>
          </button>
        </div>
      </div>

      {/* Error / Loading / Detail Evaluations */}
      {error && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/20 px-3 py-2 flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300">
          <AlertCircle className="w-4 h-4 flex-none mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {isLoading && orderedEntries.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-5 text-center text-xs text-slate-500 dark:text-slate-400">
          Đang tải chi tiết đánh giá phát âm...
        </div>
      ) : orderedEntries.length > 0 ? (
        <AssessmentDetailSwitcher
          entries={orderedEntries}
          onHoverTooltip={setTooltip}
          resetKey={line.id}
        />
      ) : (
        !attemptDetail?.isSkipped && (
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 p-4 text-xs text-slate-500 dark:text-slate-400">
            Câu này chưa có dữ liệu đánh giá chi tiết.
          </div>
        )
      )}
    </div>
  );
}
