"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  ArrowLeft,
  Check,
  Ban,
  GitMerge,
  Play,
  RotateCcw,
  Volume2,
  Video,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Info,
  Tag,
  CheckCircle2,
  Clock,
  Film,
  Plus,
  BookOpen,
  MessageSquare,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { OovCandidate, JapanesePartOfSpeech, ContentCategory } from "@/types/curator";

interface OovCurationStudioProps {
  category: ContentCategory;
  candidates: OovCandidate[];
  onBackToCategories: () => void;
  onUpdateCandidate: (updated: OovCandidate) => void;
  onRejectCandidate: (id: string, reason: string) => void;
  onMergeCandidate: (id: string, targetToken: string) => void;
  onOpenManualModal?: () => void;
}

const POS_OPTIONS: { value: JapanesePartOfSpeech; label: string }[] = [
  { value: "i_adjective", label: "Tính từ đuôi い (形容詞)" },
  { value: "na_adjective", label: "Tính từ đuôi な (形容動詞)" },
  { value: "noun", label: "Danh từ (名詞)" },
  { value: "godan_verb", label: "Động từ ngũ đoạn - Nhóm 1 (五段動詞)" },
  { value: "ichidan_verb", label: "Động từ nhất đoạn - Nhóm 2 (一段動詞)" },
  { value: "suru_verb", label: "Động từ nhóm 3 (サ変動詞)" },
  { value: "adverb", label: "Phó từ (副詞)" },
  { value: "interjection", label: "Thán từ / Cảm thán (感動詞)" },
  { value: "slang_phrase", label: "Cụm tiếng lóng (スラング・連語)" },
  { value: "other", label: "Khác" },
];

const PRESET_TAGS = [
  "Slang",
  "Gen Z",
  "Net-slang",
  "Anime",
  "Đời thường",
  "Keigo (Kính ngữ)",
  "Kansai-ben",
  "Otaku",
  "Gaming",
];

interface NeighboringDialogue {
  prev: { time: string; ja: string; vi: string };
  current: { time: string; ja: string; vi: string };
  next: { time: string; ja: string; vi: string };
}

