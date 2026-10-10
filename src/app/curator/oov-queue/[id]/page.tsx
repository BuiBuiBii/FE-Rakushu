"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Sparkles,
  Volume2,
  Video,
  Play,
  RotateCcw,
  Check,
  X,
  Layers,
  BookOpen,
  Tag,
  ShieldCheck,
  Cpu,
  Clock,
  Film,
  Info,
  GitMerge,
  ExternalLink,
  Save,
} from "lucide-react";
import {
  getStoredOovCandidates,
  updateStoredOovCandidate,
  INITIAL_OOV_CANDIDATES,
} from "@/services/curator-mock-data";
import { INITIAL_CATEGORIES_DATA } from "@/services/curator-categories-data";
import type { OovCandidate, JapanesePartOfSpeech, OovStatus } from "@/types/curator";

const POS_OPTIONS: { value: JapanesePartOfSpeech; label: string }[] = [
  { value: "i_adjective", label: "Tính từ đuôi い (i-adjective)" },
  { value: "na_adjective", label: "Tính từ đuôi な (na-adjective)" },
  { value: "noun", label: "Danh từ (Noun)" },
  { value: "godan_verb", label: "Động từ ngũ đoạn - Nhóm 1 (Godan verb)" },
  { value: "ichidan_verb", label: "Động từ nhất đoạn - Nhóm 2 (Ichidan verb)" },
  { value: "suru_verb", label: "Động từ nhóm 3 (Suru verb)" },
  { value: "adverb", label: "Phó từ (Adverb)" },
  { value: "interjection", label: "Thán từ / Cảm thán (Interjection)" },
  { value: "slang_phrase", label: "Cụm tiếng lóng / Khẩu ngữ (Slang phrase)" },
  { value: "other", label: "Khác (Other)" },
];

