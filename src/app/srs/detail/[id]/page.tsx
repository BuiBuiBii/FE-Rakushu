"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Volume2,
  TrendingUp,
  TrendingDown,
  BrainCircuit,
  BookOpen,
  Video,
  Clock,
  Sparkles,
  Flame,
  CheckCircle2,
  Play,
  Activity,
  AlertTriangle,
  Ban,
  Layers,
  ChevronRight,
  ChevronDown,
  Loader2,
  Calendar,
  PlayCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import toast, { Toaster } from "react-hot-toast";
import { SavedSrsWord, VideoContextClip } from "@/types/srs";
import { SavedItemScheduleDto } from "@/types/srs-api";
import { srsApi } from "@/api/srs.api";
import { mapSrsCardToSavedWord } from "@/lib/srs-mapper";
import {
  savePendingFlashcardLaunch,
  savePendingQuizLaunch,
} from "@/lib/srs-launch";
import {
  buildWordVariationTimeline,
  buildTimelineFromBackendSchedule,
  SrsWordHistoryEvent,
} from "@/lib/srs-word-history";
import {
  formatVideoLessonTitle,
  batchGetVideoThumbnails,
} from "@/services/video-thumbnail-service";
import { MOCK_SAVED_SRS_WORDS } from "@/services/srs-data";
import { EmbeddedVideoClip } from "@/components/srs/quiz/embedded-video-clip";

function formatHistoryDate(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const now = new Date();
    const isToday =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    if (isToday) {
      return `Hôm nay, ${hh}:${mm}`;
    }
    const dd = String(d.getDate()).padStart(2, "0");
    const mo = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    return `${dd}/${mo}/${yyyy} ${hh}:${mm}`;
  } catch {
    return dateStr;
  }
}