function getNeighboringSentences(candidate: OovCandidate): NeighboringDialogue {
  const token = candidate.token;
  const time = candidate.context.timestamp || "03:42";

  // Compute neighboring timestamps (e.g. 05:42 -> 05:38, 05:46)
  const parts = time.split(":").map(Number);
  const totalSec = (parts[0] || 0) * 60 + (parts[1] || 0);
  const prevSec = Math.max(0, totalSec - 4);
  const nextSec = totalSec + 4;
  const formatTime = (s: number) => {
    const m = Math.floor(s / 60).toString().padStart(2, "0");
    const sec = (s % 60).toString().padStart(2, "0");
    return `${m}:${sec}`;
  };

  const prevTime = formatTime(prevSec);
  const nextTime = formatTime(nextSec);

  if (token === "エモい") {
    return {
      prev: {
        time: prevTime,
        ja: "今日は学校でいろいろあって、ちょっと疲れたな…",
        vi: "Hôm nay ở trường xảy ra bao nhiêu chuyện, thấy hơi mệt mỏi...",
      },
      current: {
        time,
        ja: candidate.context.sentenceJa,
        vi: candidate.context.sentenceVi,
      },
      next: {
        time: nextTime,
        ja: "明日もまた、この同じホームで会えるといいな。",
        vi: "Hy vọng ngày mai lại được gặp nhau ở sân ga quen thuộc này.",
      },
    };
  }

  if (token === "沼る") {
    return {
      prev: {
        time: prevTime,
        ja: "最初はただの暇つぶしでアニメ見始めただけだったのに…",
        vi: "Ban đầu chỉ tính xem anime giết thời gian một chút thôi mà...",
      },
      current: {
        time,
        ja: candidate.context.sentenceJa,
        vi: candidate.context.sentenceVi,
      },
      next: {
        time: nextTime,
        ja: "関連グッズも全部集めたくなってきて本当にヤバい。",
        vi: "Giờ đến cả goods liên quan cũng muốn gom hết, thật sự ngộ độc rồi.",
      },
    };
  }

  if (token === "推し") {
    return {
      prev: {
        time: prevTime,
        ja: "今期の新作アニメ、どれが一番面白いと思う？",
        vi: "Anime mới mùa này, cậu thấy bộ nào cuốn nhất?",
      },
      current: {
        time,
        ja: candidate.context.sentenceJa,
        vi: candidate.context.sentenceVi,
      },
      next: {
        time: nextTime,
        ja: "来週の生放送特番もリアタイで絶対見るつもり！",
        vi: "Buổi phát sóng trực tiếp tuần sau tớ nhất định xem realtime luôn!",
      },
    };
  }

  if (token === "草" || token === "草い") {
    return {
      prev: {
        time: prevTime,
        ja: "さっきのボスの倒し方、バグ技使ってて反則すぎるでしょ（笑）",
        vi: "Cách hạ boss vừa nãy dùng bug lố bịch quá mức rồi đấy haha",
      },
      current: {
        time,
        ja: candidate.context.sentenceJa,
        vi: candidate.context.sentenceVi,
      },
      next: {
        time: nextTime,
        ja: "コメント欄でも全員突っ込んでて大爆笑したわ。",
        vi: "Dưới khung bình luận ai cũng vào troll cười ngả nghiêng.",
      },
    };
  }

  if (token === "リアタイ") {
    return {
      prev: {
        time: prevTime,
        ja: "明日の深夜アニメ最終回、録画して後で見る予定？",
        vi: "Tập cuối anime đêm mai cậu tính ghi hình lại rồi xem sau à?",
      },
      current: {
        time,
        ja: candidate.context.sentenceJa,
        vi: candidate.context.sentenceVi,
      },
      next: {
        time: nextTime,
        ja: "リアタイじゃないとTwitterでネタバレ踏みそうだからね！",
        vi: "Không xem trực tiếp thì dễ bị dính spoil trên Twitter lắm luôn!",
      },
    };
  }

  if (token === "チルい") {
    return {
      prev: {
        time: prevTime,
        ja: "平日の仕事が終わって、やっと静かなカフェに来られた。",
        vi: "Tan làm ngày trong tuần, cuối cùng cũng được ghé quán cà phê yên tĩnh.",
      },
      current: {
        time,
        ja: candidate.context.sentenceJa,
        vi: candidate.context.sentenceVi,
      },
      next: {
        time: nextTime,
        ja: "こういうのんびりした時間、週末まで待てないよね。",
        vi: "Khoảng thời gian thư thả thế này thật sự không đợi nổi đến cuối tuần.",
      },
    };
  }

  // Fallback for general candidates
  return {
    prev: {
      time: prevTime,
      ja: `【Đoạn trước】${candidate.context.sentenceJa.slice(0, 16)}...の前振り`,
      vi: "Đoạn thoại mở đầu dẫn dắt vào tình huống hội thoại...",
    },
    current: {
      time,
      ja: candidate.context.sentenceJa,
      vi: candidate.context.sentenceVi,
    },
    next: {
      time: nextTime,
      ja: `【Đoạn sau】その反応を受けて次のリアクションが続く…`,
      vi: "Đoạn thoại phản ứng đối đáp tiếp theo sau câu chứa từ lóng...",
    },
  };
}