export default function OovCandidateDetailPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const candidateId = params?.id as string;
  const initialCategoryQuery = searchParams.get("category");

  const [candidates, setCandidates] = useState<OovCandidate[]>(INITIAL_OOV_CANDIDATES);
  const [candidate, setCandidate] = useState<OovCandidate | null>(null);
  const [feedbackToast, setFeedbackToast] = useState<{ message: string; type: "success" | "info" | "error" } | null>(null);

  // Audio simulator state
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<"0.8" | "1.0" | "1.2">("1.0");

  // Form edit state
  const [editMeaning, setEditMeaning] = useState("");
  const [editPartOfSpeech, setEditPartOfSpeech] = useState<JapanesePartOfSpeech>("slang_phrase");
  const [editNuance, setEditNuance] = useState("");
  const [editJlpt, setEditJlpt] = useState<string>("none");
  const [isRejecting, setIsRejecting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  // Load candidate from stored candidates
  useEffect(() => {
    const list = getStoredOovCandidates();
    setCandidates(list);
    const found = list.find((c) => c.id === candidateId) || list[0];
    if (found) {
      setCandidate(found);
      setEditMeaning(found.vietnameseMeaning || "");
      setEditPartOfSpeech(found.partOfSpeech || "slang_phrase");
      setEditNuance(found.nuanceNotes || "");
      setEditJlpt(found.jlptEquivalent || "none");
    }
  }, [candidateId]);

  const showToast = (message: string, type: "success" | "info" | "error" = "success") => {
    setFeedbackToast({ message, type });
    setTimeout(() => setFeedbackToast(null), 4000);
  };

  // Find active category
  const activeCategory = useMemo(() => {
    const catCode = candidate?.categoryCode || initialCategoryQuery || "anime";
    return (
      INITIAL_CATEGORIES_DATA.find((c) => c.code === catCode) ||
      INITIAL_CATEGORIES_DATA[0]
    );
  }, [candidate, initialCategoryQuery]);

  // Candidates in the same category for quick next/prev navigation
  const categoryCandidates = useMemo(() => {
    if (!candidate) return [];
    const catCode = candidate.categoryCode || "anime";
    return candidates.filter((c) => (c.categoryCode || "vlog") === catCode);
  }, [candidates, candidate]);

  const currentIndex = useMemo(() => {
    if (!candidate) return -1;
    return categoryCandidates.findIndex((c) => c.id === candidate.id);
  }, [categoryCandidates, candidate]);

  const prevCandidate = currentIndex > 0 ? categoryCandidates[currentIndex - 1] : null;
  const nextCandidate = currentIndex >= 0 && currentIndex < categoryCandidates.length - 1 ? categoryCandidates[currentIndex + 1] : null;

  // Audio simulator
  const handlePlayAudio = () => {
    setIsPlayingAudio(true);
    setTimeout(() => {
      setIsPlayingAudio(false);
    }, 1800);
  };

  // Actions
  const handleApprove = () => {
    if (!candidate) return;
    const updated: OovCandidate = {
      ...candidate,
      status: "approved",
      vietnameseMeaning: editMeaning,
      partOfSpeech: editPartOfSpeech,
      nuanceNotes: editNuance,
      jlptEquivalent: editJlpt as any,
      curatedBy: "Trần Thị Bích",
      curatedAt: "Vừa xong",
    };
    const nextList = updateStoredOovCandidate(updated);
    setCandidates(nextList);
    setCandidate(updated);
    showToast(`Đã phê duyệt từ 「${candidate.token}」 và nạp vào Từ điển FTS5 thành công!`);
  };

  const handleSetInReview = () => {
    if (!candidate) return;
    const updated: OovCandidate = {
      ...candidate,
      status: "in_review",
      vietnameseMeaning: editMeaning,
      partOfSpeech: editPartOfSpeech,
      nuanceNotes: editNuance,
      jlptEquivalent: editJlpt as any,
      curatedBy: "Trần Thị Bích",
      curatedAt: "Vừa xong",
    };
    const nextList = updateStoredOovCandidate(updated);
    setCandidates(nextList);
    setCandidate(updated);
    showToast(`Đã chuyển từ 「${candidate.token}」 sang trạng thái đang xem xét.`, "info");
  };

  const handleConfirmReject = () => {
    if (!candidate) return;
    const reason = rejectionReason.trim() || "Lỗi nhận diện âm Whisper ASR / Tiếng lóng không phù hợp";
    const updated: OovCandidate = {
      ...candidate,
      status: "rejected",
      rejectionReason: reason,
      curatedBy: "Trần Thị Bích",
      curatedAt: "Vừa xong",
    };
    const nextList = updateStoredOovCandidate(updated);
    setCandidates(nextList);
    setCandidate(updated);
    setIsRejecting(false);
    showToast(`Đã loại bỏ từ 「${candidate.token}」. Lý do: ${reason}`, "error");
  };

  const handleMerge = () => {
    if (!candidate) return;
    const updated: OovCandidate = {
      ...candidate,
      status: "approved",
      nuanceNotes: `(Đã gộp vào từ gốc chuẩn) - ${editNuance}`,
      curatedBy: "Trần Thị Bích",
      curatedAt: "Vừa xong",
    };
    const nextList = updateStoredOovCandidate(updated);
    setCandidates(nextList);
    setCandidate(updated);
    showToast(`Đã gộp biến thể 「${candidate.token}」 vào mục từ gốc!`);
  };

  if (!candidate) {
    return (
      <div className="p-12 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-800 mx-auto animate-pulse" />
        <p className="text-sm text-slate-500">Đang tải hồ sơ thẩm định từ vựng...</p>
      </div>
    );
  }

  const backUrl = `/curator/oov-queue?category=${candidate.categoryCode || "anime"}`;

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Toast Notification */}
      {feedbackToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700/80 animate-in fade-in slide-in-from-bottom-4">
          <div
            className={`w-5 h-5 rounded-full flex items-center justify-center text-white shrink-0 ${
              feedbackToast.type === "success"
                ? "bg-[#5B8267]"
                : feedbackToast.type === "error"
                ? "bg-rose-500"
                : "bg-sky-500"
            }`}
          >
            {feedbackToast.type === "success" ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : feedbackToast.type === "error" ? (
              <XCircle className="w-3.5 h-3.5" />
            ) : (
              <Info className="w-3.5 h-3.5" />
            )}
          </div>
          <span className="text-xs font-semibold">{feedbackToast.message}</span>
        </div>
      )}

      {/* ── Breadcrumb & Top Navigation Bar ── */}
      <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Left: Breadcrumbs & Back Button */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <Link
            href={backUrl}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại {activeCategory.nameVi}</span>
          </Link>

          <span className="text-slate-300 dark:text-slate-700">•</span>

          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Link href="/curator/oov-queue" className="hover:text-[#5B8267] transition-colors">
              Thể loại
            </Link>
            <ChevronRight className="w-3 h-3 text-slate-400" />
            <Link href={backUrl} className="hover:text-[#5B8267] transition-colors font-medium text-slate-700 dark:text-slate-300">
              {activeCategory.nameVi}
            </Link>
            <ChevronRight className="w-3 h-3 text-slate-400" />
            <span className="font-bold text-[#5B8267] dark:text-[#7ba989] font-japanese">
              {candidate.token}
            </span>
          </nav>
        </div>

        {/* Right: Quick Next/Prev Pager */}
        <div className="flex items-center gap-2">
          {currentIndex >= 0 && (
            <span className="text-xs text-slate-400 font-medium mr-1">
              Từ <strong>{currentIndex + 1}</strong> / {categoryCandidates.length}
            </span>
          )}

          <button
            type="button"
            disabled={!prevCandidate}
            onClick={() => prevCandidate && router.push(`/curator/oov-queue/${prevCandidate.id}?category=${candidate.categoryCode}`)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            title={prevCandidate ? `Từ trước: ${prevCandidate.token}` : "Đã là từ đầu tiên"}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Từ trước</span>
          </button>

          <button
            type="button"
            disabled={!nextCandidate}
            onClick={() => nextCandidate && router.push(`/curator/oov-queue/${nextCandidate.id}?category=${candidate.categoryCode}`)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            title={nextCandidate ? `Từ tiếp theo: ${nextCandidate.token}` : "Đã là từ cuối cùng"}
          >
            <span>Từ tiếp theo</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ── Main Hero Card: Word Identity Banner ── */}
      <div className="p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm relative overflow-hidden">
        <div
          className="absolute top-0 left-0 right-0 h-1.5"
          style={{ backgroundColor: activeCategory.badgeColor || "#5B8267" }}
        />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pt-1">
          {/* Word Details */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              {/* Category Pill */}
              <span
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold shadow-sm"
                style={{
                  backgroundColor: `${activeCategory.badgeColor}22` || "#5B826722",
                  color: activeCategory.badgeColor || "#5B8267",
                }}
              >
                <span>{activeCategory.icon}</span>
                <span>{activeCategory.nameVi}</span>
              </span>

              {/* Status Badge */}
              {candidate.status === "pending" && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-400/30">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  <span>Chờ thẩm định</span>
                </span>
              )}
              {candidate.status === "in_review" && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#2E90D9]/15 text-[#2E90D9] border border-[#2E90D9]/30">
                  <span>Đang xem xét</span>
                </span>
              )}
              {candidate.status === "approved" && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Đã duyệt vào Từ điển FTS5</span>
                </span>
              )}
              {candidate.status === "rejected" && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30">
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Đã loại bỏ</span>
                </span>
              )}

              {/* Confidence badge */}
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                <Sparkles className="w-3 h-3 text-[#5B8267]" />
                <span>AI Confidence: {Math.round(candidate.confidenceScore * 100)}%</span>
              </span>
            </div>

            {/* Kanji Token & Furigana */}
            <div className="flex items-baseline gap-3 flex-wrap">
              <h1 className="font-japanese text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-normal">
                {candidate.token}
              </h1>
              {candidate.reading && candidate.reading !== candidate.token && (
                <span className="font-japanese text-xl font-bold text-slate-500 dark:text-slate-400">
                  【{candidate.reading}】
                </span>
              )}
              <span className="text-base text-slate-400 font-mono">
                /{candidate.romaji}/
              </span>
            </div>

            {/* Meaning text */}
            <p className="text-base text-slate-700 dark:text-slate-200 font-medium max-w-2xl">
              {candidate.vietnameseMeaning}
            </p>

            {/* Tag chips */}
            <div className="flex items-center gap-2 flex-wrap pt-1">
              {candidate.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60"
                >
                  <Tag className="w-3 h-3 text-slate-400" />
                  <span>{tag}</span>
                </span>
              ))}
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7ba989]">
                Xuất hiện {candidate.occurrences} lần
              </span>
            </div>
          </div>

          {/* Audio Pronunciation Player Box */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800/80 shrink-0 space-y-3 min-w-[260px]">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
              <span className="flex items-center gap-1.5">
                <Volume2 className="w-4 h-4 text-[#5B8267]" />
                <span>Phát âm mô phỏng</span>
              </span>
              <span className="text-[10px] text-slate-400 font-normal">Giọng Tokyo bản ngữ</span>
            </div>

            {/* Audio Waveform simulation */}
            <div className="h-10 flex items-center justify-center gap-1 px-3 bg-white dark:bg-[#151f28] rounded-lg border border-slate-200/60 dark:border-slate-700/60">
              {[4, 10, 18, 24, 14, 28, 20, 12, 26, 16, 8, 22, 14, 6].map((h, i) => (
                <div
                  key={i}
                  className={`w-1 rounded-full transition-all duration-150 ${
                    isPlayingAudio ? "bg-[#5B8267] animate-pulse" : "bg-slate-300 dark:bg-slate-700"
                  }`}
                  style={{ height: isPlayingAudio ? `${Math.max(6, (h * 1.3) % 32)}px` : `${h}px` }}
                />
              ))}
            </div>

            {/* Controls */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handlePlayAudio}
                disabled={isPlayingAudio}
                className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold shadow-sm transition-all cursor-pointer disabled:opacity-75"
              >
                <Play className={`w-3.5 h-3.5 fill-current ${isPlayingAudio ? "animate-spin" : ""}`} />
                <span>{isPlayingAudio ? "Đang phát..." : "Nghe phát âm"}</span>
              </button>

              <div className="flex items-center gap-1 bg-slate-200/60 dark:bg-slate-800 p-0.5 rounded-lg text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                {(["0.8", "1.0", "1.2"] as const).map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setPlaybackSpeed(spd)}
                    className={`px-1.5 py-1 rounded ${playbackSpeed === spd ? "bg-white dark:bg-slate-900 font-bold text-[#5B8267] shadow-sm" : ""}`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Two Column Detailed Layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ══════════════════════════════════════════════════════════════════════
            LEFT COLUMN (7 COLS): BẰNG CHỨNG NGỮ CẢNH & PHÂN TÍCH AI CHI TIẾT
            ══════════════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-7 space-y-6">
          {/* Section 1: Video Subtitle Ground Truth */}
          <div className="p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Film className="w-4 h-4 text-[#5B8267]" />
                <span>Bằng chứng ngữ cảnh trong Video nguồn</span>
              </h2>
              <span className="font-mono text-xs font-bold text-[#5B8267] dark:text-[#7ba989] bg-[#5B8267]/10 px-2 py-0.5 rounded-md">
                Timeline: {candidate.context.timestamp}
              </span>
            </div>

            {/* Video Player Preview Mockup */}
            <div className="relative rounded-xl overflow-hidden bg-slate-950 aspect-video flex flex-col justify-between p-4 border border-slate-800 shadow-inner group">
              {/* Top video info */}
              <div className="flex items-center justify-between text-xs text-white/80 z-10">
                <span className="truncate max-w-sm font-medium">{candidate.videoTitle}</span>
                <span className="bg-red-600 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
                  HD
                </span>
              </div>

              {/* Center Play overlay */}
              <div className="self-center flex flex-col items-center justify-center gap-2 cursor-pointer group-hover:scale-105 transition-transform">
                <div className="w-14 h-14 rounded-full bg-[#5B8267]/90 text-white flex items-center justify-center shadow-lg backdrop-blur-sm">
                  <Play className="w-6 h-6 fill-current ml-0.5" />
                </div>
                <span className="text-xs text-white/90 font-semibold bg-black/60 px-2.5 py-1 rounded-full">
                  Phát đoạn [ {candidate.context.timestamp} ]
                </span>
              </div>

              {/* Bottom subtitle overlay on video */}
              <div className="bg-black/75 backdrop-blur-md p-3 rounded-lg border border-white/10 text-center space-y-1 z-10">
                <p className="font-japanese text-sm sm:text-base font-bold text-white tracking-wide">
                  {candidate.context.sentenceJa.split(candidate.token).map((part, i, arr) => (
                    <React.Fragment key={i}>
                      {part}
                      {i < arr.length - 1 && (
                        <mark className="bg-[#5B8267] text-white px-1.5 py-0.5 rounded font-black mx-1">
                          {candidate.token}
                        </mark>
                      )}
                    </React.Fragment>
                  ))}
                </p>
                <p className="text-xs text-slate-300 font-medium">
                  {candidate.context.sentenceVi}
                </p>
              </div>
            </div>

            {/* Source Video Metadata details */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/70 dark:border-slate-800/70">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Kênh xuất bản</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 truncate block mt-0.5">
                  {candidate.videoChannel || "Rakushu Content Lab"}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/70 dark:border-slate-800/70">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Thời điểm chính xác</span>
                <span className="font-mono font-bold text-[#5B8267] dark:text-[#7ba989] block mt-0.5">
                  {candidate.context.timestamp} ({candidate.context.timeInSeconds}s)
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/70 dark:border-slate-800/70 col-span-2 sm:col-span-1">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Phương pháp bóc tách</span>
                <span className="font-semibold text-sky-600 dark:text-sky-400 block mt-0.5">
                  {candidate.detectionMethod || "GINZA_NLP + WHISPER"}
                </span>
              </div>
            </div>
          </div>

          {/* Section 2: AI Provenance & Technical Confidence Breakdown */}
          <div className="p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <Cpu className="w-4 h-4 text-[#5B8267]" />
              <span>Phân rã độ tin cậy AI &amp; Nguồn gốc mô hình</span>
            </h2>

            <div className="space-y-3.5">
              {/* Metric 1 */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    1. Độ tin cậy nhận diện âm thanh (Whisper ASR Acoustic Score)
                  </span>
                  <span className="font-mono font-bold text-[#5B8267]">98% (Rất cao)</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full rounded-full bg-[#5B8267]" style={{ width: "98%" }} />
                </div>
                <p className="text-[11px] text-slate-400">
                  Âm thanh trong trẻo, không nhiễu nền, khớp 100% với chuỗi âm vị /{candidate.romaji}/.
                </p>
              </div>

              {/* Metric 2 */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    2. Kiểm định hình thái học (GiNZA NLP Tokenizer Out-of-UniDic)
                  </span>
                  <span className="font-mono font-bold text-sky-600 dark:text-sky-400">94% (Hợp lệ)</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full rounded-full bg-sky-500" style={{ width: "94%" }} />
                </div>
                <p className="text-[11px] text-slate-400">
                  Mô hình GiNZA Electra xác nhận từ đóng vai trò cú pháp hợp lệ trong câu, không phải lỗi ghép từ.
                </p>
              </div>

              {/* Metric 3 */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    3. Kiểm chứng ngữ nghĩa &amp; Văn hóa giới trẻ (LLM Semantic Context Check)
                  </span>
                  <span className="font-mono font-bold text-amber-600 dark:text-amber-400">96%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full rounded-full bg-amber-500" style={{ width: "96%" }} />
                </div>
                <p className="text-[11px] text-slate-400">
                  Phù hợp với nhóm từ lóng văn hóa hiện đại thể loại {activeCategory.nameVi}.
                </p>
              </div>
            </div>
          </div>

          {/* Section 3: Similar Words & FTS5 Cross-reference */}
          <div className="p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <BookOpen className="w-4 h-4 text-[#5B8267]" />
              <span>Đối chiếu từ điển FTS5 &amp; Phát hiện từ tương đồng</span>
            </h2>

            <p className="text-xs text-slate-600 dark:text-slate-400">
              Hệ thống đã rà soát 15,240 mục từ trong cơ sở tri thức để tìm từ gốc hoặc biến thể liên quan:
            </p>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/70 dark:border-slate-800/70 flex items-center justify-between gap-3">
              <div>
                <span className="font-japanese font-bold text-sm text-slate-900 dark:text-white">
                  エモーショナル (Emotional)
                </span>
                <span className="text-xs text-slate-500 block mt-0.5">
                  Từ gốc Katakana mượn từ tiếng Anh • Nghĩa: Có tính cảm xúc dạt dào
                </span>
              </div>
              <button
                type="button"
                onClick={handleMerge}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shrink-0"
              >
                <GitMerge className="w-3.5 h-3.5 text-purple-600" />
                <span>Gộp vào từ gốc này</span>
              </button>
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════════
            RIGHT COLUMN (5 COLS): BẢNG QUYẾT ĐỊNH & CHUẨN HÓA CỦA CURATOR
            ══════════════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-5 space-y-6">
          {/* Action Decision Form */}
          <div className="p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm space-y-5">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#5B8267]" />
                <span>Thẩm định &amp; Chuẩn hóa của Curator</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Hiệu chỉnh nghĩa tiếng Việt và từ loại trước khi quyết định nạp chính thức.
              </p>
            </div>

            {/* Field 1: Vietnamese Meaning */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                Nghĩa tiếng Việt chuẩn hóa:
              </label>
              <textarea
                rows={3}
                value={editMeaning}
                onChange={(e) => setEditMeaning(e.target.value)}
                placeholder="Nhập nghĩa tiếng Việt chính xác và tự nhiên..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267] transition-all resize-none"
              />
            </div>

            {/* Field 2: Part of Speech */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                Từ loại tiếng Nhật:
              </label>
              <select
                value={editPartOfSpeech}
                onChange={(e) => setEditPartOfSpeech(e.target.value as JapanesePartOfSpeech)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#5B8267] transition-all cursor-pointer"
              >
                {POS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Field 3: Nuance Notes */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                Ghi chú sắc thái ngữ cảnh (Nuance notes cho học viên):
              </label>
              <textarea
                rows={3}
                value={editNuance}
                onChange={(e) => setEditNuance(e.target.value)}
                placeholder="Ghi chú văn hóa, hoàn cảnh nên/không nên sử dụng từ này..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267] transition-all resize-none"
              />
            </div>

            {/* Reject Form Dropdown if rejecting */}
            {isRejecting && (
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 space-y-2.5 animate-in fade-in duration-150">
                <span className="text-xs font-bold text-rose-800 dark:text-rose-200 block">
                  Chọn lý do từ chối / loại bỏ từ này:
                </span>
                <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {[
                    "Lỗi nghe nhầm âm thanh Whisper ASR (Hallucination)",
                    "Tiếng lóng quá tục tĩu / không phù hợp tiêu chuẩn học tập",
                    "Từ vựng sai chính tả hoặc ghép từ không có thật",
                    "Đã tồn tại trong từ điển chính quy dưới từ gốc khác",
                  ].map((r) => (
                    <label key={r} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="rejectionReason"
                        checked={rejectionReason === r}
                        onChange={() => setRejectionReason(r)}
                        className="text-rose-600 focus:ring-rose-500"
                      />
                      <span>{r}</span>
                    </label>
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleConfirmReject}
                    className="flex-1 px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                  >
                    Xác nhận loại bỏ
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsRejecting(false)}
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
              </div>
            )}

            {/* ── Main Decision Buttons ── */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              {/* Primary: Approve */}
              <button
                type="button"
                onClick={handleApprove}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#5B8267] hover:bg-[#476852] active:scale-[0.99] text-white text-sm font-bold shadow-md shadow-[#5B8267]/25 transition-all min-h-[46px] cursor-pointer"
              >
                <Check className="w-4 h-4 stroke-[2.5]" />
                <span>Phê duyệt &amp; Nạp vào Từ điển FTS5</span>
              </button>

              {/* Secondary Actions Row */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleSetInReview}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors min-h-[40px] cursor-pointer"
                >
                  <Clock className="w-3.5 h-3.5 text-[#2E90D9]" />
                  <span>Cần xem xét thêm</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsRejecting(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500 text-rose-600 hover:text-white text-xs font-bold transition-colors min-h-[40px] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Loại bỏ từ này</span>
                </button>
              </div>
            </div>

            {/* Audit Trail Note */}
            <div className="pt-2 text-[11px] text-slate-400 space-y-1">
              <div className="flex items-center justify-between">
                <span>Curator phụ trách:</span>
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  {candidate.curatedBy || "Trần Thị Bích"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Thời gian cập nhật:</span>
                <span className="font-mono">{candidate.curatedAt || "Hôm nay"}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