export default function SrsWordDetailPage() {
  const params = useParams();
  const router = useRouter();
  const rawId = Array.isArray(params?.id) ? params.id[0] : (params?.id as string) || "";
  const wordId = decodeURIComponent(rawId);

  const [word, setWord] = useState<SavedSrsWord | null>(null);
  const [scheduleData, setScheduleData] = useState<SavedItemScheduleDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activePointIndex, setActivePointIndex] = useState<number | null>(null);
  const [selectedClipIndex, setSelectedClipIndex] = useState<number>(0);
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);

  // Tải thông tin từ vựng từ Backend API hoặc danh mục cục bộ
  useEffect(() => {
    let isCancelled = false;

    async function loadWord() {
      setIsLoading(true);
      setError(null);
      setScheduleData(null);

      const applyLoadedItem = (
        dto: Parameters<typeof mapSrsCardToSavedWord>[0],
        schedule: SavedItemScheduleDto | null
      ) => {
        const latestReviewAt =
          schedule?.reviewHistory && schedule.reviewHistory.length > 0
            ? [...schedule.reviewHistory].sort(
                (a, b) =>
                  new Date(b.reviewedAt).getTime() - new Date(a.reviewedAt).getTime()
              )[0].reviewedAt
            : undefined;

        const mergedDto = schedule
          ? {
              ...dto,
              dueAt: schedule.dueAt ?? dto.dueAt,
              intervalDays: schedule.currentIntervalDays,
              easinessFactor: schedule.currentEasinessFactor,
              repetitions: schedule.currentRepetitions,
              lapses: schedule.currentLapses,
              ...(latestReviewAt ? { lastReviewedAt: latestReviewAt } : {}),
            }
          : dto;

        const mapped = mapSrsCardToSavedWord(mergedDto);
        setScheduleData(schedule);
        setWord(mapped);
        setIsLoading(false);

        const videoIds = Array.from(
          new Set(
            [mapped.videoId, ...(mapped.videoClips?.map((c) => c.videoId) || [])].filter(
              (id): id is string =>
                typeof id === "string" &&
                id.length > 0 &&
                id !== "default-video" &&
                !id.startsWith("mock-")
            )
          )
        );
        if (videoIds.length > 0) {
          batchGetVideoThumbnails(videoIds).then((thumbMap) => {
            if (isCancelled) return;
            setWord((prev) => {
              if (!prev) return prev;
              const updatedClips = prev.videoClips?.map((c) => ({
                ...c,
                videoThumbnail:
                  (c.videoId && thumbMap[c.videoId]) ||
                  thumbMap[prev.videoId] ||
                  c.videoThumbnail,
              }));
              return {
                ...prev,
                videoThumbnail: thumbMap[prev.videoId] || prev.videoThumbnail,
                videoClips: updatedClips || prev.videoClips,
              };
            });
          });
        }
      };

      try {
        // 1. Gọi song song Chi tiết từ vựng + Lịch SM-2 & Audit Log (GET /api/srs/saved-items/{id} & /api/srs/schedules/{id})
        const [itemDto, scheduleDto] = await Promise.all([
          srsApi.getSavedItemById(wordId).catch(() => null),
          srsApi.getSavedItemSchedule(wordId).catch(() => null),
        ]);
        if (!isCancelled && itemDto) {
          applyLoadedItem(itemDto, scheduleDto);
          return;
        }

        // 2. Fallback: Tìm trong danh sách saved-items từ API (nếu URL truyền expression) rồi nạp detail + schedule
        const allItems = await srsApi.getSavedItems().catch(() => []);
        const matchedApi = allItems.find(
          (it) => it.id === wordId || it.expression === wordId
        );
        if (!isCancelled && matchedApi) {
          const [detailDto, matchedSchedule] = await Promise.all([
            srsApi.getSavedItemById(matchedApi.id).catch(() => null),
            srsApi.getSavedItemSchedule(matchedApi.id).catch(() => null),
          ]);
          if (!isCancelled) {
            applyLoadedItem(detailDto || matchedApi, matchedSchedule);
          }
          return;
        }

        // 2b. Fallback nâng cao: Nếu URL là quizItemId (do người dùng click từ lượt Quiz), tra ngược từ câu hỏi Quiz gần nhất
        try {
          const recentAttempts = await srsApi.getAttempts({ pageSize: 10 }).catch(() => null);
          if (recentAttempts?.items) {
            for (const att of recentAttempts.items) {
              const attResult = await srsApi.getAttemptResult(att.id).catch(() => null);
              const foundAns = attResult?.answers?.find((a) => a.itemId === wordId);
              if (foundAns) {
                const targetWord =
                  foundAns.mediaMetadata?.targetWord ||
                  foundAns.question?.match(/「([^」]+)」/)?.[1] ||
                  foundAns.feedback?.match(/「([^」]+)」/)?.[1] ||
                  foundAns.explanation?.match(/「([^」]+)」/)?.[1];
                if (targetWord) {
                  const matchedByWord = allItems.find(
                    (it) => it.expression === targetWord || it.reading === targetWord
                  );
                  if (matchedByWord) {
                    const [detailDto, matchedSchedule] = await Promise.all([
                      srsApi.getSavedItemById(matchedByWord.id).catch(() => null),
                      srsApi.getSavedItemSchedule(matchedByWord.id).catch(() => null),
                    ]);
                    if (!isCancelled) {
                      applyLoadedItem(detailDto || matchedByWord, matchedSchedule);
                    }
                    return;
                  }
                }
              }
            }
          }
        } catch {}

        // 3. Fallback: Tìm trong MOCK_SAVED_SRS_WORDS (offline / dev mode)
        const mockMatched = MOCK_SAVED_SRS_WORDS.find(
          (w) => w.id === wordId || w.word === wordId
        );
        if (!isCancelled && mockMatched) {
          setWord(mockMatched);
          setIsLoading(false);
          return;
        }

        if (!isCancelled) {
          setError(`Không tìm thấy thẻ từ vựng với mã "${wordId}".`);
          setIsLoading(false);
        }
      } catch (err: any) {
        if (!isCancelled) {
          console.error("Lỗi khi tải chi tiết từ vựng SRS:", err);
          setError("Không thể kết nối đến máy chủ để tải dữ liệu.");
          setIsLoading(false);
        }
      }
    }

    if (wordId) {
      loadWord();
    } else {
      setError("Mã từ vựng không hợp lệ.");
      setIsLoading(false);
    }

    return () => {
      isCancelled = true;
    };
  }, [wordId]);

  // Xây dựng dòng thời gian biến thiên của từ vựng (ưu tiên Audit Log thật từ GET /api/srs/schedules/{id})
  const variation = useMemo(() => {
    if (!word) {
      return {
        events: [],
        latestDelta: 0,
        latestSource: null,
        latestReasonShort: "",
      };
    }
    if (scheduleData) {
      return buildTimelineFromBackendSchedule(word, scheduleData);
    }
    return buildWordVariationTimeline(word);
  }, [word, scheduleData]);

  // Danh sách các video ngữ cảnh bài học của từ vựng
  const availableClips: VideoContextClip[] = useMemo(() => {
    if (word?.videoClips && word.videoClips.length > 0) {
      return word.videoClips;
    }
    if (word) {
      const lessonTitle = formatVideoLessonTitle(word.videoTitle).displayTitle;
      return [
        {
          id: `${word.id}-clip-1`,
          videoId: word.videoId || "default-video",
          videoTitle: lessonTitle,
          seriesTitle: lessonTitle.split("·")[0]?.trim() || "Kho bài học",
          videoThumbnail: word.videoThumbnail || "",
          videoUrl: "",
          startTimeSeconds: 0,
          endTimeSeconds: 5,
          timestamp: word.timestamp || "00:00",
          clipInterval: `Clip ${word.timestamp || "00:00"}`,
          loopStart: `${word.timestamp || "00:00"}.0`,
          loopEnd: `${word.timestamp || "00:05"}.0`,
          subtitleJp: word.word,
          sentenceTokens: [{ text: word.word, isTargetWord: true }],
          sentenceRomaji: word.reading,
          sentenceVi: word.meaning,
          sourceType: "anime" as const,
        },
      ];
    }
    return [];
  }, [word]);

  const activeClip = availableClips[selectedClipIndex] || availableClips[0];
  const lessonInfo = formatVideoLessonTitle(activeClip?.videoTitle || word?.videoTitle);

  // Chuẩn bị dữ liệu cho biểu đồ đường (sắp xếp từ quá khứ đến hiện tại)
  const graphPoints = useMemo(() => {
    if (!word) return [];
    const list = [...variation.events].reverse();
    if (list.length === 0) {
      const initScore = word.sm2State?.retentionScore ?? 20;
      return [
        {
          id: "init",
          score: initScore,
          label: "Khởi tạo",
          source: "saved",
          date: word.savedDate || "Hôm nay",
          note: "Lưu từ vựng ban đầu từ video bài học",
          delta: 0,
        },
      ];
    }
    return list.map((ev) => ({
      id: ev.id,
      score: ev.newRetention,
      label:
        ev.source === "quiz"
          ? "Quiz"
          : ev.source === "flashcard"
          ? "Flashcard"
          : "Lưu từ",
      source: ev.source,
      date: formatHistoryDate(ev.timestamp),
      note: ev.detailNote || ev.actionLabel,
      delta: ev.deltaRetention,
    }));
  }, [word, variation.events]);

  const handleSpeak = useCallback(() => {
    if (!word) return;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(word.word);
      u.lang = "ja-JP";
      u.rate = 0.85;
      window.speechSynthesis.speak(u);
    }
  }, [word]);

  const handlePracticeFlashcard = useCallback(() => {
    if (!word) return;
    const isDue =
      word.isDue ||
      word.dueStatus === "due_today" ||
      word.dueStatus === "overdue";
    savePendingFlashcardLaunch({
      itemIds: [word.id],
      dueWordIds: isDue ? [word.id] : [],
    });
    router.push("/srs/flashcards");
  }, [word, router]);

  const handlePracticeQuiz = useCallback(async () => {
    if (!word) return;
    try {
      const activeList = await srsApi.getSavedItems({ isActive: true });
      const activeMapped = activeList.map((card) => mapSrsCardToSavedWord(card));
      const companions = activeMapped
        .filter((w) => w.id !== word.id)
        .slice(0, 2);
      const quizWords = [word, ...companions];
      const uniqueIds = Array.from(new Set(quizWords.map((w) => w.id)));

      if (uniqueIds.length < 2) {
        toast.error("Cần có tối thiểu 2 từ vựng đang kích hoạt trong sổ tay để tạo đề Quiz trắc nghiệm!");
        return;
      }

      const dueWordIds = quizWords
        .filter(
          (w) =>
            w.isDue ||
            w.dueStatus === "due_today" ||
            w.dueStatus === "overdue"
        )
        .map((w) => w.id);

      savePendingQuizLaunch({
        itemIds: uniqueIds,
        dueWordIds,
        mode: "exam",
      });
      router.push("/srs/quiz");
    } catch {
      toast.error("Không thể khởi tạo bài kiểm tra Quiz. Vui lòng thử lại!");
    }
  }, [word, router]);

  // Loading skeleton state
  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center animate-spin">
            <Loader2 className="w-7 h-7" />
          </div>
          <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
            Đang tải dữ liệu từ vựng & phân tích SM-2...
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !word) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-4 shadow-xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-black text-slate-900 dark:text-white">
            Không tìm thấy từ vựng
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {error || "Từ vựng này có thể đã bị xóa hoặc chưa được lưu vào Sổ tay ôn tập."}
          </p>
          <div className="pt-2">
            <Link
              href="/srs"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold transition-all shadow-md active:scale-95"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay lại Sổ tay SRS</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const reps = word.sm2State?.repetitions ?? 0;
  const intervalDays =
    typeof word.sm2State?.intervalDays === "number"
      ? word.sm2State.intervalDays
      : reps >= 3
      ? 6
      : 1;
  const easeFactor = word.sm2State?.easeFactor ?? 2.5;
  const retentionScore = word.sm2State?.retentionScore ?? 20;
  const isLeech =
    word.tags?.includes("Cần củng cố") ||
    easeFactor <= 1.3 ||
    word.dueStatus === "overdue";

  // Tọa độ SVG cho biểu đồ đường (Kéo xuống vừa vặn màn hình, loại bỏ khoảng trắng thừa)
  const svgWidth = 850;
  const svgHeight = 270;
  const paddingX = 45;
  const paddingTop = 22;
  const paddingBottom = 34;
  const plotWidth = svgWidth - paddingX * 2;
  const plotHeight = svgHeight - paddingTop - paddingBottom;

  const pointsCount = Math.max(1, graphPoints.length);
  const coords = graphPoints.map((pt, idx) => {
    const x =
      pointsCount === 1
        ? svgWidth / 2
        : paddingX + (idx / (pointsCount - 1)) * plotWidth;
    const normalizedScore = Math.max(0, Math.min(100, pt.score));
    const y = paddingTop + plotHeight - (normalizedScore / 100) * plotHeight;
    return { ...pt, x, y };
  });

  const pathD =
    coords.length === 1
      ? `M ${paddingX} ${coords[0].y} L ${svgWidth - paddingX} ${coords[0].y}`
      : coords.reduce((acc, pt, i) => {
          if (i === 0) return `M ${pt.x} ${pt.y}`;
          const prev = coords[i - 1];
          const cx1 = prev.x + (pt.x - prev.x) / 2;
          const cy1 = prev.y;
          const cx2 = prev.x + (pt.x - prev.x) / 2;
          const cy2 = pt.y;
          return `${acc} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${pt.x} ${pt.y}`;
        }, "");

  const areaD =
    coords.length === 1
      ? `M ${paddingX} ${coords[0].y} L ${svgWidth - paddingX} ${coords[0].y} L ${
          svgWidth - paddingX
        } ${paddingTop + plotHeight} L ${paddingX} ${
          paddingTop + plotHeight
        } Z`
      : `${pathD} L ${coords[coords.length - 1].x} ${
          paddingTop + plotHeight
        } L ${coords[0].x} ${paddingTop + plotHeight} Z`;

  return (
    <div className="w-full space-y-3 pb-2 pt-0 animate-in fade-in duration-300">
      <div className="w-full max-w-[1500px] mx-auto space-y-3">
        {/* ── BREADCRUMB: ĐỒNG BỘ PHONG CÁCH CHUNG, BỎ PHẦN TIẾNG NHẬT TRÊN BREADCRUMB THEO YÊU CẦU ── */}
        <nav aria-label="Breadcrumb" className="py-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Link
              href="/srs"
              className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors group font-semibold"
            >
              <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
              <span>Quay lại Sổ tay SRS</span>
            </Link>
            <span className="text-slate-300 dark:text-slate-700">/</span>
            <span className="font-bold text-slate-900 dark:text-white">Chi tiết từ vựng</span>
          </div>
        </nav>

        {/* ══════════════════════════════════════════════════════════════════════
            TẦNG 1: 3 KHỐI TRÊN CÙNG (ĐƯA PHẦN TRÊN LÊN, KẾT THÚC NGAY ĐƯỜNG CHIA ~260PX)
            - Ô 1: THÔNG TIN TỪ VỰNG & CÁC VIDEO NGỮ CẢNH BÀI HỌC (4 CỘT)
            - Ô 2: Ô VIDEO NGỮ CẢNH GỌN GÀNG, ĐỦ 3 NÚT CONTROL (4 CỘT)
            - Ô 3: 4 THẺ CHỈ SỐ CỦA TỪ VỰNG SRS (2X2 GRID, GỌN GÀNG VỪA VẶN)
            ══════════════════════════════════════════════════════════════════════ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
          {/* ── Ô 1 (4 CỘT): TỪ VỰNG & CÁC VIDEO NGỮ CẢNH BÀI HỌC ── */}
          <div className="lg:col-span-4 xl:col-span-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-3 sm:p-3.5 shadow-xs flex flex-col justify-between gap-2">
            {/* Phần Đầu: Kanji + Loa ngang hàng, Nghĩa, Badge trạng thái */}
            <div className="space-y-1">
              {/* Hàng 1: Kanji giảm cỡ vừa vặn + Loa phát âm nằm ngay ngang hàng */}
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight truncate">
                  {word.word}
                </h1>
                <button
                  type="button"
                  onClick={handleSpeak}
                  className="w-6 h-6 rounded-lg bg-[#5B8267]/15 hover:bg-[#5B8267] text-[#5B8267] hover:text-white dark:bg-emerald-500/20 dark:text-emerald-400 dark:hover:bg-emerald-600 dark:hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-2xs shrink-0"
                  title="Nghe phát âm tiếng Nhật chuẩn"
                >
                  <Volume2 className="w-3 h-3" />
                </button>
              </div>

              {/* Hàng 2: Nghĩa tiếng Việt */}
              <p className="text-xs text-slate-600 dark:text-slate-300 font-medium line-clamp-1">
                {word.meaning}
              </p>

              {/* Hàng 3: Badge trạng thái đưa xuống dưới, có whitespace-nowrap để KHÔNG BAO GIỜ bị xuống dòng */}
              <div className="pt-0.5">
                {word.status === "Suspended" ? (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 whitespace-nowrap">
                    <Ban className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                    <span>Tạm hoãn</span>
                  </span>
                ) : isLeech ? (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 whitespace-nowrap">
                    <Flame className="w-2.5 h-2.5 fill-current shrink-0" />
                    <span>Cần củng cố ({intervalDays} ngày)</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 whitespace-nowrap">
                    <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                    <span>{word.dueText || `Đang học (${reps}/3 • ${intervalDays} ngày)`}</span>
                  </span>
                )}
              </div>
            </div>

            {/* Danh sách Các video bài học chứa từ này: gọn gàng, vừa vặn không bị thừa khoảng trắng */}
            <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 space-y-1 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Layers className="w-3 h-3 text-[#5B8267]" />
                  <span>Các video bài học ({availableClips.length})</span>
                </span>
                <span className="text-[9.5px] text-slate-400 font-mono">
                  Bấm để chuyển
                </span>
              </div>

              <div className="p-0.5 space-y-1 max-h-[95px] overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
                {availableClips.map((clip, idx) => {
                  const isSelected = idx === selectedClipIndex;
                  const clipLesson = formatVideoLessonTitle(clip.videoTitle).displayTitle;
                  return (
                    <div
                      key={clip.id || `clip-item-${idx}`}
                      onClick={() => {
                        setSelectedClipIndex(idx);
                      }}
                      className={`px-2.5 py-1.5 rounded-xl border text-xs transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        isSelected
                          ? "bg-[#5B8267]/10 dark:bg-emerald-950/30 border-[#5B8267] ring-1 ring-[#5B8267]"
                          : "bg-slate-50/80 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-800 hover:border-[#5B8267]/50"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        <div
                          className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 ${
                            isSelected
                              ? "bg-[#5B8267] text-white"
                              : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                          }`}
                        >
                          <Play className="w-2.5 h-2.5 fill-current ml-0.2" />
                        </div>
                        <span className="text-[10.5px] font-bold text-slate-800 dark:text-slate-100 truncate">
                          {clipLesson}
                        </span>
                      </div>
                      <span className="text-[9.5px] font-mono text-slate-400 shrink-0 whitespace-nowrap pl-1">
                        {clip.timestamp || "00:00"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ── Ô 2 (4 CỘT): Ô VIDEO NGỮ CẢNH GỌN GÀNG, KHÔNG BỊ TRÀN XUỐNG DƯỚI ── */}
          <div className="lg:col-span-4 xl:col-span-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-3 sm:p-3.5 shadow-xs flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Video className="w-3 h-3 text-[#5B8267]" />
                <span>Video ngữ cảnh bài học</span>
              </span>
              <span className="px-2 py-0.5 rounded-full text-[9.5px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                {activeClip?.timestamp || "00:00"}
              </span>
            </div>

            {/* Trình phát Video bài học với 3 nút điều khiển thiết yếu (Đã bỏ hoàn toàn nút Play to ở giữa video) */}
            <div className="w-full">
              {activeClip ? (
                <div className="w-full">
                  <EmbeddedVideoClip
                    key={activeClip.id || `clip-${selectedClipIndex}`}
                    clip={activeClip}
                    targetWord={word.word}
                    autoPlay={false}
                    minimalControls={true}
                    hideCenterPlayButton={true}
                  />
                </div>
              ) : (
                <div className="relative w-full aspect-video max-h-[170px] rounded-2xl overflow-hidden bg-slate-950 border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center justify-center text-slate-500 mx-auto">
                  <Video className="w-7 h-7" />
                </div>
              )}
            </div>

            {/* Phụ đề song ngữ dưới Video: gọn gàng đồng bộ ở cả trạng thái phát và xem trước */}
            <div className="p-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-0.5">
              <p className="text-[10.5px] font-bold text-slate-800 dark:text-slate-100 truncate">
                {activeClip?.subtitleJp || activeClip?.originalSentence || word.word}
              </p>
              <p className="text-[9.5px] text-slate-500 dark:text-slate-400 truncate">
                {activeClip?.sentenceVi || activeClip?.translatedSentence || word.meaning}
              </p>
            </div>
          </div>

          {/* ── Ô 3 (4 CỘT): 4 THẺ CHỈ SỐ CỦA TỪ VỰNG SRS (2X2 GRID, THOÁNG ĐÃNG, KHÔNG BỊ KÉO CAO) ── */}
          <div className="lg:col-span-4 xl:col-span-4 grid grid-cols-2 grid-rows-2 gap-2">
            {/* THẺ 1: ĐỘ NHỚ HIỆN TẠI */}
            <div className="p-2.5 sm:p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col justify-between">
              <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                Độ nhớ hiện tại
              </span>
              <div className="flex items-baseline gap-1 my-0.5">
                <span className="text-xl sm:text-2xl font-black font-mono text-slate-900 dark:text-white">
                  {retentionScore}%
                </span>
                {variation.latestDelta > 0 ? (
                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                    +{variation.latestDelta}%
                  </span>
                ) : variation.latestDelta < 0 ? (
                  <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400">
                    {variation.latestDelta}%
                  </span>
                ) : null}
              </div>
              <p className="text-[9.5px] text-slate-400 truncate" title="Khả năng nhớ từ lúc này">
                Khả năng nhớ từ lúc này
              </p>
            </div>

            {/* THẺ 2: CHU KỲ ÔN TẬP */}
            <div className="p-2.5 sm:p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col justify-between">
              <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                Chu kỳ ôn tập
              </span>
              <div className="flex items-baseline gap-1 my-0.5">
                <span className="text-xl sm:text-2xl font-black font-mono text-slate-900 dark:text-white">
                  {intervalDays}
                </span>
                <span className="text-xs font-medium text-slate-500">ngày</span>
              </div>
              <p className="text-[9.5px] text-slate-400 truncate" title="Thời gian đến lần ôn tiếp theo">
                Thời gian đến lần ôn tiếp theo
              </p>
            </div>

            {/* THẺ 3: TIẾN ĐỘ NHỚ VỮNG */}
            <div className="p-2.5 sm:p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col justify-between">
              <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                Tiến độ nhớ vững
              </span>
              <div className="flex items-baseline gap-1 my-0.5">
                <span className="text-xl sm:text-2xl font-black font-mono text-slate-900 dark:text-white">
                  {reps}/3
                </span>
                <span className="text-xs font-medium text-slate-500">lần đúng</span>
              </div>
              <p className="text-[9.5px] text-slate-400 truncate" title="Đúng 3 lần sẽ thuộc hẳn từ này">
                Đúng 3 lần sẽ thuộc hẳn từ này
              </p>
            </div>

            {/* THẺ 4: HỆ SỐ GHI NHỚ (EF) */}
            <div className="p-2.5 sm:p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col justify-between">
              <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                Hệ số ghi nhớ (EF)
              </span>
              <div className="flex items-baseline gap-1 my-0.5">
                <span className="text-xl sm:text-2xl font-black font-mono text-[#5B8267] dark:text-emerald-400">
                  {easeFactor.toFixed(2)}
                </span>
                <span className="text-[9.5px] text-slate-400">(SM-2)</span>
              </div>
              <p className="text-[9.5px] text-slate-400 truncate" title="Điểm càng cao từ càng dễ nhớ">
                Điểm càng cao từ càng dễ nhớ
              </p>
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════════
            TẦNG 2: Ở DƯỚI LÀ BIỂU ĐỒ (GRAPH) KẾ BÊN LÀ LỊCH SỬ CÁC PHIÊN ÔN TẬP
            - ĐƯỢC KÉO LÊN SÁT ĐƯỜNG CHIA, KHÔNG BỊ TRƯỢT/CUỘN TRANG (NO SCROLL)
            - BIỂU ĐỒ GRAPH (7 CỘT TRÊN LG, 8 CỘT TRÊN XL)
            - LỊCH SỬ CÁC PHIÊN ÔN TẬP (5 CỘT TRÊN LG, 4 CỘT TRÊN XL)
            ══════════════════════════════════════════════════════════════════════ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
          {/* ── BIỂU ĐỒ GRAPH (7-8 CỘT - TRÁI): KÉO XUỐNG VỪA VẶN MÀN HÌNH, KHÔNG BỊ THỪA TRANG ── */}
          <div className="lg:col-span-7 xl:col-span-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-3.5 sm:p-4.5 shadow-xs flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h2 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                    Đường cong biến thiên độ nhớ (Graph)
                  </h2>
                  <p className="text-[10px] text-slate-400">
                    Mô hình Ebbinghaus kết hợp thuật toán SM-2
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 text-[10px] font-semibold text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-0.5 bg-emerald-500 rounded" />
                  <span>≥80% bền vững</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#5B8267]" />
                  <span>Mốc ghi nhận</span>
                </span>
              </div>
            </div>

            {/* Khung Biểu Đồ SVG Kéo Xuống Để Không Bị Thừa Trang */}
            <div className="relative w-full h-[275px] sm:h-[295px] xl:h-[315px] bg-slate-50/70 dark:bg-slate-950/60 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-2 overflow-hidden shadow-2xs">
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                className="w-full h-full overflow-visible"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="detail-retention-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#5B8267" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#5B8267" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {/* Đường lưới ngang: 100%, 80%, 50%, 20%, 0% */}
                {[100, 80, 50, 20, 0].map((val) => {
                  const y = paddingTop + plotHeight - (val / 100) * plotHeight;
                  const isThreshold = val === 80;
                  return (
                    <g key={`grid-line-${val}`}>
                      <line
                        x1={paddingX}
                        y1={y}
                        x2={svgWidth - paddingX}
                        y2={y}
                        stroke={isThreshold ? "#10b981" : "#e2e8f0"}
                        strokeDasharray={isThreshold ? "4 3" : "2 2"}
                        strokeWidth={isThreshold ? 1.5 : 0.75}
                        className={
                          isThreshold
                            ? "opacity-75"
                            : "opacity-40 dark:opacity-15"
                        }
                      />
                      <text
                        x={paddingX - 8}
                        y={y + 3.5}
                        textAnchor="end"
                        fontSize="9.5"
                        fill={isThreshold ? "#059669" : "#94a3b8"}
                        fontWeight={isThreshold ? "bold" : "normal"}
                        fontFamily="monospace"
                      >
                        {val}%
                      </text>
                    </g>
                  );
                })}

                {/* Vùng Gradient bên dưới đường line */}
                <path d={areaD} fill="url(#detail-retention-grad)" />

                {/* Đường cong Line Chart chính */}
                <path
                  d={pathD}
                  fill="none"
                  stroke="#5B8267"
                  strokeWidth="2.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Các điểm nút (Data Points) */}
                {coords.map((pt, idx) => {
                  const isHovered = activePointIndex === idx;
                  const pointColor =
                    pt.source === "quiz"
                      ? "#5B8267"
                      : pt.source === "flashcard"
                      ? "#0284c7"
                      : "#6366f1";

                  return (
                    <g
                      key={`point-${pt.id}-${idx}`}
                      className="cursor-pointer group"
                      onMouseEnter={() => setActivePointIndex(idx)}
                      onMouseLeave={() => setActivePointIndex(null)}
                    >
                      {isHovered && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="10"
                          fill={pointColor}
                          opacity="0.25"
                          className="animate-ping"
                        />
                      )}

                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isHovered ? "6" : "4"}
                        fill={pointColor}
                        stroke="#ffffff"
                        strokeWidth="2"
                        className="transition-all"
                      />

                      {/* Nhãn điểm % ngay trên đầu */}
                      <text
                        x={pt.x}
                        y={pt.y - 8}
                        textAnchor="middle"
                        fontSize="9.5"
                        fontFamily="monospace"
                        fontWeight="bold"
                        fill={isHovered ? "#5B8267" : "#334155"}
                        className="dark:fill-slate-200 select-none"
                      >
                        {pt.score}%
                      </text>

                      {/* Nhãn nguồn bên dưới trục X */}
                      <text
                        x={pt.x}
                        y={svgHeight - 12}
                        textAnchor="middle"
                        fontSize="9"
                        fontWeight="700"
                        fill="#64748b"
                        className="select-none"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {/* Tooltip khi hover vào điểm trên biểu đồ */}
              {activePointIndex !== null && coords[activePointIndex] && (
                <div
                  className="absolute pointer-events-none z-20 px-2.5 py-1.5 rounded-xl bg-slate-900/95 text-white text-[11px] shadow-xl backdrop-blur-xs space-y-0.5 border border-slate-700 animate-in fade-in duration-150"
                  style={{
                    left: `${Math.min(
                      85,
                      Math.max(
                        15,
                        (coords[activePointIndex].x / svgWidth) * 100
                      )
                    )}%`,
                    top: "10px",
                    transform: "translateX(-50%)",
                  }}
                >
                  <div className="flex items-center gap-1.5 font-bold">
                    <span>{coords[activePointIndex].label}</span>
                    <span className="font-mono text-emerald-400">
                      {coords[activePointIndex].score}%
                    </span>
                    {coords[activePointIndex].delta !== 0 && (
                      <span
                        className={
                          coords[activePointIndex].delta > 0
                            ? "text-emerald-300"
                            : "text-rose-300"
                        }
                      >
                        ({coords[activePointIndex].delta > 0 ? "+" : ""}
                        {coords[activePointIndex].delta}%)
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-300 line-clamp-1">
                    {coords[activePointIndex].note}
                  </p>
                  <p className="text-[9px] text-slate-400 font-mono">
                    {coords[activePointIndex].date}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* ── BẢNG LỊCH SỬ CÁC PHIÊN ÔN TẬP (5 CỘT TRÊN LG, 4 CỘT TRÊN XL - PHẢI - KẾ BÊN BIỂU ĐỒ) ── */}
          <div className="lg:col-span-5 xl:col-span-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-3.5 sm:p-4.5 shadow-xs flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Lịch sử các phiên ôn tập (History)</span>
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                {variation.events.length} mốc ghi nhận
              </span>
            </div>

            {variation.events.length === 0 ? (
              <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 text-center text-slate-400 space-y-1 my-auto">
                <Clock className="w-5 h-5 mx-auto text-slate-300 dark:text-slate-600" />
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Từ vựng mới lưu từ Video bài học
                </p>
                <p className="text-[10px] max-w-xs mx-auto">
                  Làm bài Quiz hoặc Flashcard để thuật toán ghi nhận mốc biến thiên đầu tiên.
                </p>
              </div>
            ) : (
              <div className="space-y-2 h-[275px] sm:h-[295px] xl:h-[315px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
                {variation.events.map((ev, idx) => {
                  const eventKey = ev.id || `ev-${idx}`;
                  const isExpanded = expandedHistoryId === eventKey;
                  const isQuiz = ev.source === "quiz";
                  const isFlashcard = ev.source === "flashcard";
                  const isSaved = ev.source === "saved";

                  return (
                    <div
                      key={eventKey}
                      onClick={() =>
                        setExpandedHistoryId((prev) =>
                          prev === eventKey ? null : eventKey
                        )
                      }
                      className={cn(
                        "p-2.5 sm:p-3 rounded-xl border transition-all cursor-pointer select-none",
                        isExpanded
                          ? "bg-slate-50 dark:bg-slate-800/80 border-[#5B8267]/60 shadow-2xs"
                          : "bg-slate-50/90 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-800 hover:border-[#5B8267]/40"
                      )}
                      title={isExpanded ? "Bấm để thu gọn" : "Bấm để xem đầy đủ thông tin"}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-2xs mt-0.5 ${
                              isQuiz
                                ? "bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400"
                                : isFlashcard
                                ? "bg-sky-500/15 text-sky-600 dark:text-sky-400"
                                : "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400"
                            }`}
                          >
                            {isQuiz ? (
                              <BrainCircuit className="w-4 h-4" />
                            ) : isFlashcard ? (
                              <BookOpen className="w-4 h-4" />
                            ) : (
                              <Video className="w-4 h-4" />
                            )}
                          </div>

                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                                {ev.actionLabel ||
                                  (isQuiz
                                    ? "Bài kiểm tra Quiz"
                                    : isFlashcard
                                    ? "Ôn Flashcard"
                                    : "Khởi tạo từ Video")}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">
                                {formatHistoryDate(ev.timestamp)}
                              </span>
                            </div>

                            {/* Dòng tóm tắt (chỉ hiện khi chưa xổ xuống) */}
                            {!isExpanded && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug line-clamp-1">
                                {ev.detailNote}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Điểm số & Delta thay đổi + Mũi tên chỉ thị xổ xuống */}
                        <div className="flex items-center gap-2 sm:flex-col sm:items-end shrink-0 pl-10 sm:pl-0">
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] font-mono font-bold text-slate-400">
                                Độ nhớ:
                              </span>
                              <span className="text-xs font-mono font-black text-slate-800 dark:text-slate-100">
                                {ev.newRetention}%
                              </span>
                            </div>

                            <ChevronDown
                              className={cn(
                                "w-3.5 h-3.5 text-slate-400 transition-transform duration-200",
                                isExpanded && "rotate-180 text-[#5B8267]"
                              )}
                            />
                          </div>

                          {isSaved ? (
                            <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 text-[9.5px] bg-indigo-50 dark:bg-indigo-950/60 px-1.5 py-0.2 rounded border border-indigo-200/60 dark:border-indigo-800/60">
                              Khởi tạo {ev.newRetention}%
                            </span>
                          ) : ev.deltaRetention >= 0 ? (
                            <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-[9.5px] bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.2 rounded border border-emerald-200/60 dark:border-emerald-800/60">
                              ▲ +{ev.deltaRetention}%
                            </span>
                          ) : (
                            <span className="font-mono font-bold text-rose-600 dark:text-rose-400 text-[9.5px] bg-rose-50 dark:bg-rose-950/60 px-1.5 py-0.2 rounded border border-rose-200/60 dark:border-rose-800/60">
                              ▼ {ev.deltaRetention}%
                            </span>
                          )}
                        </div>
                      </div>

                      {/* PHẦN XỔ XUỐNG Ở TRONG THẺ: Hiển thị đầy đủ thông tin bị "..." trước đó */}
                      {isExpanded && (
                        <div className="mt-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-700/60 space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-150">
                          <p className="text-[11.5px] text-slate-800 dark:text-slate-100 leading-relaxed font-medium">
                            {ev.detailNote}
                          </p>
                          <div className="flex items-center gap-3 text-[10px] text-slate-400 flex-wrap pt-0.5">
                            <span>
                              Nguồn:{" "}
                              <b className="text-slate-600 dark:text-slate-300">
                                {isQuiz
                                  ? "Bài kiểm tra Quiz"
                                  : isFlashcard
                                  ? "Flashcard ngữ cảnh"
                                  : "Lưu từ video bài học"}
                              </b>
                            </span>
                            <span>
                              Thời điểm:{" "}
                              <b className="text-slate-600 dark:text-slate-300 font-mono">
                                {formatHistoryDate(ev.timestamp)}
                              </b>
                            </span>
                          </div>
                        </div>
                      )}

                      {(isQuiz || isFlashcard) && ev.sessionId && (
                        <div className="mt-2 pl-10 sm:pl-[42px]">
                          <Link
                            href={
                              isQuiz
                                ? `/srs/history?tab=quiz&attemptId=${encodeURIComponent(
                                    ev.sessionId
                                  )}`
                                : `/srs/history?tab=flashcard&sessionId=${encodeURIComponent(
                                    ev.sessionId
                                  )}`
                            }
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-900 border border-[#5B8267]/35 text-[#5B8267] dark:text-emerald-400 hover:bg-[#5B8267] hover:text-white transition-colors"
                          >
                            {isQuiz ? "Xem bài Quiz" : "Xem phiên Flashcard"}
                            <ChevronRight className="w-3 h-3" />
                          </Link>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <Toaster position="top-center" />
    </div>
  );
}
