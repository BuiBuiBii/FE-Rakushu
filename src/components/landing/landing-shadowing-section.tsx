"use client";

import { useId, useMemo, useState } from "react";
import {
  Activity,
  Award,
  CheckCircle2,
  Clapperboard,
  Mic,
  ShieldCheck,
  Square,
  Trophy,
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

interface MetricPoint {
  key: string;
  label: string;
  score: number;
}

interface WordToken {
  word: string;
  score: number;
  note: string;
}

interface RankedMember {
  id: string;
  initials: string;
  name: string;
  isMine?: boolean;
  roleName: string;
  color: string;
  overallScore: number;
  accuracy: number;
  pitch: number;
  completeness: number;
}

function getTierColors(score: number) {
  if (score >= 80) {
    return {
      textClass: "text-emerald-600 dark:text-emerald-400",
      strokeColor: "#16a34a",
      badgeStyle: {
        backgroundColor: "rgba(22, 163, 74, 0.14)",
        borderColor: "rgba(22, 163, 74, 0.45)",
      },
    };
  }
  return {
    textClass: "text-amber-600 dark:text-amber-400",
    strokeColor: "#ca8a04",
    badgeStyle: {
      backgroundColor: "rgba(234, 179, 8, 0.16)",
      borderColor: "rgba(202, 138, 4, 0.45)",
    },
  };
}

function buildSmoothWavePath(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const dx = p1.x - p0.x;
    d += ` C${(p0.x + dx * 0.45).toFixed(1)} ${p0.y.toFixed(1)}, ${(p0.x + dx * 0.55).toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

function LandingScoreCircle({ score }: { score: number }) {
  const size = 84;
  const strokeWidth = 7.5;
  const center = size / 2;
  const radius = center - strokeWidth / 2 - 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.max(0, Math.min(100, score)) / 100);
  const tier = getTierColors(score);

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
            stroke={tier.strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            className="transition-all duration-500 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
          <span className={`text-lg font-extrabold tabular-nums ${tier.textClass}`}>
            {score.toFixed(1)}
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

function LandingMetricsLineGraph({ metrics }: { metrics: MetricPoint[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const gradId = useId();
  const barGradId = useId();

  const W = 400;
  const H = 126;
  const pl = 28;
  const pr = 24;
  const pt = 18;
  const pb = 22;
  const cw = W - pl - pr;
  const ch = H - pt - pb;

  const getX = (idx: number) =>
    metrics.length === 1 ? pl + cw / 2 : pl + (idx / (metrics.length - 1)) * cw;
  const getY = (val: number) => pt + (1 - Math.max(0, Math.min(100, val)) / 100) * ch;

  const points = metrics.map((m, idx) => ({
    ...m,
    x: getX(idx),
    y: getY(m.score),
    tier: getTierColors(m.score),
  }));

  const linePath = buildSmoothWavePath(points);
  const areaPath = `${linePath} L${points[points.length - 1].x.toFixed(1)} ${(pt + ch).toFixed(1)} L${points[0].x.toFixed(1)} ${(pt + ch).toFixed(1)} Z`;

  const BAR_COUNT = 41;
  const barWidth = 3.2;
  const waveBars = Array.from({ length: BAR_COUNT }, (_, bIdx) => {
    const t = bIdx / (BAR_COUNT - 1);
    const x = pl + t * cw;
    const pos = t * (points.length - 1);
    const i0 = Math.floor(pos);
    const i1 = Math.min(points.length - 1, i0 + 1);
    const localT = pos - i0;
    const mu = (1 - Math.cos(localT * Math.PI)) / 2;
    const baseVal = points[i0].score * (1 - mu) + points[i1].score * mu;
    const ripple = Math.sin(localT * Math.PI) * Math.sin(bIdx * 1.85) * Math.min(8, baseVal * 0.16);
    const barVal = Math.max(0, Math.min(100, baseVal + ripple));
    const yTop = getY(barVal);
    const height = Math.max(3, pt + ch - yTop);
    return {
      bIdx,
      x: x - barWidth / 2,
      y: pt + ch - height,
      height,
      nearestIdx: Math.round(pos),
      color: points[Math.round(pos)].tier.strokeColor,
    };
  });

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto block select-none overflow-visible"
      onMouseLeave={() => setHoverIdx(null)}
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

      {[100, 50, 0].map((gv) => {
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
              x={pl - 5}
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

      <path d={areaPath} fill={`url(#${gradId})`} />

      {waveBars.map((bar) => {
        const isNearHovered = hoverIdx != null && bar.nearestIdx === hoverIdx;
        return (
          <rect
            key={bar.bIdx}
            x={bar.x}
            y={bar.y}
            width={barWidth}
            height={bar.height}
            rx={1.5}
            fill={isNearHovered ? bar.color : `url(#${barGradId})`}
            opacity={isNearHovered ? 0.9 : 0.52}
            className="transition-all duration-150"
          />
        );
      })}

      <path
        d={linePath}
        fill="none"
        stroke="#5B8267"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {points.map((p, idx) => {
        const isHovered = hoverIdx === idx;
        const labelY = p.score > 86 ? p.y + 13 : p.y - 7;
        return (
          <g key={p.key} onMouseEnter={() => setHoverIdx(idx)} className="cursor-pointer">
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
            <circle
              cx={p.x}
              cy={p.y}
              r={isHovered ? 5.2 : 3.8}
              fill={p.tier.strokeColor}
              stroke="#ffffff"
              strokeWidth={1.5}
            />
            <text
              x={p.x}
              y={labelY}
              fontSize={9.5}
              fontWeight="700"
              textAnchor="middle"
              fill={p.tier.strokeColor}
              className="tabular-nums"
            >
              {p.score}
            </text>
            <text
              x={p.x}
              y={H - 5}
              fontSize={9}
              fontWeight={isHovered ? "700" : "500"}
              textAnchor="middle"
              className={
                isHovered
                  ? "fill-slate-900 dark:fill-slate-100"
                  : "fill-slate-500 dark:fill-slate-400"
              }
            >
              {p.label}
            </text>
            <circle cx={p.x} cy={p.y} r={16} fill="transparent" />
          </g>
        );
      })}
    </svg>
  );
}

function LandingPitchContourChart({
  hasRecorded,
  pitchScore,
  durationLabel,
}: {
  hasRecorded: boolean;
  pitchScore: number;
  durationLabel: string;
}) {
  const teacherPts = [
    { t: 0.0, v: 0.12 },
    { t: 0.35, v: 0.45 },
    { t: 0.7, v: 0.62 },
    { t: 1.05, v: 0.25 },
    { t: 1.45, v: -0.15 },
    { t: 1.8, v: 0.38 },
    { t: 2.15, v: 0.72 },
    { t: 2.5, v: 0.42 },
    { t: 2.85, v: -0.05 },
    { t: 3.2, v: -0.32 },
    { t: 3.6, v: -0.46 },
  ];

  const studentPts = hasRecorded
    ? [
        { t: 0.0, v: 0.1 },
        { t: 0.35, v: 0.42 },
        { t: 0.7, v: 0.59 },
        { t: 1.05, v: 0.22 },
        { t: 1.45, v: -0.12 },
        { t: 1.8, v: 0.36 },
        { t: 2.15, v: 0.68 },
        { t: 2.5, v: 0.4 },
        { t: 2.85, v: -0.07 },
        { t: 3.2, v: -0.29 },
        { t: 3.6, v: -0.43 },
      ]
    : [
        { t: 0.0, v: 0.06 },
        { t: 0.35, v: 0.35 },
        { t: 0.7, v: 0.52 },
        { t: 1.05, v: 0.18 },
        { t: 1.45, v: -0.04 },
        { t: 1.8, v: 0.27 },
        { t: 2.15, v: 0.54 },
        { t: 2.5, v: 0.33 },
        { t: 2.85, v: -0.16 },
        { t: 3.2, v: -0.22 },
        { t: 3.6, v: -0.35 },
      ];

  const W = 520;
  const H = 122;
  const pl = 34;
  const pr = 12;
  const pt = 10;
  const pb = 22;
  const xf = (t: number) => pl + (t / 3.6) * (W - pl - pr);
  const yf = (v: number) => pt + (1 - (v + 0.65) / 1.55) * (H - pt - pb);

  const teacherCoords = teacherPts.map((p) => ({ x: xf(p.t), y: yf(p.v) }));
  const studentCoords = studentPts.map((p) => ({ x: xf(p.t), y: yf(p.v) }));
  const teacherPath = buildSmoothWavePath(teacherCoords);
  const studentPath = buildSmoothWavePath(studentCoords);

  const diffPolygon = [
    ...teacherCoords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`),
    ...studentCoords
      .slice()
      .reverse()
      .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`),
  ].join(" ");

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <Activity className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#7da78c]" />
          <span>Đường cao độ (căn DTW)</span>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-3 h-1 rounded bg-[#4f46e5]" />
            <span>Âm thanh gốc</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-3 h-1 rounded bg-[#db2777]" />
            <span>Người nói</span>
          </span>
        </div>
      </div>

      <div className="rounded-xl bg-white dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-2 overflow-hidden">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block select-none">
          <rect
            x={pl}
            y={pt}
            width={W - pl - pr}
            height={H - pt - pb}
            fill="none"
            className="stroke-slate-200 dark:stroke-slate-800"
          />
          <line
            x1={pl}
            x2={W - pr}
            y1={yf(0)}
            y2={yf(0)}
            strokeDasharray="3 3"
            className="stroke-slate-200 dark:stroke-slate-800"
          />
          <polygon points={diffPolygon} fill="#ef4444" opacity={0.16} />
          <path d={teacherPath} fill="none" stroke="#4f46e5" strokeWidth={2.2} />
          <path d={studentPath} fill="none" stroke="#db2777" strokeWidth={2.2} />

          {[0, 0.9, 1.8, 2.7, 3.6].map((t) => (
            <g key={t}>
              <line
                x1={xf(t)}
                x2={xf(t)}
                y1={H - pb}
                y2={H - pb + 4}
                className="stroke-slate-400 dark:stroke-slate-600"
              />
              <text
                x={xf(t)}
                y={H - 5}
                fontSize={9}
                textAnchor="middle"
                className="fill-slate-400 dark:fill-slate-500 tabular-nums"
              >
                {t.toFixed(1)}s
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
        <span>
          Độ giống cao độ:{" "}
          <strong className="text-slate-800 dark:text-slate-200">{pitchScore}</strong>
        </span>
        <span>·</span>
        <span>
          Khoảng cách TB sau DTW:{" "}
          <strong className="text-slate-800 dark:text-slate-200">
            {hasRecorded ? "0.09" : "0.14"}
          </strong>
        </span>
        <span>·</span>
        <span>
          Thời lượng: gốc 3.6s / người nói{" "}
          <strong className="text-slate-800 dark:text-slate-200">{durationLabel}</strong>
        </span>
      </div>
    </div>
  );
}

export function LandingShadowingSection() {
  const [isPreparing, setIsPreparing] = useState(false);
  const [materialReady, setMaterialReady] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [hasRecorded, setHasRecorded] = useState(false);
  const [viewMode, setViewMode] = useState<"assessment" | "ranking">("assessment");
  const [selectedMemberId, setSelectedMemberId] = useState<string>("you");
  const [hoveredWordIdx, setHoveredWordIdx] = useState<number | null>(null);

  const [scores, setScores] = useState({
    overall: 91.2,
    accuracy: 91,
    fluency: 88,
    completeness: 95,
    pronunciation: 90,
    pitch: 89,
    durationLabel: "3.8s",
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
      overall: 94.5,
      accuracy: 95,
      fluency: 92,
      completeness: 96,
      pronunciation: 94,
      pitch: 93,
      durationLabel: "3.6s",
    });
    toast.success("Hoàn tất chấm điểm phát âm & cao độ sau hội thoại!");
  };

  const metrics: MetricPoint[] = useMemo(
    () => [
      { key: "accuracy", label: "Chính xác", score: scores.accuracy },
      { key: "fluency", label: "Trôi chảy", score: scores.fluency },
      { key: "completeness", label: "Đầy đủ", score: scores.completeness },
      { key: "pronunciation", label: "Phát âm", score: scores.pronunciation },
      { key: "pitch", label: "Cao độ", score: scores.pitch },
    ],
    [scores]
  );

  const words: WordToken[] = useMemo(
    () => [
      { word: "今日は", score: hasRecorded ? 97 : 94, note: "Âm chuẩn" },
      { word: "天気が", score: hasRecorded ? 95 : 91, note: "Nhấn đúng trọng âm" },
      { word: "いいので、", score: hasRecorded ? 94 : 88, note: "Nối âm mượt" },
      { word: "散歩", score: hasRecorded ? 93 : 76, note: hasRecorded ? "Cải thiện rõ rệt" : "Hơi thấp cuối âm" },
      { word: "しましょうか。", score: hasRecorded ? 95 : 92, note: "Ngữ điệu tự nhiên" },
    ],
    [hasRecorded]
  );

  const rankedMembers: RankedMember[] = useMemo(
    () =>
      [
        {
          id: "you",
          initials: "B",
          name: "Bạn",
          isMine: true,
          roleName: "Yamamoto",
          color: "#5B8267",
          overallScore: scores.overall,
          accuracy: scores.accuracy,
          pitch: scores.pitch,
          completeness: scores.completeness,
        },
        {
          id: "minh-anh",
          initials: "MA",
          name: "Minh Anh",
          roleName: "Komaki",
          color: "#2E90D9",
          overallScore: 88.4,
          accuracy: 89,
          pitch: 87.8,
          completeness: 96,
        },
        {
          id: "hai-dang",
          initials: "HĐ",
          name: "Hải Đăng",
          roleName: "Takashi",
          color: "#d97706",
          overallScore: 84.6,
          accuracy: 85,
          pitch: 84.2,
          completeness: 91,
        },
      ].sort((a, b) => b.overallScore - a.overallScore),
    [scores]
  );

  const activeRankedMember =
    rankedMembers.find((m) => m.id === selectedMemberId) || rankedMembers[0];
  const overallTier = getTierColors(scores.overall);

  return (
    <section
      id="shadowing"
      className="bg-white dark:bg-slate-950 py-20 lg:py-24 border-t border-slate-200/80 dark:border-slate-800/80 overflow-hidden"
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
            Tạo bài luyện từ video đã học, phân vai cùng bạn bè và xem ngay chấm điểm
            phát âm, biểu đồ cao độ DTW cùng bảng xếp hạng sau hội thoại.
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
            <div className="rounded-3xl bg-[#f8fafc] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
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

              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 text-xs">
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
            <div className="rounded-3xl bg-[#f8fafc] dark:bg-slate-900 border border-[#5B8267]/35 dark:border-[#7da78c]/40 p-6 shadow-md space-y-4 flex-1 flex flex-col justify-between">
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
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white dark:bg-slate-950 hover:bg-[#5B8267] hover:text-white dark:hover:bg-[#5B8267] text-[#2D3436] dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold transition-all shrink-0"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Mời bạn học</span>
                </button>
              </div>

              {/* Role-play turns */}
              <div className="space-y-2.5">
                <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-950 border border-[#5B8267]/40 dark:border-[#7da78c]/45 flex items-center justify-between gap-3">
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

                <div className="p-3.5 rounded-2xl bg-white/75 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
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
                        ? "Đã cập nhật điểm & biểu đồ cao độ!"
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
                      <span>Dừng &amp; Chấm</span>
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

          {/* Right Column: Post-Dialogue Shadowing Assessment & Ranking */}
          <div
            data-landing-motion="right"
            data-delay="160"
            className="lg:col-span-6 rounded-3xl bg-[#f8fafc] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg p-6 sm:p-7 flex flex-col justify-between space-y-4"
          >
            {/* Header + View Switch */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#3d654a] dark:text-[#b5dec0]">
                  03 · Đánh giá sau hội thoại
                </p>
                <h3 className="text-xl sm:text-2xl font-bold text-[#2D3436] dark:text-white mt-0.5">
                  Đánh giá &amp; So sánh kết quả
                </h3>
              </div>

              <div className="inline-flex p-1 rounded-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 self-start">
                <button
                  type="button"
                  onClick={() => setViewMode("assessment")}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    viewMode === "assessment"
                      ? "bg-[#5B8267] text-white"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  Điểm &amp; Biểu đồ
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("ranking")}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    viewMode === "ranking"
                      ? "bg-[#5B8267] text-white"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  Xếp hạng nhóm
                </button>
              </div>
            </div>

            {viewMode === "assessment" ? (
              <div className="space-y-3.5">
                {/* Overall Assessment Badge Strip */}
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div
                    style={overallTier.badgeStyle}
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-xl border text-slate-900 dark:text-slate-100"
                  >
                    <Award className="w-4 h-4 shrink-0" />
                    <span className="text-[11px] font-semibold uppercase tracking-wide opacity-80">
                      Điểm tổng quan
                    </span>
                    <span className="text-sm font-extrabold tabular-nums">
                      {scores.overall.toFixed(1)}
                    </span>
                    <span className="text-[11px] font-medium opacity-75">/ 100</span>
                  </div>

                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#b5dec0]">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Đánh giá AI tự động</span>
                  </span>
                </div>

                {/* ScoreCircleGraph + MetricsLineGraph */}
                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/60 p-3.5 flex flex-col sm:flex-row items-center gap-4">
                  <LandingScoreCircle score={scores.overall} />
                  <div className="flex-1 min-w-0 w-full space-y-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Biểu đồ điểm thành phần
                    </div>
                    <LandingMetricsLineGraph metrics={metrics} />
                  </div>
                </div>

                {/* Word-level Accuracy Breakdown */}
                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/60 p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Độ chính xác theo từng chữ
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {hoveredWordIdx != null
                        ? `${words[hoveredWordIdx].word} · ${words[hoveredWordIdx].score}/100 (${words[hoveredWordIdx].note})`
                        : "Rê vào từng cụm từ để xem điểm"}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    {words.map((token, idx) => {
                      const tier = getTierColors(token.score);
                      const isHovered = hoveredWordIdx === idx;
                      return (
                        <span
                          key={token.word}
                          onMouseEnter={() => setHoveredWordIdx(idx)}
                          onMouseLeave={() => setHoveredWordIdx(null)}
                          style={{
                            textDecorationLine: "underline",
                            textDecorationColor: tier.strokeColor,
                            textDecorationThickness: isHovered ? "3px" : "2px",
                            textUnderlineOffset: "4px",
                          }}
                          className={`font-japanese px-1 py-0.5 rounded-md text-sm sm:text-[15px] font-medium cursor-default transition-colors ${tier.textClass} ${
                            isHovered ? "bg-slate-100 dark:bg-slate-800" : ""
                          }`}
                        >
                          {token.word}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* DTW Pitch Contour Chart */}
                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/60 p-3">
                  <LandingPitchContourChart
                    hasRecorded={hasRecorded}
                    pitchScore={scores.pitch}
                    durationLabel={scores.durationLabel}
                  />
                </div>
              </div>
            ) : (
              /* Group Ranking Bar Chart (matches RoomRankingChart) */
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/60 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-[#5B8267]/12 dark:bg-[#5B8267]/20 text-[#5B8267] dark:text-[#b5dec0] flex items-center justify-center shrink-0">
                        <Trophy className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0">
                        <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          Bảng xếp hạng điểm phát âm
                        </h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          Bấm vào cột thành viên để xem điểm chi tiết
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 shrink-0">
                      Đã chấm điểm
                    </span>
                  </div>

                  {/* Vertical Bar Chart */}
                  <div className="relative flex gap-2 pt-1">
                    <div className="flex flex-col justify-between items-end pr-1.5 pt-[22px] h-[168px] text-[10px] font-mono text-slate-400 select-none shrink-0">
                      <span className="leading-none">100</span>
                      <span className="leading-none">75</span>
                      <span className="leading-none">50</span>
                      <span className="leading-none">25</span>
                      <span className="leading-none">0</span>
                    </div>

                    <div className="relative flex-1 min-w-0">
                      <div className="pointer-events-none absolute inset-x-0 top-[26px] h-[132px] flex flex-col justify-between">
                        <div className="w-full border-t border-dashed border-slate-200 dark:border-slate-800" />
                        <div className="w-full border-t border-dashed border-slate-200 dark:border-slate-800" />
                        <div className="w-full border-t border-dashed border-slate-200 dark:border-slate-800" />
                        <div className="w-full border-t border-dashed border-slate-200 dark:border-slate-800" />
                        <div className="w-full border-t border-slate-300 dark:border-slate-700" />
                      </div>

                      <div className="relative z-10 flex items-end justify-around gap-3 px-2">
                        {rankedMembers.map((member, idx) => {
                          const rank = idx + 1;
                          const isSelected = activeRankedMember.id === member.id;
                          const barHeightPx = Math.max(24, Math.round((member.overallScore / 100) * 132));
                          const rankBadgeClass =
                            rank === 1
                              ? "bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30"
                              : rank === 2
                                ? "bg-slate-200/80 dark:bg-slate-700/80 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600"
                                : "bg-orange-500/15 text-orange-600 dark:text-orange-300 border-orange-500/30";

                          return (
                            <button
                              key={member.id}
                              type="button"
                              onClick={() => setSelectedMemberId(member.id)}
                              className="group flex-1 max-w-[130px] flex flex-col items-center cursor-pointer focus:outline-none"
                            >
                              <div className="h-[158px] w-full flex flex-col items-center justify-end">
                                <span className="text-[11px] font-extrabold tabular-nums text-slate-900 dark:text-slate-100 leading-none mb-1.5">
                                  {member.overallScore.toFixed(1)}
                                  <span className="text-[9.5px] font-medium text-slate-400 ml-0.5">
                                    đ
                                  </span>
                                </span>
                                <div
                                  className={`w-12 sm:w-14 rounded-t-xl transition-all duration-500 flex items-end justify-center pb-1.5 group-hover:brightness-110 ${
                                    isSelected
                                      ? "ring-2 ring-offset-2 ring-[#5B8267] dark:ring-offset-slate-950"
                                      : ""
                                  }`}
                                  style={{
                                    height: `${barHeightPx}px`,
                                    backgroundColor: member.color,
                                  }}
                                >
                                  <span className="text-[10px] font-bold text-white/95 tabular-nums">
                                    {member.overallScore.toFixed(0)}%
                                  </span>
                                </div>
                              </div>

                              <div
                                className={`mt-2 w-full rounded-xl px-2 py-1.5 border text-center transition-all space-y-1 ${
                                  isSelected
                                    ? "border-[#5B8267] bg-[#5B8267]/10 dark:bg-[#5B8267]/15"
                                    : "border-transparent hover:border-slate-200 dark:hover:border-slate-800"
                                }`}
                              >
                                <div className="flex items-center justify-center gap-1">
                                  <span
                                    className={`px-1.5 py-0.5 rounded-md border text-[10px] font-extrabold leading-none shrink-0 ${rankBadgeClass}`}
                                  >
                                    #{rank}
                                  </span>
                                  <span
                                    className="w-4 h-4 rounded-full text-white text-[8.5px] font-bold flex items-center justify-center shrink-0"
                                    style={{ backgroundColor: member.color }}
                                  >
                                    {member.initials}
                                  </span>
                                  <span className="text-[11px] font-bold text-slate-900 dark:text-slate-100 truncate">
                                    {member.name}
                                  </span>
                                </div>
                                <span
                                  className="inline-block px-2 py-0.5 rounded-full text-[9.5px] font-semibold border"
                                  style={{
                                    backgroundColor: `${member.color}16`,
                                    borderColor: `${member.color}35`,
                                    color: member.color,
                                  }}
                                >
                                  {member.roleName}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Selected Member Quick Assessment Strip */}
                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/60 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-900 dark:text-white">
                      Chi tiết thành viên: {activeRankedMember.name} ({activeRankedMember.roleName})
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#5B8267]/15 text-[#3d654a] dark:text-[#b5dec0] tabular-nums">
                      {activeRankedMember.overallScore.toFixed(1)} / 100 điểm
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5 text-center">
                    <div className="rounded-xl bg-[#f8fafc] dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 px-2.5 py-2">
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">Độ chính xác</p>
                      <p className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                        {activeRankedMember.accuracy}%
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#f8fafc] dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 px-2.5 py-2">
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">Cao độ DTW</p>
                      <p className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                        {activeRankedMember.pitch}%
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#f8fafc] dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 px-2.5 py-2">
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">Độ đầy đủ</p>
                      <p className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                        {activeRankedMember.completeness}%
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Privacy Footer */}
            <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span>
                {viewMode === "assessment"
                  ? "Chấm điểm tự động theo từng câu thoại"
                  : "Bảng xếp hạng cập nhật theo từng lượt hoàn thành"}
              </span>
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
