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
  XCircle,
  AlertCircle,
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
import { markSrsInternalNavigation } from "@/lib/srs-page-size-cache";
import {
  buildWordVariationTimeline,
  buildTimelineFromBackendSchedule,
  SrsWordHistoryEvent,
} from "@/lib/srs-word-history";
import {
  formatVideoLessonTitle,
  batchGetVideoMedia,
  getVideoMediaInfo,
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
  const [chartMetric, setChartMetric] = useState<"interval" | "repetition" | "quality">("interval");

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
          batchGetVideoMedia(videoIds).then((mediaMap) => {
            if (isCancelled) return;
            setWord((prev) => {
              if (!prev) return prev;
              const updatedClips = prev.videoClips?.map((c) => ({
                ...c,
                videoThumbnail:
                  (c.videoId && mediaMap[c.videoId]?.thumbnailUrl) ||
                  mediaMap[prev.videoId]?.thumbnailUrl ||
                  c.videoThumbnail,
                videoUrl:
                  (c.videoId && mediaMap[c.videoId]?.videoUrl) ||
                  mediaMap[prev.videoId]?.videoUrl ||
                  c.videoUrl,
              }));
              return {
                ...prev,
                videoThumbnail:
                  mediaMap[prev.videoId]?.thumbnailUrl || prev.videoThumbnail,
                videoUrl:
                  mediaMap[prev.videoId]?.videoUrl || prev.videoUrl,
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
              // Chỉ gọi GET /result với bài thi đã nộp hoàn tất (Completed) để tránh lỗi 400 QUIZ_ATTEMPT_NOT_COMPLETED
              if (att.status !== "Completed") continue;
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

  // Tự động nạp hoặc làm mới videoUrl S3 cho clip bài học đang được chọn
  useEffect(() => {
    const vid = activeClip?.videoId;
    if (!vid || vid === "default-video" || vid.startsWith("mock-")) return;
    if (activeClip.videoUrl && activeClip.videoUrl.trim().length > 0) return;

    let isSubscribed = true;
    getVideoMediaInfo(vid).then((info) => {
      if (!isSubscribed || !info.videoUrl) return;
      setWord((prev) => {
        if (!prev) return prev;
        const updated = prev.videoClips?.map((c) =>
          c.videoId === vid
            ? {
                ...c,
                videoUrl: info.videoUrl || c.videoUrl,
                videoThumbnail: info.thumbnailUrl || c.videoThumbnail,
              }
            : c
        );
        return {
          ...prev,
          videoUrl: prev.videoId === vid ? info.videoUrl : prev.videoUrl,
          videoThumbnail:
            prev.videoId === vid ? info.thumbnailUrl : prev.videoThumbnail,
          videoClips: updated || prev.videoClips,
        };
      });
    });

    return () => {
      isSubscribed = false;
    };
  }, [activeClip?.videoId, activeClip?.videoUrl]);

  // Chuẩn bị dữ liệu cho biểu đồ đường (sắp xếp từ quá khứ đến hiện tại)
  const graphPoints = useMemo(() => {
    if (!word) return [];
    const list = [...variation.events].reverse();
    if (list.length === 0) {
      return [];
    }
    return list.map((ev, idx) => {
      let score = 0;
      let displayValue = "";
      if (chartMetric === "interval") {
        score = ev.newIntervalDays;
        displayValue = `${score}d`;
      } else if (chartMetric === "repetition") {
        score = ev.repetitions ?? 0;
        displayValue = `${score} lần`;
      } else {
        score = ev.quality ?? (ev.isPositive ? 4 : 1);
        displayValue =
          score >= 5
            ? "Xuất sắc"
            : score === 4
            ? "Nhớ tốt"
            : score === 3
            ? "Do dự"
            : "Quên";
      }

      return {
        id: ev.id,
        score,
        displayValue,
        label:
          ev.source === "quiz"
            ? `Quiz #${ev.reviewNumber ?? idx + 1}`
            : ev.source === "flashcard"
            ? `Thẻ #${ev.reviewNumber ?? idx + 1}`
            : `Lần #${ev.reviewNumber ?? idx + 1}`,
        source: ev.source,
        date: formatHistoryDate(ev.timestamp),
        note: ev.detailNote || ev.actionLabel,
        delta: ev.newIntervalDays - ev.prevIntervalDays,
        rawEvent: ev,
      };
    });
  }, [word, variation.events, chartMetric]);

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
      const uniqueIds = [word.id];
      const isWordDue =
        word.isDue ||
        word.dueStatus === "due_today" ||
        word.dueStatus === "overdue";

      savePendingQuizLaunch({
        itemIds: uniqueIds,
        dueWordIds: isWordDue ? [word.id] : [],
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
              onClick={() => markSrsInternalNavigation()}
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

  const reps = scheduleData?.currentRepetitions ?? word.sm2State?.repetitions ?? 0;
  const intervalDays =
    scheduleData?.currentIntervalDays ??
    (typeof word.sm2State?.intervalDays === "number"
      ? word.sm2State.intervalDays
      : reps >= 3
      ? 6
      : 1);
  const easeFactor =
    scheduleData?.currentEasinessFactor ?? word.sm2State?.easeFactor ?? 2.5;
  const lapses = scheduleData?.currentLapses ?? 0;
  const isLeech =
    word.tags?.includes("Cần củng cố") ||
    easeFactor <= 1.3 ||
    lapses >= 2 ||
    word.dueStatus === "overdue";

  // Tọa độ SVG cho biểu đồ đường (Kéo xuống vừa vặn màn hình, loại bỏ khoảng trắng thừa)
  const svgWidth = 850;
  const svgHeight = 270;
  const paddingX = 48;
  const paddingTop = 25;
  const paddingBottom = 34;
  const plotWidth = svgWidth - paddingX * 2;
  const plotHeight = svgHeight - paddingTop - paddingBottom;

  const pointsCount = Math.max(1, graphPoints.length);

  // Dynamic Min & Max based on metric với các bước nhảy số nguyên đều đặn (Nice Numbers)
  let minVal = 0;
  let maxVal = 5;
  let unitLabel = "";
  let gridValues: number[] = [5, 4, 3, 2, 1];

  if (chartMetric === "quality") {
    minVal = 1;
    maxVal = 5;
    unitLabel = "";
    gridValues = [5, 4, 3, 2, 1];
  } else if (chartMetric === "repetition") {
    minVal = 0;
    const maxRep = Math.max(1, ...graphPoints.map((p) => p.score));
    let ceiling = 4;
    let step = 1;
    if (maxRep <= 4) {
      ceiling = 4;
      step = 1;
    } else if (maxRep <= 8) {
      ceiling = 8;
      step = 2;
    } else if (maxRep <= 15) {
      ceiling = 15;
      step = 3;
    } else {
      step = 5;
      ceiling = Math.ceil(maxRep / 5) * 5;
    }
    maxVal = ceiling;
    unitLabel = " lần";
    const gridVals: number[] = [];
    for (let v = ceiling; v >= 0; v -= step) {
      gridVals.push(v);
    }
    gridValues = gridVals;
  } else {
    // interval (Khoảng cách ôn tập - chia mốc đều đặn theo số nguyên, không làm tròn lệch)
    minVal = 0;
    const maxDay = Math.max(1, ...graphPoints.map((p) => p.score));
    let ceiling = 7;
    let step = 1;

    if (maxDay <= 7) {
      ceiling = 7;
      step = 1; // 7, 6, 5, 4, 3, 2, 1, 0 (mỗi mốc cách nhau đúng 1 ngày)
    } else if (maxDay <= 14) {
      ceiling = 14;
      step = 2; // 14, 12, 10, 8, 6, 4, 2, 0 (cách nhau 2 ngày)
    } else if (maxDay <= 30) {
      ceiling = 30;
      step = 5; // 30, 25, 20, 15, 10, 5, 0 (cách nhau 5 ngày)
    } else if (maxDay <= 60) {
      ceiling = 60;
      step = 10; // 60, 50, 40, 30, 20, 10, 0 (cách nhau 10 ngày)
    } else if (maxDay <= 120) {
      ceiling = 120;
      step = 20; // 120, 100, 80, 60, 40, 20, 0 (cách nhau 20 ngày)
    } else {
      step = 50;
      ceiling = Math.ceil(maxDay / 50) * 50;
    }

    maxVal = ceiling;
    unitLabel = "d";
    const gridVals: number[] = [];
    for (let v = ceiling; v >= 0; v -= step) {
      gridVals.push(v);
    }
    gridValues = gridVals;
  }

  const valRange = Math.max(0.001, maxVal - minVal);

  const coords = graphPoints.map((pt, idx) => {
    const x =
      pointsCount === 1
        ? svgWidth / 2
        : paddingX + (idx / (pointsCount - 1)) * plotWidth;
    const clampedScore = Math.max(minVal, Math.min(maxVal, pt.score));
    const ratio = (clampedScore - minVal) / valRange;
    const y = paddingTop + plotHeight - ratio * plotHeight;
    return { ...pt, x, y };
  });

  const pathD =
    coords.length === 0
      ? ""
      : coords.length === 1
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
    coords.length === 0
      ? ""
      : coords.length === 1
      ? `M ${paddingX} ${coords[0].y} L ${svgWidth - paddingX} ${coords[0].y} L ${
          svgWidth - paddingX
        } ${paddingTop + plotHeight} L ${paddingX} ${
          paddingTop + plotHeight
        } Z`
      : `${pathD} L ${coords[coords.length - 1].x} ${
          paddingTop + plotHeight
        } L ${coords[0].x} ${paddingTop + plotHeight} Z`;

  return (
    <div className="w-full lg:h-[calc(100vh-2.25rem)] lg:min-h-[560px] flex flex-col animate-in fade-in duration-300">
      <div className="w-full flex-1 flex flex-col min-h-0 space-y-2">
        {/* ── BREADCRUMB: ĐỒNG BỘ PHONG CÁCH CHUNG, BỎ PHẦN TIẾNG NHẬT TRÊN BREADCRUMB THEO YÊU CẦU ── */}
        <nav aria-label="Breadcrumb" className="py-0 shrink-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Link
              href="/srs"
              onClick={() => markSrsInternalNavigation()}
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
        {/* ══════════════════════════════════════════════════════════════════════
            GRID CHÍNH: 8 CỘT BÊN TRÁI (TỪ VỰNG, VIDEO & BIỂU ĐỒ), 
            4 CỘT BÊN PHẢI (LỊCH SỬ CÁC PHIÊN ÔN TẬP KÉO DÀI THEO CHIỀU CAO)
            ══════════════════════════════════════════════════════════════════════ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch flex-1 min-h-0">
          {/* ── CỘT TRÁI (8 CỘT): TỪ VỰNG, VIDEO BÀI HỌC VÀ BIỂU ĐỒ BIẾN THIÊN ── */}
          <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-3.5 min-h-0 h-full">
            {/* Hàng 1 (Nửa trên): 2 Ô Từ vựng & Video bài học */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-stretch shrink-0">
              {/* Ô 1: TỪ VỰNG & CÁC VIDEO NGỮ CẢNH BÀI HỌC */}
              <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-3 sm:p-3.5 shadow-xs flex flex-col gap-2 h-[295px] max-h-[295px]">
                {/* Phần Đầu: Kanji + Loa ở trên; Dưới là Nghĩa tiếng Việt (trái) và Badge trạng thái (phải) */}
                <div className="space-y-2 shrink-0">
                  {/* Hàng 1: Kanji + Loa phát âm */}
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

                  {/* Hàng 2: Bên trái là Nghĩa tiếng Việt, bên phải góc dưới là Badge trạng thái */}
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <p className="text-xs text-slate-600 dark:text-slate-300 font-medium truncate flex-1 min-w-0">
                      {word.meaning}
                    </p>

                    <div className="shrink-0">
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
                          <span>{word.dueText || `Đang học (${reps} lần đúng • ${intervalDays} ngày)`}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Danh sách Các video bài học chứa từ này: tự động co giãn lấp đầy chiều cao, không bị thừa khoảng trắng */}
                <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 space-y-1 flex-1 min-h-0 flex flex-col">
                  <div className="flex items-center justify-between shrink-0">
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                      <Layers className="w-3 h-3 text-[#5B8267]" />
                      <span>Các video bài học ({availableClips.length})</span>
                    </span>
                    <span className="text-[9.5px] text-slate-400 font-mono">
                      Bấm để chuyển
                    </span>
                  </div>

                  <div className="p-0.5 space-y-1 flex-1 min-h-0 overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800 pr-1">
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

              {/* Ô 2: Ô VIDEO NGỮ CẢNH GỌN GÀNG, KHÔNG BỊ TRÀN XUỐNG DƯỚI */}
              <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-3 sm:p-3.5 shadow-xs flex flex-col justify-between gap-1.5 h-[295px] max-h-[295px]">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Video className="w-3 h-3 text-[#5B8267]" />
                    <span>Video ngữ cảnh bài học</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[9.5px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                    {activeClip?.timestamp || "00:00"}
                  </span>
                </div>

                {/* Trình phát Video bài học với 3 nút điều khiển thiết yếu */}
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

                {/* Phụ đề song ngữ dưới Video: hiển thị trọn vẹn 100% câu thoại không bị truncate cắt cụt */}
                <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-1 max-h-[72px] overflow-y-auto scrollbar-thin">
                  <p className="text-[11px] font-bold font-japanese text-slate-800 dark:text-slate-100 whitespace-normal break-words leading-snug">
                    {activeClip?.subtitleJp || activeClip?.originalSentence || word.word}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 whitespace-normal break-words leading-relaxed">
                    {activeClip?.sentenceVi || activeClip?.translatedSentence || word.meaning}
                  </p>
                </div>
              </div>
            </div>

            {/* Hàng 2 (Nửa dưới): BIỂU ĐỒ GRAPH BIẾN THIÊN CHỈ SỐ SM-2 */}
            <div className="flex-1 min-h-0 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-3 sm:p-3.5 shadow-xs flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2 flex-wrap shrink-0">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <TrendingUp className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h2 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                      Tiến trình ghi nhớ từ vựng
                    </h2>
                    <p className="text-[10px] text-slate-400">
                      Theo dõi mức độ nhớ và thời gian giãn cách ôn tập qua từng lần học
                    </p>
                  </div>
                </div>

                {/* Bộ chuyển đổi metric xem biến thiên (giao diện thân thiện cho người học, hỗ trợ cuộn ngang mượt mà trên mobile) */}
                <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-[10px] font-bold overflow-x-auto scrollbar-none max-w-full">
                  <button
                    type="button"
                    onClick={() => setChartMetric("interval")}
                    className={cn(
                      "px-2.5 py-1 rounded-lg transition-all cursor-pointer shrink-0 whitespace-nowrap",
                      chartMetric === "interval"
                        ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-emerald-400 shadow-2xs font-extrabold"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    )}
                    title="Khoảng cách ngày đến lần ôn tập tiếp theo"
                  >
                    Khoảng cách ôn (ngày)
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMetric("quality")}
                    className={cn(
                      "px-2.5 py-1 rounded-lg transition-all cursor-pointer shrink-0 whitespace-nowrap",
                      chartMetric === "quality"
                        ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-emerald-400 shadow-2xs font-extrabold"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    )}
                    title="Đánh giá chất lượng nhớ (Quên, Do dự, Nhớ tốt, Xuất sắc)"
                  >
                    Đánh giá chất lượng
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMetric("repetition")}
                    className={cn(
                      "px-2.5 py-1 rounded-lg transition-all cursor-pointer shrink-0 whitespace-nowrap",
                      chartMetric === "repetition"
                        ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-emerald-400 shadow-2xs font-extrabold"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    )}
                    title="Chuỗi số lần ghi nhớ chính xác liên tiếp"
                  >
                    Độ nhớ liên tiếp
                  </button>
                </div>
              </div>

              {/* Khung Biểu Đồ SVG Tự Co Giãn Phủ Đều Chiều Cao */}
              <div className="relative w-full flex-1 min-h-[170px] bg-slate-50/70 dark:bg-slate-950/60 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-2 overflow-hidden shadow-2xs">
                {coords.length === 0 ? (
                  <div className="w-full h-full flex flex-col items-center justify-center text-center p-4 text-slate-400 space-y-2">
                    <TrendingUp className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      Chưa có dữ liệu biến thiên
                    </p>
                    <p className="text-[10px] text-slate-400 max-w-xs">
                      Hãy làm bài Quiz hoặc ôn Flashcard để hệ thống bắt đầu ghi nhận lịch sử kiểm toán SM-2.
                    </p>
                  </div>
                ) : (
                  <>
                    <svg
                      viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                      className="w-full h-full overflow-visible"
                      preserveAspectRatio="none"
                      onMouseLeave={() => setActivePointIndex(null)}
                    >
                  <defs>
                    <linearGradient id="detail-retention-grad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#5B8267" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="#5B8267" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>

                  {/* Đường lưới ngang theo metric */}
                  {gridValues.map((val) => {
                    const ratio = (val - minVal) / valRange;
                    const y = paddingTop + plotHeight - ratio * plotHeight;
                    const isBenchmark =
                      chartMetric === "interval"
                        ? val >= 21 || (maxVal <= 7 && val === 7)
                        : chartMetric === "quality"
                        ? val >= 4
                        : val >= 3;
                    return (
                      <g key={`grid-line-${val}`}>
                        <line
                          x1={paddingX}
                          y1={y}
                          x2={svgWidth - paddingX}
                          y2={y}
                          stroke={isBenchmark ? "#10b981" : "#e2e8f0"}
                          strokeDasharray={isBenchmark ? "4 3" : "2 2"}
                          strokeWidth={isBenchmark ? 1.5 : 0.75}
                          className={
                            isBenchmark
                              ? "opacity-75"
                              : "opacity-40 dark:opacity-15"
                          }
                        />
                        <text
                          x={paddingX - 8}
                          y={y + 3.5}
                          textAnchor="end"
                          fontSize="9"
                          fill={isBenchmark ? "#059669" : "#94a3b8"}
                          fontWeight={isBenchmark ? "bold" : "normal"}
                          fontFamily="sans-serif"
                        >
                          {chartMetric === "quality"
                            ? val === 5
                              ? "Xuất sắc"
                              : val === 4
                              ? "Nhớ tốt"
                              : val === 3
                              ? "Do dự"
                              : val === 2
                              ? "Khó"
                              : "Quên"
                            : `${val}${unitLabel}`}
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

                  {/* Đường gióng dọc đứt nét khi hover vào điểm */}
                  {activePointIndex !== null && coords[activePointIndex] && (
                    <line
                      x1={coords[activePointIndex].x}
                      y1={paddingTop}
                      x2={coords[activePointIndex].x}
                      y2={paddingTop + plotHeight}
                      stroke="#5B8267"
                      strokeDasharray="3 3"
                      strokeWidth="1.5"
                      className="opacity-70 dark:opacity-90"
                    />
                  )}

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
                      <g key={`point-${pt.id}-${idx}`}>
                        {isHovered && (
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r="11"
                            fill={pointColor}
                            opacity="0.25"
                            className="transition-all duration-150"
                          />
                        )}

                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isHovered ? "6" : "4"}
                          fill={pointColor}
                          stroke="#ffffff"
                          strokeWidth="2"
                          className="transition-all duration-150"
                        />

                        {/* Nhãn giá trị ngay trên đầu */}
                        <text
                          x={pt.x}
                          y={pt.y - 8}
                          textAnchor="middle"
                          fontSize="9.5"
                          fontFamily="monospace"
                          fontWeight="bold"
                          fill={isHovered ? "#5B8267" : "#334155"}
                          className="dark:fill-slate-200 select-none transition-colors duration-150"
                        >
                          {pt.displayValue}
                        </text>

                        {/* Nhãn nguồn bên dưới trục X */}
                        <text
                          x={pt.x}
                          y={svgHeight - 12}
                          textAnchor="middle"
                          fontSize="9"
                          fontWeight="700"
                          fill={isHovered ? "#0f172a" : "#64748b"}
                          className="dark:fill-slate-300 select-none transition-colors duration-150"
                        >
                          {pt.label}
                        </text>
                      </g>
                    );
                  })}

                  {/* Vùng cảm ứng theo cột rộng rãi để rê chuột mượt mà không bị giật hay lệch */}
                  {coords.map((pt, idx) => {
                    const bandWidth =
                      pointsCount > 1 ? plotWidth / (pointsCount - 1) : plotWidth;
                    const bandX =
                      pointsCount > 1
                        ? idx === 0
                          ? 0
                          : pt.x - bandWidth / 2
                        : 0;
                    const actualWidth =
                      pointsCount > 1
                        ? idx === 0
                          ? paddingX + bandWidth / 2
                          : idx === pointsCount - 1
                          ? svgWidth - (pt.x - bandWidth / 2)
                          : bandWidth
                        : svgWidth;

                    return (
                      <rect
                        key={`hit-band-${idx}`}
                        x={bandX}
                        y={0}
                        width={actualWidth}
                        height={svgHeight}
                        fill="transparent"
                        className="cursor-pointer"
                        onMouseEnter={() => setActivePointIndex(idx)}
                        onClick={() => {
                          setActivePointIndex(idx);
                          const targetKey = pt.rawEvent?.id || `ev-${idx}`;
                          setExpandedHistoryId(targetKey);
                          const el = document.getElementById(
                            `history-event-${targetKey}`
                          );
                          if (el) {
                            el.scrollIntoView({
                              behavior: "smooth",
                              block: "nearest",
                            });
                          }
                        }}
                      />
                    );
                  })}
                </svg>

                {/* Tooltip khi hover vào điểm trên biểu đồ: gắn bám theo tọa độ điểm mượt mà */}
                {activePointIndex !== null && coords[activePointIndex] && (() => {
                  const activePt = coords[activePointIndex];
                  const xPercent = (activePt.x / svgWidth) * 100;
                  const yPercent = (activePt.y / svgHeight) * 100;
                  const isNearTop = activePt.y < 90;

                  let transformStyle = "translate(-50%, calc(-100% - 14px))";
                  if (isNearTop) {
                    transformStyle = "translate(-50%, 14px)";
                  }
                  if (xPercent < 22) {
                    transformStyle = isNearTop
                      ? "translate(-15%, 14px)"
                      : "translate(-15%, calc(-100% - 14px))";
                  } else if (xPercent > 78) {
                    transformStyle = isNearTop
                      ? "translate(-85%, 14px)"
                      : "translate(-85%, calc(-100% - 14px))";
                  }

                  return (
                    <div
                      className="absolute pointer-events-none z-30 px-2.5 py-1.5 rounded-xl bg-slate-900/95 dark:bg-slate-800/95 text-white text-[11px] shadow-xl backdrop-blur-xs border border-slate-700/80 transition-all duration-150 ease-out whitespace-nowrap space-y-0.5"
                      style={{
                        left: `${xPercent}%`,
                        top: `${yPercent}%`,
                        transform: transformStyle,
                      }}
                    >
                      <div className="flex items-center gap-1.5 font-bold">
                        <span>{activePt.label}</span>
                        <span className="text-[9.5px] text-slate-400 font-mono font-normal">
                          • {activePt.date}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono font-bold text-emerald-400">
                        {chartMetric === "interval"
                          ? `Giãn cách: ${activePt.displayValue}`
                          : chartMetric === "quality"
                          ? `Đánh giá: ${activePt.displayValue}`
                          : `Chuỗi đúng: ${activePt.displayValue}`}
                      </div>
                    </div>
                  );
                })()}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* ── CỘT PHẢI (4 CỘT TRÊN LG/XL): BẢNG LỊCH SỬ CÁC PHIÊN ÔN TẬP KÉO CAO TOÀN TRANG ── */}
          <div className="lg:col-span-5 xl:col-span-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-3 sm:p-3.5 shadow-xs flex flex-col justify-start gap-2 h-full min-h-0">
            <div className="flex items-center justify-between shrink-0">
              <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Lịch sử các phiên ôn tập</span>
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
              <div className="space-y-2 flex-1 min-h-0 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
                {variation.events.map((ev, idx) => {
                  const eventKey = ev.id || `ev-${idx}`;
                  const isExpanded = expandedHistoryId === eventKey;
                  const isQuiz = ev.source === "quiz";
                  const isFlashcard = ev.source === "flashcard";
                  const isSaved = ev.source === "saved";

                  return (
                    <div
                      key={eventKey}
                      id={`history-event-${eventKey}`}
                      onClick={() =>
                        setExpandedHistoryId((prev) =>
                          prev === eventKey ? null : eventKey
                        )
                      }
                      className={cn(
                        "p-2.5 sm:p-3 rounded-xl border transition-all cursor-pointer select-none",
                        isExpanded
                          ? "bg-slate-50 dark:bg-slate-800/80 border-[#5B8267]/60 shadow-2xs ring-2 ring-[#5B8267]/30"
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
                            </div>

                            {/* Hàng chip thông tin trực quan, dễ hiểu cho người học thay vì dòng chữ nén bí hiểm */}
                            {!isExpanded && (
                              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                                {/* Chip 1: Kết quả nhớ */}
                                {isQuiz ? (
                                  (ev.quality ?? (ev.isPositive ? 4 : 1)) >= 5 ? (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60">
                                      <Sparkles className="w-2.5 h-2.5" />
                                      <span>Phản xạ xuất sắc</span>
                                    </span>
                                  ) : (ev.quality ?? (ev.isPositive ? 4 : 1)) === 4 ? (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200/60 dark:border-sky-800/60">
                                      <CheckCircle2 className="w-2.5 h-2.5" />
                                      <span>Nhớ tốt</span>
                                    </span>
                                  ) : (ev.quality ?? (ev.isPositive ? 4 : 1)) === 3 ? (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/60">
                                      <AlertCircle className="w-2.5 h-2.5" />
                                      <span>Nhớ chậm / Do dự</span>
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200/60 dark:border-rose-800/60">
                                      <XCircle className="w-2.5 h-2.5" />
                                      <span>Chưa nhớ</span>
                                    </span>
                                  )
                                ) : isFlashcard ? (
                                  (ev.quality ?? 3) >= 5 ? (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60">
                                      <Sparkles className="w-2.5 h-2.5" />
                                      <span>Phản xạ xuất sắc</span>
                                    </span>
                                  ) : (ev.quality ?? 3) === 4 ? (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200/60 dark:border-sky-800/60">
                                      <CheckCircle2 className="w-2.5 h-2.5" />
                                      <span>Nhớ tốt</span>
                                    </span>
                                  ) : (ev.quality ?? 3) === 3 ? (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/60">
                                      <AlertCircle className="w-2.5 h-2.5" />
                                      <span>Nhớ chậm / Do dự</span>
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200/60 dark:border-rose-800/60">
                                      <XCircle className="w-2.5 h-2.5" />
                                      <span>Chưa nhớ</span>
                                    </span>
                                  )
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60">
                                    <span>Từ mới lưu</span>
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Điểm số & Delta thay đổi + Mũi tên chỉ thị xổ xuống */}
                        <div className="flex items-center gap-2 sm:flex-col sm:items-end shrink-0 pl-10 sm:pl-0">
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] font-medium text-slate-400">
                                Ôn lại sau:
                              </span>
                              <span className="text-xs font-mono font-black text-slate-800 dark:text-slate-100">
                                {ev.newIntervalDays} ngày
                              </span>
                            </div>

                            <ChevronDown
                              className={cn(
                                "w-3.5 h-3.5 text-slate-400 transition-transform duration-200",
                                isExpanded && "rotate-180 text-[#5B8267]"
                              )}
                            />
                          </div>

                          {ev.newIntervalDays > ev.prevIntervalDays ? (
                            <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-[9.5px] bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.2 rounded border border-emerald-200/60 dark:border-emerald-800/60">
                              ▲ Tăng +{ev.newIntervalDays - ev.prevIntervalDays} ngày
                            </span>
                          ) : ev.newIntervalDays < ev.prevIntervalDays ? (
                            <span className="font-mono font-bold text-rose-600 dark:text-rose-400 text-[9.5px] bg-rose-50 dark:bg-rose-950/60 px-1.5 py-0.2 rounded border border-rose-200/60 dark:border-rose-800/60">
                              ▼ Giảm {ev.newIntervalDays - ev.prevIntervalDays} ngày
                            </span>
                          ) : (
                            <span className="font-mono font-bold text-slate-600 dark:text-slate-400 text-[9.5px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.2 rounded border border-slate-200 dark:border-slate-700">
                              Giữ mốc {ev.newIntervalDays} ngày
                            </span>
                          )}
                        </div>
                      </div>

                      {/* PHẦN XỔ XUỐNG Ở TRONG THẺ: Mở ra nhẹ nhàng với CSS Grid transition */}
                      <div
                        className={cn(
                          "grid transition-all duration-300 ease-out",
                          isExpanded
                            ? "grid-rows-[1fr] opacity-100 mt-2.5 pt-2.5 border-t border-slate-200/80 dark:border-slate-700/60"
                            : "grid-rows-[0fr] opacity-0 pointer-events-none"
                        )}
                      >
                        <div className="overflow-hidden space-y-2">
                          {/* Câu giải thích ngữ cảnh tự nhiên */}
                          <p className="text-[11.5px] text-slate-800 dark:text-slate-100 leading-relaxed font-medium">
                            {isQuiz ? (
                              ev.isPositive ? (
                                <>
                                  Bạn đã <b className="text-emerald-600 dark:text-emerald-400">trả lời đúng</b> câu hỏi trắc nghiệm! Khoảng cách ôn tập được tăng lên <b>{ev.newIntervalDays} ngày</b> để rèn luyện trí nhớ dài hạn.
                                </>
                              ) : (
                                <>
                                  Bạn đã <b className="text-rose-600 dark:text-rose-400">chọn chưa đúng</b> đáp án bài Quiz. Hệ thống đã tự động xếp lịch ôn lại vào <b>ngày mai (sau 1 ngày)</b> để bạn củng cố kịp thời.
                                </>
                              )
                            ) : isFlashcard ? (
                              (ev.quality ?? 3) >= 4 ? (
                                <>
                                  Bạn <b className="text-emerald-600 dark:text-emerald-400">ghi nhớ tốt</b> từ vựng này trên Flashcard. Lần ôn tập tiếp theo được giãn cách sau <b>{ev.newIntervalDays} ngày</b>.
                                </>
                              ) : (ev.quality ?? 3) === 3 ? (
                                <>
                                  Bạn đánh giá từ này <b className="text-amber-600 dark:text-amber-400">khá khó nhớ</b>. Thuật toán SM-2 ghi nhận bạn vẫn nhớ được từ nên chuyển sang mốc ôn tiếp theo (<b>{ev.newIntervalDays} ngày</b>), đồng thời hạ hệ số giãn cách để các lần sau bạn được ôn lại gần hơn.
                                </>
                              ) : (
                                <>
                                  Bạn đã <b className="text-rose-600 dark:text-rose-400">quên từ vựng này</b>. Hệ thống xếp lịch ôn lại vào <b>ngày mai (sau 1 ngày)</b> để bạn không bị quên lãng.
                                </>
                              )
                            ) : (
                              <>Từ vựng vừa được lưu vào sổ tay từ video bài học.</>
                            )}
                          </p>

                          {/* Bảng chỉ số tóm tắt thân thiện */}
                          <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                            <div className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                              <span className="text-[10px] text-slate-400 block">Đánh giá nhớ</span>
                              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                {(ev.quality ?? 3) >= 5
                                  ? "Xuất sắc"
                                  : (ev.quality ?? 3) === 4
                                  ? "Nhớ tốt"
                                  : (ev.quality ?? 3) === 3
                                  ? "Do dự / Khó"
                                  : "Quên"}
                              </span>
                            </div>
                            <div className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                              <span className="text-[10px] text-slate-400 block">Giãn cách ôn</span>
                              <span className="text-xs font-bold font-mono text-slate-800 dark:text-slate-200">
                                {ev.newIntervalDays} ngày
                              </span>
                            </div>
                            <div className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                              <span className="text-[10px] text-slate-400 block">Nhớ liên tiếp</span>
                              <span className="text-xs font-bold font-mono text-emerald-600 dark:text-emerald-400">
                                {ev.repetitions ?? 0} lần
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-[10px] text-slate-400 flex-wrap gap-2 pt-1">
                            <div className="flex items-center gap-3">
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

                            {(isQuiz || isFlashcard) && ev.sessionId && (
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
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-bold bg-white dark:bg-slate-900 border border-[#5B8267]/35 text-[#5B8267] dark:text-emerald-400 hover:bg-[#5B8267] hover:text-white transition-colors ml-auto"
                              >
                                {isQuiz ? "Xem bài Quiz" : "Xem phiên Flashcard"}
                                <ChevronRight className="w-3 h-3" />
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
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