export function OovCurationStudio({
  category,
  candidates,
  onBackToCategories,
  onUpdateCandidate,
  onRejectCandidate,
  onMergeCandidate,
  onOpenManualModal,
}: OovCurationStudioProps) {
  // Index of active word in the category list
  const [activeWordIndex, setActiveWordIndex] = useState<number>(0);

  // Active candidate object
  const currentCandidate = useMemo(() => {
    if (candidates.length === 0) return null;
    const safeIndex = Math.max(0, Math.min(activeWordIndex, candidates.length - 1));
    return candidates[safeIndex] || null;
  }, [candidates, activeWordIndex]);

  // Contextual 3-dialogue timeline
  const neighboringDialogues = useMemo(() => {
    if (!currentCandidate) return null;
    return getNeighboringSentences(currentCandidate);
  }, [currentCandidate]);

  // Form State for editing the active word
  const [dictionaryForm, setDictionaryForm] = useState("");
  const [reading, setReading] = useState("");
  const [romaji, setRomaji] = useState("");
  const [partOfSpeech, setPartOfSpeech] = useState<JapanesePartOfSpeech>("slang_phrase");
  const [vietnameseMeaning, setVietnameseMeaning] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [nuanceNotes, setNuanceNotes] = useState("");
  const [newTagInput, setNewTagInput] = useState("");

  // Additional linguistic curation fields to eliminate empty space
  const [exampleSentenceJa, setExampleSentenceJa] = useState("");
  const [exampleSentenceVi, setExampleSentenceVi] = useState("");
  const [usageScope, setUsageScope] = useState("slang_genz");
  const [variations, setVariations] = useState("");

  // Reject / Merge sub-form states
  const [isRejecting, setIsRejecting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [isMerging, setIsMerging] = useState(false);
  const [mergeTarget, setMergeTarget] = useState("");

  // Audio preview simulation state
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  // Reset word index when category changes
  useEffect(() => {
    setActiveWordIndex(0);
  }, [category.code]);

  // Sync form state when active word changes
  useEffect(() => {
    if (currentCandidate) {
      setDictionaryForm(currentCandidate.dictionaryForm || currentCandidate.token);
      setReading(currentCandidate.reading || "");
      setRomaji(currentCandidate.romaji || "");
      setPartOfSpeech(currentCandidate.partOfSpeech || "slang_phrase");
      setVietnameseMeaning(currentCandidate.vietnameseMeaning || "");
      setTags(currentCandidate.tags || []);
      setNuanceNotes(currentCandidate.nuanceNotes || "");
      setExampleSentenceJa(currentCandidate.context?.sentenceJa || "");
      setExampleSentenceVi(currentCandidate.context?.sentenceVi || "");
      setUsageScope("slang_genz");
      setVariations("");
      setIsRejecting(false);
      setRejectionReason("");
      setIsMerging(false);
      setMergeTarget("");
    }
  }, [currentCandidate]);

  // Copy context from video
  const handleCopyFromVideoContext = () => {
    if (currentCandidate) {
      setExampleSentenceJa(currentCandidate.context.sentenceJa);
      setExampleSentenceVi(currentCandidate.context.sentenceVi);
    }
  };

  // Audio simulation
  const handlePlayAudio = () => {
    setIsPlayingAudio(true);
    setTimeout(() => {
      setIsPlayingAudio(false);
    }, 2500);
  };

  const handleToggleTag = (t: string) => {
    if (tags.includes(t)) {
      setTags(tags.filter((item) => item !== t));
    } else {
      setTags([...tags, t]);
    }
  };

  const handleAddCustomTag = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && newTagInput.trim()) {
      e.preventDefault();
      if (!tags.includes(newTagInput.trim())) {
        setTags([...tags, newTagInput.trim()]);
      }
      setNewTagInput("");
    }
  };

  // Handle Approve & Move to next word
  const handleSaveAndNext = () => {
    if (!currentCandidate) return;

    const updatedCandidate: OovCandidate = {
      ...currentCandidate,
      dictionaryForm,
      reading,
      romaji,
      partOfSpeech,
      vietnameseMeaning,
      tags,
      nuanceNotes,
      status: "approved",
      curatedBy: "Trần Thị Bích",
      curatedAt: "Vừa xong",
    };

    onUpdateCandidate(updatedCandidate);

    // Auto-advance to next word in queue if available
    if (activeWordIndex < candidates.length - 1) {
      setActiveWordIndex((prev) => prev + 1);
    }
  };

  // Handle Reject & Move to next word
  const handleRejectAndNext = () => {
    if (!currentCandidate) return;
    const reason = rejectionReason.trim() || "Loại bỏ bởi Curator sau khi thẩm định";

    onRejectCandidate(currentCandidate.id, reason);
    setIsRejecting(false);

    // Auto-advance to next word in queue if available
    if (activeWordIndex < candidates.length - 1) {
      setActiveWordIndex((prev) => prev + 1);
    }
  };

  // Handle Merge & Move to next word
  const handleMergeAndNext = () => {
    if (!currentCandidate || !mergeTarget.trim()) return;
    onMergeCandidate(currentCandidate.id, mergeTarget.trim());
    setIsMerging(false);

    if (activeWordIndex < candidates.length - 1) {
      setActiveWordIndex((prev) => prev + 1);
    }
  };

  // Counts for category progress
  const approvedCount = useMemo(
    () => candidates.filter((c) => c.status === "approved").length,
    [candidates]
  );
  const pendingCount = useMemo(
    () => candidates.filter((c) => c.status === "pending").length,
    [candidates]
  );

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* ── Top Bar: Back button, Category Badge & Progress Counter ── */}
      <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Back button */}
          <button
            type="button"
            onClick={onBackToCategories}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại các Thể loại</span>
          </button>

          <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">|</span>

          {/* Category Title & Icon */}
          <div className="flex items-center gap-2">
            <span
              className="w-8 h-8 rounded-xl flex items-center justify-center text-base shadow-sm"
              style={{
                backgroundColor: `${category.badgeColor}22` || "#5B826722",
              }}
            >
              {category.icon || "🏷️"}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-slate-900 dark:text-white">
                  {category.nameVi}
                </span>
                <span className="text-xs font-japanese text-slate-400 font-medium">
                  ({category.nameJa})
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Studio thẩm định chuyên sâu từng từ vựng trong thể loại
              </p>
            </div>
          </div>
        </div>

        {/* Progress & Add Manual Button */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500 dark:text-slate-400">Tiến độ duyệt:</span>
            <span className="font-bold font-mono text-[#5B8267] dark:text-[#7ba989] bg-[#5B8267]/10 dark:bg-[#5B8267]/20 px-2 py-0.5 rounded-full border border-[#5B8267]/25">
              {approvedCount}/{candidates.length} từ đã duyệt
            </span>
            {pendingCount > 0 && (
              <span className="text-amber-600 dark:text-amber-400 font-semibold text-[11px]">
                ({pendingCount} từ chờ xử lý)
              </span>
            )}
          </div>

          {onOpenManualModal && (
            <button
              type="button"
              onClick={onOpenManualModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm từ</span>
            </button>
          )}
        </div>
      </div>

      {/* ── Word Selector Bar (Thanh chọn các từ chung thể loại nằm ở trên cùng) ── */}
      <div className="p-3 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm space-y-2">
        <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider px-1">
          <span>Chọn từ vựng để thẩm định &amp; sửa đổi ({candidates.length} từ):</span>
          <span className="text-[#5B8267] font-semibold lowercase">
            Click vào từ để quay lại sửa bất cứ lúc nào
          </span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {candidates.map((item, idx) => {
            const isCurrent = idx === activeWordIndex;
            const isApproved = item.status === "approved";
            const isRejected = item.status === "rejected";

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveWordIndex(idx)}
                className={cn(
                  "group relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs transition-all whitespace-nowrap cursor-pointer shrink-0 border",
                  isCurrent
                    ? "bg-[#5B8267] text-white border-[#5B8267] shadow-md shadow-[#5B8267]/20 font-bold"
                    : isApproved
                    ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/15 border-[#5B8267]/30 text-slate-800 dark:text-slate-200 hover:bg-[#5B8267]/20"
                    : isRejected
                    ? "bg-rose-50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/60 text-slate-500 line-through hover:bg-rose-100/60"
                    : "bg-slate-50 dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
                title={`${item.token} (${item.reading}): ${item.vietnameseMeaning}`}
              >
                {/* Index badge */}
                <span
                  className={cn(
                    "w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-mono",
                    isCurrent
                      ? "bg-white/25 text-white"
                      : "bg-black/10 dark:bg-white/10 text-slate-500 dark:text-slate-400"
                  )}
                >
                  {idx + 1}
                </span>

                {/* Token */}
                <span className="font-japanese font-black text-sm">
                  {item.token}
                </span>

                {/* Status icon badge */}
                {isApproved && (
                  <Check className={cn("w-3.5 h-3.5 shrink-0", isCurrent ? "text-white" : "text-[#5B8267]")} />
                )}
                {isRejected && (
                  <Ban className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                )}
                {!isApproved && !isRejected && (
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Main Two-Column Curation Workspace (2 thẻ độ dài và chiều rộng bằng nhau) ── */}
      {currentCandidate ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          {/* ══════════════════════════════════════════════════════════════════════════
              THẺ 1 (TRÁI): VIDEO & NGỮ CẢNH PHÁT HIỆN
              ══════════════════════════════════════════════════════════════════════════ */}
          <div className="flex flex-col h-full">
            <div className="p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm flex flex-col justify-between h-full space-y-4">
              <div className="space-y-4">
                {/* Header thẻ Video */}
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Video className="w-4 h-4 text-[#5B8267]" />
                    <span>Video &amp; Ngữ cảnh phát hiện</span>
                  </h3>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono font-bold text-[#5B8267] dark:text-[#7ba989] bg-[#5B8267]/10 px-2 py-0.5 rounded-md">
                      {currentCandidate.context.timestamp}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">
                      {Math.round(currentCandidate.confidenceScore * 100)}% tin cậy
                    </span>
                  </div>
                </div>

                {/* Video Mockup Frame */}
                <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-900 border border-slate-800 shadow-inner flex flex-col justify-between p-3.5 group">
                  <div className="flex items-center justify-between text-xs text-white/90 drop-shadow">
                    <span className="font-semibold truncate max-w-[280px]" title={currentCandidate.videoTitle}>
                      {currentCandidate.videoTitle}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/50 font-mono">
                      HD 1080p
                    </span>
                  </div>

                  {/* Subtitle overlay in video player */}
                  <div className="bg-black/75 backdrop-blur-xs p-2.5 rounded-lg border border-white/10 text-center space-y-1">
                    <p className="font-japanese font-bold text-sm text-white drop-shadow leading-relaxed">
                      {currentCandidate.context.sentenceJa.split(currentCandidate.token).map((part, i, arr) => (
                        <React.Fragment key={i}>
                          {part}
                          {i < arr.length - 1 && (
                            <mark className="bg-[#5B8267] text-white px-1.5 py-0.5 rounded mx-0.5 shadow-sm">
                              {currentCandidate.token}
                            </mark>
                          )}
                        </React.Fragment>
                      ))}
                    </p>
                    <p className="text-xs text-slate-300 italic">
                      &quot;{currentCandidate.context.sentenceVi}&quot;
                    </p>
                  </div>

                  {/* Audio simulation control toolbar */}
                  <div className="flex items-center justify-between pt-1 border-t border-white/10">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handlePlayAudio}
                        disabled={isPlayingAudio}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
                      >
                        {isPlayingAudio ? (
                          <>
                            <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                            <span>Đang phát 3s...</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Nghe phát âm</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handlePlayAudio}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors cursor-pointer"
                        title="Phát lại đoạn âm thanh 3s"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Phát lại ↺</span>
                      </button>
                    </div>

                    <span className="text-[11px] text-slate-300">
                      Whisper ASR
                    </span>
                  </div>
                </div>

                {/* ── 3 Đoạn hội thoại theo mạch video: Mới đọc qua - Đang đọc - Sắp đọc ── */}
                {neighboringDialogues && (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider px-0.5">
                      <span className="flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-[#5B8267]" />
                        <span>Mạch hội thoại ngữ cảnh (3 câu liên tục)</span>
                      </span>
                      <span className="font-mono text-[10px] text-slate-400 font-semibold">
                        Timeline Phụ đề
                      </span>
                    </div>

                    <div className="space-y-2">
                      {/* 1. Đoạn mới đọc qua (Vừa phát xong) */}
                      <div className="p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/40 opacity-75 hover:opacity-100 transition-opacity">
                        <div className="flex items-center justify-between mb-1">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                            <Clock className="w-2.5 h-2.5" />
                            <span>1. Mới đọc qua (vừa qua)</span>
                          </span>
                          <span className="font-mono text-[10px] text-slate-400 font-semibold">
                            {neighboringDialogues.prev.time}
                          </span>
                        </div>
                        <p className="font-japanese text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                          {neighboringDialogues.prev.ja}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 italic mt-0.5">
                          &ldquo;{neighboringDialogues.prev.vi}&rdquo;
                        </p>
                      </div>

                      {/* 2. Đoạn đang đọc (Chứa từ mới OOV / Slang) */}
                      <div className="p-3.5 rounded-xl border-2 border-[#5B8267]/40 bg-[#5B8267]/[0.04] dark:bg-[#5B8267]/10 shadow-xs relative">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#5B8267] text-white shadow-xs">
                            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                            <span>2. Đang đọc (Chứa từ lóng)</span>
                          </span>
                          <span className="font-mono text-[11px] text-[#5B8267] dark:text-[#7ba989] font-bold">
                            {neighboringDialogues.current.time}
                          </span>
                        </div>
                        <p className="font-japanese text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-relaxed">
                          {neighboringDialogues.current.ja.split(currentCandidate.token).map((part, i, arr) => (
                            <React.Fragment key={i}>
                              {part}
                              {i < arr.length - 1 && (
                                <mark className="bg-[#5B8267] text-white px-1.5 py-0.5 rounded mx-0.5 shadow-xs">
                                  {currentCandidate.token}
                                </mark>
                              )}
                            </React.Fragment>
                          ))}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 italic font-medium mt-1">
                          &ldquo;{neighboringDialogues.current.vi}&rdquo;
                        </p>
                      </div>

                      {/* 3. Đoạn sắp đọc (Tiếp nối phía sau) */}
                      <div className="p-3 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/20">
                        <div className="flex items-center justify-between mb-1">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-200/60 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400">
                            <ChevronRight className="w-2.5 h-2.5" />
                            <span>3. Sắp đọc tiếp (kế tiếp)</span>
                          </span>
                          <span className="font-mono text-[10px] text-slate-400 font-semibold">
                            {neighboringDialogues.next.time}
                          </span>
                        </div>
                        <p className="font-japanese text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                          {neighboringDialogues.next.ja}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 italic mt-0.5">
                          &ldquo;{neighboringDialogues.next.vi}&rdquo;
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Tùy chọn xử lý ngoại lệ (Từ chối lỗi ASR / Gộp từ gốc) - Neo ở đáy */}
              <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    Xử lý ngoại lệ:
                  </span>
                  <div className="flex items-center gap-2">
                    {!isRejecting && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsRejecting(true);
                          setIsMerging(false);
                        }}
                        className="inline-flex items-center gap-1 text-xs text-rose-500 hover:underline font-semibold cursor-pointer"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>Từ chối (Lỗi ASR)</span>
                      </button>
                    )}
                    {!isMerging && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsMerging(true);
                          setIsRejecting(false);
                        }}
                        className="inline-flex items-center gap-1 text-xs text-[#2E90D9] hover:underline font-semibold cursor-pointer ml-2"
                      >
                        <GitMerge className="w-3.5 h-3.5" />
                        <span>Gộp từ gốc</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Sub-form: Reject reason */}
                {isRejecting && (
                  <div className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 space-y-2 animate-in fade-in">
                    <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 text-xs font-bold">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>Xác nhận từ chối từ này</span>
                    </div>
                    <textarea
                      rows={2}
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      className="w-full p-2.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                      placeholder="Lý do loại bỏ (vd: Tạp âm mic, Whisper ảo giác âm thanh...)"
                    />
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsRejecting(false)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        onClick={handleRejectAndNext}
                        className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm cursor-pointer"
                      >
                        Xác nhận loại bỏ &amp; Sang từ tiếp →
                      </button>
                    </div>
                  </div>
                )}

                {/* Sub-form: Merge target */}
                {isMerging && (
                  <div className="p-3.5 rounded-xl border border-sky-200 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 space-y-2 animate-in fade-in">
                    <div className="flex items-center gap-2 text-sky-600 dark:text-sky-400 text-xs font-bold">
                      <GitMerge className="w-4 h-4 shrink-0" />
                      <span>Gộp biến thể vào từ gốc đã có trong từ điển</span>
                    </div>
                    <input
                      type="text"
                      value={mergeTarget}
                      onChange={(e) => setMergeTarget(e.target.value)}
                      placeholder="Nhập từ gốc (vd: エモい, 推し)..."
                      className="w-full h-9 px-3 rounded-lg border border-sky-200 dark:border-sky-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                    />
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsMerging(false)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        onClick={handleMergeAndNext}
                        disabled={!mergeTarget.trim()}
                        className="px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm disabled:opacity-50 cursor-pointer"
                      >
                        Xác nhận gộp &amp; Sang từ tiếp →
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ══════════════════════════════════════════════════════════════════════════
              THẺ 2 (PHẢI): THÔNG TIN CHUẨN HÓA TỪ ĐIỂN
              ══════════════════════════════════════════════════════════════════════════ */}
          <div className="flex flex-col h-full">
            <div className="p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm flex flex-col justify-between h-full space-y-4">
              <div className="space-y-4">
                {/* Header thẻ Sửa chữ */}
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#5B8267]" />
                    <span>Thông tin chuẩn hóa Từ điển</span>
                  </h3>
                  <span className="text-[11px] font-mono font-semibold text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                    Từ {activeWordIndex + 1} / {candidates.length}
                  </span>
                </div>

                {/* Form Fields Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* 1. Từ gốc chuẩn (Dictionary Form) */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Từ gốc chuẩn (Kanji / Katakana) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={dictionaryForm}
                      onChange={(e) => setDictionaryForm(e.target.value)}
                      className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 font-japanese text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
                      placeholder="VD: エモい"
                    />
                  </div>

                  {/* 2. Cách đọc Hiragana */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Cách đọc Hiragana (Furigana) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={reading}
                      onChange={(e) => setReading(e.target.value)}
                      className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 font-japanese text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
                      placeholder="VD: えもい"
                    />
                  </div>

                  {/* 3. Phiên âm Romaji */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Phiên âm Romaji
                    </label>
                    <input
                      type="text"
                      value={romaji}
                      onChange={(e) => setRomaji(e.target.value)}
                      className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
                      placeholder="VD: emoi"
                    />
                  </div>

                  {/* 4. Từ loại (POS) */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Từ loại ngữ pháp <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={partOfSpeech}
                      onChange={(e) => setPartOfSpeech(e.target.value as JapanesePartOfSpeech)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
                    >
                      {POS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* 5. Nghĩa tiếng Việt */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Nghĩa tiếng Việt chuẩn hóa <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={vietnameseMeaning}
                    onChange={(e) => setVietnameseMeaning(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
                    placeholder="VD: Dạt dào cảm xúc, bùi ngùi, gợi hoài niệm sâu lắng"
                  />
                </div>

                {/* 6. Ghi chú sắc thái & bối cảnh sử dụng */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 text-slate-400" />
                    Ghi chú sắc thái &amp; Bối cảnh sử dụng (Tùy chọn)
                  </label>
                  <textarea
                    rows={2}
                    value={nuanceNotes}
                    onChange={(e) => setNuanceNotes(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] resize-none"
                    placeholder="Giải thích nguồn gốc, văn hóa dùng từ (ví dụ: bắt nguồn từ 'emotional')..."
                  />
                </div>

                {/* 7. Câu ví dụ minh họa & Bản dịch ngữ cảnh */}
                <div className="p-3.5 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-[#5B8267]" />
                      <span>Câu ví dụ minh họa &amp; Bản dịch chuẩn</span>
                    </label>
                    <button
                      type="button"
                      onClick={handleCopyFromVideoContext}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B8267] dark:text-[#7ba989] hover:underline cursor-pointer"
                      title="Lấy trực tiếp câu thoại từ video đưa vào từ điển"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Lấy từ video gốc</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={exampleSentenceJa}
                    onChange={(e) => setExampleSentenceJa(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-japanese text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40"
                    placeholder="Câu ví dụ tiếng Nhật (VD: あの映画のラストシーン、本当にエモかった！)"
                  />
                  <input
                    type="text"
                    value={exampleSentenceVi}
                    onChange={(e) => setExampleSentenceVi(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40"
                    placeholder="Bản dịch tiếng Việt của câu ví dụ..."
                  />
                </div>

                {/* 8. Phạm vi đối tượng & Biến thể / Từ đồng nghĩa liên quan */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Phạm vi đối tượng &amp; Môi trường dùng
                    </label>
                    <select
                      value={usageScope}
                      onChange={(e) => setUsageScope(e.target.value)}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40"
                    >
                      <option value="slang_genz">Khẩu ngữ Gen Z / Giới trẻ Nhật Bản</option>
                      <option value="net_slang">Mạng xã hội &amp; Internet Slang (Twitter/X, TikTok)</option>
                      <option value="anime_otaku">Anime, Manga &amp; Otaku Culture</option>
                      <option value="daily_spoken">Giao tiếp thân mật đời thường</option>
                      <option value="kansai_dialect">Phương ngữ Kansai (Kansai-ben)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Biến thể &amp; Từ liên quan (Từ đồng nghĩa)
                    </label>
                    <input
                      type="text"
                      value={variations}
                      onChange={(e) => setVariations(e.target.value)}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40"
                      placeholder="VD: エモみ, エモさ, 感動的, 沼る..."
                    />
                  </div>
                </div>

                {/* 9. Cảnh báo ngữ cảnh sử dụng (Linguistic Register Caution) */}
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 text-xs">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" />
                  <span>
                    <strong>Lưu ý ngữ cảnh:</strong> Từ lóng khẩu ngữ chỉ phù hợp trong giao tiếp thân mật. Tránh dùng trong văn bản học thuật hoặc giao tiếp công sở (Keigo).
                  </span>
                </div>
              </div>

              {/* Footer Actions (Neo ở đáy, thẳng hàng với cột trái) */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                {/* Nút từ trước */}
                <button
                  type="button"
                  onClick={() => setActiveWordIndex((prev) => Math.max(0, prev - 1))}
                  disabled={activeWordIndex === 0}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Từ trước</span>
                </button>

                <div className="flex items-center gap-2.5 ml-auto">
                  {/* Bỏ qua tạm thời */}
                  {activeWordIndex < candidates.length - 1 && (
                    <button
                      type="button"
                      onClick={() => setActiveWordIndex((prev) => prev + 1)}
                      className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
                    >
                      Bỏ qua tạm thời →
                    </button>
                  )}

                  {/* Nút duyệt chính */}
                  <button
                    type="button"
                    onClick={handleSaveAndNext}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold shadow-md shadow-[#5B8267]/25 transition-all min-h-[44px] cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Lưu &amp; Duyệt từ này (Sang từ tiếp →)</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-12 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white/50 dark:bg-[#151f28]/50 space-y-3">
          <CheckCircle2 className="w-10 h-10 text-[#5B8267] mx-auto" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
            Không còn từ nào trong thể loại này
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Toàn bộ từ vựng đã được thẩm định hoặc thể loại này chưa phát hiện từ OOV mới.
          </p>
          <button
            type="button"
            onClick={onBackToCategories}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B8267] text-white text-xs font-bold shadow transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại danh sách thể loại</span>
          </button>
        </div>
      )}
    </div>
  );
}
