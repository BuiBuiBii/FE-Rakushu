"use client";

import React, { useState, useEffect, useCallback, useRef, Suspense } from "react";
import { createPortal } from "react-dom";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { srsApi } from "@/api/srs.api";
import { getApiErrorMessage } from "@/lib/api-error";
import { getLocalDateKey } from "@/lib/srs-mapper";
import {
  QuizAttemptDetailDto,
  QuizAttemptResultDto,
  SrsItemDto,
  SkippedItemDto,
} from "@/types/srs-api";
import { SrsQuizQuestion, QuizSessionResult } from "@/types/srs";
import {
  mapQuizAnswerToQuality,
  calculateSm2,
  estimateRetentionScore,
} from "@/lib/sm2-engine";
import { appendWordHistoryEvents, SrsWordHistoryEvent } from "@/lib/srs-word-history";
import {
  clearLastCompletedQuizAttemptId,
  clearPendingQuizLaunch,
  consumePendingQuizResume,
  PendingQuizLaunch,
  readLastCompletedQuizAttemptId,
  readPendingQuizLaunch,
  sanitizeSrsQuizUrl,
  saveLastCompletedQuizAttemptId,
} from "@/lib/srs-launch";
import { QuizHeader } from "@/components/srs/quiz/quiz-header";
import { QuizOriginCard } from "@/components/srs/quiz/quiz-origin-card";
import { QuizQuestionCard } from "@/components/srs/quiz/quiz-question-card";
import { getQuestionTypeMeta } from "@/components/srs/quiz/quiz-question-meta";
import { QuizSummary } from "@/components/srs/quiz/quiz-summary";
import toast, { Toaster } from "react-hot-toast";
import {
  ArrowRight,
  ArrowLeft,
  Keyboard,
  Loader2,
  AlertCircle,
  AlertTriangle,
  RefreshCw,
  BookOpen,
  Clock,
  WifiOff,
  ShieldAlert,
  X,
  Ban,
  Play,
  Info,
  Sparkles,
  Film,
} from "lucide-react";
import { cn } from "@/lib/utils";

function formatTimeSpan(timeSpan?: string | number | null): string {
  if (!timeSpan) return "00:00";
  const str = String(timeSpan).trim();
  const parts = str.split(":");
  if (parts.length >= 2) {
    const mins = parts[0].padStart(2, "0");
    const secs = parts[1].split(".")[0].padStart(2, "0");
    return `${mins}:${secs}`;
  }
  return str;
}

/**
 * Chuyển đổi dữ liệu DTO từ Backend sang cấu trúc hiển thị SrsQuizQuestion của giao diện
 */
async function loadUserItemsMapForQuiz(
  savedItemIds?: string[]
): Promise<Map<string, SrsItemDto> | undefined> {
  try {
    const userItems = await srsApi.getSavedItems({ isActive: true, pageSize: 50 });
    const map = new Map<string, SrsItemDto>();
    if (Array.isArray(userItems)) {
      userItems.forEach((it) => {
        if (it.id) map.set(it.id, it);
        if (it.expression) map.set(it.expression, it);
      });
    }

    // Nếu có danh sách savedItemIds cụ thể từ bài thi, tải thêm chi tiết videoContexts từ getSavedItemById
    if (Array.isArray(savedItemIds) && savedItemIds.length > 0) {
      const uniqueIds = Array.from(new Set(savedItemIds.filter(Boolean)));
      const details = await Promise.all(
        uniqueIds.slice(0, 15).map((id) => srsApi.getSavedItemById(id).catch(() => null))
      );
      details.forEach((det) => {
        if (det?.id) {
          map.set(det.id, det);
          if (det.expression) map.set(det.expression, det);
        }
      });
    }

    return map.size > 0 ? map : undefined;
  } catch (loadItemsErr) {
    console.warn("Không thể tải srsApi.getSavedItems() cho Quiz:", loadItemsErr);
  }
  return undefined;
}

function formatSecondsMmSs(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function mapQuizAttemptDtoToQuestions(
  attempt: QuizAttemptDetailDto,
  userItemsMap?: Map<string, SrsItemDto>
): SrsQuizQuestion[] {
  const rawQuestions = Array.isArray(attempt.questions) ? attempt.questions : [];
  if (rawQuestions.length === 0) return [];

  const realQuestions: SrsQuizQuestion[] = rawQuestions.map((q, idx) => {
    const promptText = q.question || "";
    const seq = q.sequence ?? idx + 1;

    // Hỗ trợ parse JSON string nếu backend serialize mediaMetadata thành chuỗi
    let meta: any = q.mediaMetadata;
    if (typeof meta === "string") {
      try {
        meta = JSON.parse(meta);
      } catch {
        meta = null;
      }
    }

    // Trích xuất từ khóa ưu tiên từ mediaMetadata.targetWord, rồi mới parse câu hỏi
    // Lưu ý: Ở dạng AUDIO_DICTATION, cụm trong ngoặc 「...」 là nghĩa tiếng Việt gợi ý, không phải từ tiếng Nhật
    const rawQuestionTypeCode = (q.questionType || "").toUpperCase();
    const isAudioDictationType =
      rawQuestionTypeCode === "AUDIO_DICTATION" ||
      rawQuestionTypeCode.includes("DICTATION");
    const bracketMatch = !isAudioDictationType ? promptText.match(/「([^」]+)」/) : null;
    const keywordMatch = promptText.match(/Từ tiếng Nhật\s+([^\s]+)\s+có nghĩa/i);
    const cleanWord =
      meta?.targetWord ||
      (bracketMatch
        ? bracketMatch[1]
        : keywordMatch
        ? keywordMatch[1]
        : "");

    const matchedItem = userItemsMap
      ? userItemsMap.get(q.itemId || "") ||
        (cleanWord ? userItemsMap.get(cleanWord) : undefined)
      : undefined;

    const kanjiWord =
      meta?.targetWord ||
      matchedItem?.expression ||
      cleanWord ||
      (isAudioDictationType ? "" : promptText);
    const reading = meta?.reading || "";
    const clozeSentence = meta?.clozeSentence || meta?.cloze_sentence || "";
    const exampleJp =
      meta?.fullSentence ||
      clozeSentence ||
      (cleanWord ? `「${cleanWord}」` : "");
    const exampleVi =
      meta?.vietnameseSub ||
      meta?.vietnamese_sub ||
      matchedItem?.meaning ||
      (reading ? `Cách đọc: ${reading}` : "");

    // Helper chuẩn hóa đường dẫn URL tuyệt đối nếu Backend trả về relative path hoặc storage key
    const resolveAbsoluteMediaUrl = (url?: string | null): string | undefined => {
      if (!url || typeof url !== "string" || !url.trim()) return undefined;
      const trimmed = url.trim();
      if (
        trimmed.startsWith("http://") ||
        trimmed.startsWith("https://") ||
        trimmed.startsWith("blob:") ||
        trimmed.startsWith("data:")
      ) {
        return trimmed;
      }
      const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
      return `${baseUrl.replace(/\/+$/, "")}/${trimmed.replace(/^\/+/, "")}`;
    };

    const rawType = (q.questionType || "").toUpperCase();
    const normalizedMediaType = String(q.mediaType || "NONE").toUpperCase();

    // Xác định chính xác kiểu Media dựa trên thông tin câu hỏi của lượt thi (API GET attempt)
    const isVideoQuestion = normalizedMediaType === "VIDEO" || rawType.includes("VIDEO");
    const isAudioQuestion =
      normalizedMediaType === "AUDIO" ||
      rawType.includes("AUDIO") ||
      rawType.includes("DICTATION") ||
      rawType.includes("LISTEN");
    const isImageQuestion = normalizedMediaType === "IMAGE";

    // Tìm URL media thực tế từ q.mediaUrl hoặc meta.videoUrl/meta.mediaUrl
    const rawMediaUrl =
      q.mediaUrl ||
      meta?.videoUrl ||
      meta?.mediaUrl ||
      meta?.videoSrc ||
      (q as any)?.media_url;
    const resolvedMediaUrl = resolveAbsoluteMediaUrl(rawMediaUrl);

    const imageUrl = isImageQuestion ? resolvedMediaUrl : undefined;
    const audioUrl = isAudioQuestion ? resolvedMediaUrl : undefined;
    const videoUrl = isVideoQuestion ? resolvedMediaUrl : undefined;

    // Helper parse số giây linh hoạt từ number, string float ("7.13") hoặc TimeSpan ("00:07.13")
    const parseTimeValue = (val: unknown): number | undefined => {
      if (val === undefined || val === null) return undefined;
      if (typeof val === "number" && !isNaN(val)) return Math.max(0, val);
      const str = String(val).trim();
      if (!str) return undefined;
      if (!str.includes(":")) {
        const num = parseFloat(str);
        return isNaN(num) ? undefined : Math.max(0, num);
      }
      const parts = str.split(":").map(Number);
      if (parts.some(isNaN)) return undefined;
      if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
      if (parts.length === 2) return parts[0] * 60 + parts[1];
      return undefined;
    };

    // Chỉ gán mốc thời gian khi câu hỏi thực sự có Media (Video hoặc Audio) từ Backend
    const startTimeSeconds =
      isVideoQuestion || isAudioQuestion
        ? parseTimeValue(meta?.startTime ?? meta?.start_time ?? (q as any)?.startTime)
        : undefined;

    const rawEndSec =
      isVideoQuestion || isAudioQuestion
        ? parseTimeValue(meta?.endTime ?? meta?.end_time ?? (q as any)?.endTime)
        : undefined;

    const endTimeSeconds =
      rawEndSec && startTimeSeconds != null && rawEndSec > startTimeSeconds
        ? rawEndSec
        : startTimeSeconds != null
        ? startTimeSeconds + 5
        : undefined;

    const videoTitle = isVideoQuestion
      ? meta?.videoTitle || meta?.video_title || "Video ngữ cảnh"
      : isAudioQuestion
      ? meta?.videoTitle || meta?.video_title || "Audio hội thoại"
      : undefined;

    const timestamp =
      typeof startTimeSeconds === "number"
        ? formatSecondsMmSs(startTimeSeconds)
        : undefined;

    const resolvedVideoThumbnail = isVideoQuestion
      ? (q as any)?.thumbnailUrl || meta?.thumbnailUrl || imageUrl || undefined
      : undefined;

    // originContext: CHỈ tạo ngữ cảnh video khi câu hỏi thực sự là câu hỏi VIDEO
    const originContext = isVideoQuestion
      ? {
          videoId: meta?.videoId || "video-context",
          videoTitle: videoTitle || "Video ngữ cảnh",
          timestamp: timestamp || "00:00",
          startTimeSeconds,
          endTimeSeconds,
          savedText: clozeSentence || exampleJp || promptText,
          videoThumbnail: resolvedVideoThumbnail,
          videoSrc: videoUrl,
        }
      : undefined;

    return {
      id: q.itemId || `q-${idx}`,
      bankQuestionId: q.bankQuestionId || undefined,
      title: `Câu hỏi ${seq}`,
      question: promptText,
      questionType: q.questionType || undefined,
      questionTypeName: q.questionTypeName ?? null,
      answerMode: q.answerMode ?? null,
      kanjiWord,
      reading,
      startTimeSeconds,
      endTimeSeconds,
      originType: "saved_phrase",
      originContext: originContext as any,
      options: (q.choices || []).map((c) => ({
        id: c.id,
        text: c.text,
      })),
      correctOptionId: q.correctAnswer || "", // Ẩn khi InProgress; trả về sau khi nộp bài
      adaptiveFeedback: {
        correctTitle: "Giải thích từ vựng",
        correctExplanation:
          q.explanation || q.feedback || "Đang chờ nộp bài để nhận giải thích chi tiết từ AI.",
        wrongExplanation: "Hãy ôn lại từ vựng này trong Sổ tay SRS.",
        nativeProTip: "",
        usageExampleJp: exampleJp,
        usageExampleVi: exampleVi,
        aiFeedback: q.feedback ?? null,
        baseExplanation: q.explanation ?? null,
      },
      itemFlashcard: {
        id: q.itemId,
        word: kanjiWord,
        reading,
        romaji: "",
        meaning: meta?.vietnameseSub || matchedItem?.meaning || "",
        partOfSpeech: "Cụm từ / Điểm ngữ pháp trọng tâm",
        jlptLevel: "N3",
        tags: ["Hội thoại", "Video trích dẫn"],
        exampleSentenceJp: exampleJp,
        exampleSentenceVi: exampleVi,
        videoTitle: videoTitle || "Video bài học",
        timestamp: timestamp || "00:00",
        videoThumbnail: resolvedVideoThumbnail,
      },
      sm2State: {
        repetitions: 1,
        easeFactor: 2.5,
        intervalDays: 1,
        retentionScore: 50,
      },
      imageUrl,
      audioUrl,
      videoUrl,
      mediaType: normalizedMediaType,
      mediaMetadata: meta,
    };
  });

  // (SRS 2.0) Đưa các từ vựng chưa có câu hỏi (skippedItems) vào cuối đề thi thành các thẻ chờ biên soạn
  const rawSkipped = Array.isArray(attempt.skippedItems) ? attempt.skippedItems : [];
  const skippedQuestions: SrsQuizQuestion[] = rawSkipped.map((skipped, sIdx) => {
    const seq = realQuestions.length + sIdx + 1;
    const kanjiWord = skipped.expression;
    const reading = skipped.reading || "";
    const matchedItem = userItemsMap
      ? userItemsMap.get(kanjiWord)
      : undefined;

    const exampleJp =
      matchedItem?.meaning || (reading ? `「${kanjiWord}」` : "");
    const exampleVi =
      matchedItem?.meaning || (reading ? `Cách đọc: ${reading}` : "");

    const videoTitle =
      matchedItem?.videoContexts?.[0]?.videoTitle || "Video ngữ cảnh";
    const timestamp = matchedItem?.videoContexts?.[0]?.startTime
      ? String(matchedItem.videoContexts[0].startTime).slice(0, 5)
      : "00:00";
    const resolvedVideoThumbnail =
      matchedItem?.videoContexts?.[0]?.thumbnailUrl || undefined;
    const videoUrl = matchedItem?.videoContexts?.[0]?.videoUrl || undefined;

    return {
      id: `skipped-${sIdx}-${kanjiWord}`,
      title: `Câu hỏi ${seq}`,
      question: `Từ vựng 「${kanjiWord}」`,
      questionType: undefined,
      kanjiWord,
      reading,
      isSkipped: true,
      originType: "saved_phrase" as const,
      originContext: {
        videoId: matchedItem?.videoContexts?.[0]?.videoId || "immersion-video",
        videoTitle,
        timestamp,
        savedText: exampleJp || kanjiWord,
        videoThumbnail: resolvedVideoThumbnail,
        videoSrc: videoUrl,
      },
      options: [],
      correctOptionId: "",
      adaptiveFeedback: {
        correctTitle: "Đang chờ biên soạn",
        correctExplanation:
          "Từ vựng này đang được Giám tuyển biên soạn câu hỏi chính thức.",
        wrongExplanation: "",
        nativeProTip: "",
        usageExampleJp: exampleJp,
        usageExampleVi: exampleVi,
        aiFeedback: null,
        baseExplanation: null,
      },
      itemFlashcard: {
        id: matchedItem?.id,
        word: kanjiWord,
        reading,
        romaji: "",
        meaning: matchedItem?.meaning || "",
        partOfSpeech: "Cụm từ / Điểm ngữ pháp trọng tâm",
        jlptLevel: "N3",
        tags: ["Hội thoại", "Video trích dẫn"],
        exampleSentenceJp: exampleJp,
        exampleSentenceVi: exampleVi,
        videoTitle,
        timestamp,
        videoThumbnail: resolvedVideoThumbnail,
      },
      sm2State: {
        repetitions: 1,
        easeFactor: 2.5,
        intervalDays: 1,
        retentionScore: 50,
      },
      imageUrl: undefined,
      audioUrl: undefined,
      videoUrl,
    };
  });

  return [...realQuestions, ...skippedQuestions];
}

function collectKnownDueWordIds(dueWordsParamStr: string | null): string[] {
  const knownDueIds: string[] = [];
  const dueWordsParam = dueWordsParamStr?.split(",").filter(Boolean);
  if (dueWordsParam && dueWordsParam.length > 0) {
    knownDueIds.push(...dueWordsParam);
  }
  if (typeof window !== "undefined") {
    try {
      const rawSessionDue = sessionStorage.getItem("srs_current_quiz_due_ids");
      if (rawSessionDue) {
        const parsed = JSON.parse(rawSessionDue);
        if (Array.isArray(parsed)) knownDueIds.push(...parsed);
      }
      const todayStr = getLocalDateKey();
      const rawBase = localStorage.getItem(`srs_daily_baseline_${todayStr}`);
      if (rawBase) {
        const parsed = JSON.parse(rawBase);
        if (Array.isArray(parsed?.dueCardIds)) knownDueIds.push(...parsed.dueCardIds);
      }
    } catch {}
  }
  return Array.from(new Set(knownDueIds));
}

/**
 * Tái tạo đối tượng SrsQuizQuestion từ QuizAnswerResultDto của Backend
 * Dùng khi người học tải lại trang bài thi đã hoàn thành hoặc mở trực tiếp từ URL
 */
function buildFallbackQuestionFromAnswerResult(r: any, idx: number): SrsQuizQuestion {
  const meta = r.mediaMetadata || {};
  const choices = Array.isArray(r.choices) ? r.choices : [];
  const options = choices.map((c: any) => ({
    id: String(c.id || "").trim(),
    text: String(c.text || "").trim(),
  }));

  const rawMediaType = String(r.mediaType || "").toUpperCase();
  const rawQType = String(r.questionType || "").toUpperCase();
  const isAudio =
    rawMediaType === "AUDIO" ||
    rawQType.includes("AUDIO") ||
    rawQType.includes("DICTATION");
  const isVideo =
    !isAudio &&
    (rawMediaType === "VIDEO" ||
      rawQType.includes("VIDEO") ||
      Boolean(r.mediaUrl && (meta.videoTitle || meta.timestamp || meta.startTime != null)));
  const isImage = !isAudio && !isVideo && (rawMediaType === "IMAGE" || rawQType.includes("IMAGE"));
  const mediaType = isVideo ? "VIDEO" : isAudio ? "AUDIO" : isImage ? "IMAGE" : "NONE";

  return {
    id: r.itemId || r.id || `q_${idx + 1}`,
    bankQuestionId: r.bankQuestionId || undefined,
    title: `CÂU HỎI ${r.sequence || idx + 1}`,
    question: r.question || meta.questionText || "Câu hỏi trắc nghiệm",
    kanjiWord: meta.kanjiWord || meta.targetWord || "",
    reading: meta.reading || "",
    options,
    correctOptionId: String(r.correctAnswer || "").trim(),
    originType: "saved_phrase" as any,
    adaptiveFeedback: {
      correctTitle: "Giải thích đáp án",
      correctExplanation: r.explanation || "",
      wrongExplanation: "Hãy ôn lại từ vựng này trong Sổ tay SRS.",
      nativeProTip: "",
      usageExampleJp: meta.fullSentence || "",
      usageExampleVi: meta.vietnameseSub || "",
    },
    mediaType: isVideo ? "VIDEO" : isAudio ? "AUDIO" : isImage ? "IMAGE" : "NONE",
    mediaUrl: r.mediaUrl || null,
    videoUrl: isVideo ? r.mediaUrl : null,
    audioUrl: isAudio ? r.mediaUrl : null,
    imageUrl: isImage ? r.mediaUrl : null,
    mediaMetadata: r.mediaMetadata || null,
    originContext: (
      meta.videoTitle || meta.videoSrc || r.mediaUrl
        ? {
            videoTitle: meta.videoTitle || "Video ngữ cảnh",
            videoSrc: meta.videoSrc || r.mediaUrl,
            timestamp: meta.timestamp,
            startTimeSeconds: meta.startTime ?? meta.start_time,
            endTimeSeconds: meta.endTime ?? meta.end_time,
            savedText: meta.savedText || meta.subText,
          }
        : undefined
    ) as any,
    sm2State: {
      intervalDays: 1,
      easeFactor: 2.5,
      repetitions: 1,
      retentionScore: 50,
      nextReviewDate: new Date().toISOString(),
    },
    questionType: r.questionType || (options.length > 0 ? "MULTIPLE_CHOICE" : "TYPE_READING"),
    questionTypeName: r.questionTypeName ?? null,
    answerMode: r.answerMode ?? null,
    isSkipped: false,
  };
}

function mapResultToQuizSessionData(
  result: QuizAttemptResultDto,
  questions: SrsQuizQuestion[],
  finalAnswers: Record<number, string>,
  elapsedTimes: Record<number, number>,
  quizCardIds: string[],
  knownDueIds: string[]
) {
  const isAttemptExpired =
    (result as any).status === "Expired" ||
    (result as any).isExpired === true ||
    (result as any).status === 2;
  const isAttemptCanceled =
    (result as any).status === "Canceled" ||
    (result as any).status === 3;
  const actualCardIds =
    quizCardIds.length > 0 ? quizCardIds : questions.map((q) => q.id);
  const rawResults: any[] = Array.isArray(result.answers) ? result.answers : [];
  const cardQualities: Record<string, number> = {};

  // Lọc câu hỏi: ưu tiên từ questions trong state, nếu state rỗng (do F5/tải lại) thì fallback tái tạo từ rawResults
  const sourceEntries: Array<{ r: any; q: SrsQuizQuestion; qIdx: number }> = [];
  if (rawResults.length > 0) {
    rawResults.forEach((r, idx) => {
      const rId = r.itemId;
      const foundIdx = questions.findIndex((item) => item.id === rId);
      const qIdx = foundIdx >= 0 ? foundIdx : idx;
      let q = questions[qIdx];
      if (!q) {
        q = buildFallbackQuestionFromAnswerResult(r, idx);
      }
      if (!q || q.isSkipped) return;
      sourceEntries.push({ r, q, qIdx });
    });
  } else {
    questions.forEach((q, qIdx) => {
      if (q.isSkipped) return;
      const ans = String(finalAnswers[qIdx] ?? "").trim();
      if (!ans) return;
      sourceEntries.push({ r: q, q, qIdx });
    });
  }

  const answeredCardIds: string[] = [];

  const updatedQuestions = sourceEntries.map(({ r, q, qIdx }) => {
    const userRawAns = String(r.selectedAnswer ?? finalAnswers[qIdx] ?? "").trim();
    const targetCorrectRaw = String(r.correctAnswer ?? q.correctOptionId ?? "").trim();

    const userAnsLower = userRawAns.toLowerCase();
    const targetCorrectLower = targetCorrectRaw.toLowerCase();
    const correctOpt = q.options?.find(
      (o) => o.id.trim().toLowerCase() === targetCorrectLower
    );
    const targetCorrectTextLower = (correctOpt?.text || "").trim().toLowerCase();

    const fallbackIsCorrect =
      q.options && q.options.length > 0
        ? userAnsLower === targetCorrectLower ||
          (targetCorrectTextLower !== "" && userAnsLower === targetCorrectTextLower)
        : userAnsLower === targetCorrectLower;

    const isCorrect =
      typeof r.isCorrect === "boolean" ? r.isCorrect : fallbackIsCorrect;

    const elapsedMsForQ = r.timeSpentMs || elapsedTimes[qIdx] || 8000;
    const quality =
      typeof r.quality === "number" && r.quality > 0
        ? r.quality
        : mapQuizAnswerToQuality({
            isCorrect,
            elapsedMs: elapsedMsForQ,
          });
    const cardIdForQ = actualCardIds[qIdx] || q.id;
    cardQualities[cardIdForQ] = quality;
    answeredCardIds.push(cardIdForQ);

    const sm2Preview = calculateSm2({
      lastRepetitions: q.sm2State?.repetitions ?? 1,
      lastFactor: q.sm2State?.easeFactor ?? 2.5,
      lastInterval: q.sm2State?.intervalDays ?? 1,
      lastLapses: 0,
      quality,
    });

    const userDisplayText =
      q.options?.find((o) => o.id.trim().toLowerCase() === userAnsLower)?.text ||
      r.choices?.find((c: any) => String(c?.id || "").trim().toLowerCase() === userAnsLower)?.text ||
      userRawAns;
    const correctDisplayText =
      correctOpt?.text ||
      r.choices?.find((c: any) => String(c?.id || "").trim().toLowerCase() === targetCorrectLower)?.text ||
      targetCorrectRaw;

    const rawFeedback =
      typeof r.feedback === "string" && r.feedback.trim().length > 0
        ? r.feedback.trim()
        : null;
    const rawExplanation =
      typeof r.explanation === "string" && r.explanation.trim().length > 0
        ? r.explanation.trim()
        : null;
    const postMeta = r.mediaMetadata;
    const resolvedReading = postMeta?.reading || q.reading || "";
    const resolvedExampleJp =
      postMeta?.fullSentence ||
      postMeta?.clozeSentence ||
      q.adaptiveFeedback?.usageExampleJp ||
      (q.kanjiWord ? `「${q.kanjiWord}」` : "");
    const resolvedExampleVi =
      postMeta?.vietnameseSub ||
      q.adaptiveFeedback?.usageExampleVi ||
      (resolvedReading ? `Cách đọc: ${resolvedReading}` : "");

    return {
      question: {
        ...q,
        bankQuestionId: q.bankQuestionId || r.bankQuestionId || undefined,
        reading: resolvedReading,
        correctOptionId: targetCorrectRaw || q.correctOptionId,
        adaptiveFeedback: {
          correctTitle: isCorrect ? "Chính xác!" : "Chưa chính xác",
          correctExplanation:
            rawFeedback ||
            rawExplanation ||
            "Chính xác! Bạn đã ghi nhớ tốt từ vựng này.",
          wrongExplanation:
            rawFeedback ||
            rawExplanation ||
            (userDisplayText
              ? `Bạn đã chọn đáp án "${userDisplayText}", nhưng đáp án chính xác là "${correctDisplayText}".`
              : `Đáp án chính xác là "${correctDisplayText}".`),
          nativeProTip: "",
          usageExampleJp: resolvedExampleJp,
          usageExampleVi: resolvedExampleVi,
          aiFeedback: rawFeedback,
          baseExplanation: rawExplanation,
          isPendingAiEvaluation: !isAttemptExpired && !isAttemptCanceled && result.isEvaluated === false,
        },
      },
      userSelectedId: userRawAns || finalAnswers[qIdx],
      isCorrect,
      previousRetention: q.sm2State?.retentionScore || 50,
      newRetention: sm2Preview.retentionScore,
      newIntervalDays: sm2Preview.intervalDays,
    };
  });

  const totalAttemptQuestions =
    (result as any).totalItems ||
    (result as any).totalQuestions ||
    questions.filter((q) => !q.isSkipped).length ||
    updatedQuestions.length;
  const answeredCountFromBackend =
    typeof (result as any).answeredItems === "number"
      ? (result as any).answeredItems
      : updatedQuestions.filter((u) => Boolean(u.userSelectedId)).length;
  const totalQ = updatedQuestions.length;
  const correctA =
    typeof (result as any).correctItems === "number"
      ? (result as any).correctItems
      : updatedQuestions.filter((u) => u.isCorrect).length;
  const accRate =
    typeof (result as any).score === "number"
      ? Math.round((result as any).score)
      : Math.round((correctA / (answeredCountFromBackend || totalQ || 1)) * 100);
  const dueCardIdsInQuiz = answeredCardIds.filter((cId) =>
    knownDueIds.some((did) => did === cId)
  );

  const sessionResult: QuizSessionResult = {
    totalQuestions: totalQ,
    answeredQuestions: answeredCountFromBackend,
    totalAttemptQuestions,
    dueReviewedCount: dueCardIdsInQuiz.length,
    status: (result as any).status || (isAttemptExpired ? "Expired" : "Completed"),
    isExpired: isAttemptExpired,
    isEvaluated:
      isAttemptExpired || isAttemptCanceled
        ? true
        : typeof result.isEvaluated === "boolean"
        ? result.isEvaluated
        : true,
    correctCount: correctA,
    accuracyRate: accRate,
    xpEarned: correctA * 25 + 20,
    solidifiedCount: correctA,
    updatedQuestions,
  };

  return {
    sessionResult,
    cardQualities,
    actualCardIds: answeredCardIds,
    dueCardIdsInQuiz,
    totalQ,
    correctA,
    accRate,
  };
}

export interface ParsedQuizError {
  title: string;
  message: string;
  suggestion: string;
  technicalDetail?: string;
  type: "timeout" | "network" | "server" | "auth" | "eligibility" | "active_attempt" | "unknown";
  canRetry: boolean;
  showSuggestion?: boolean;
}

/**
 * Phân tích lỗi API thành thông điệp thân thiện, dễ hiểu và đưa ra hướng xử lý cho người học
 */
function parseQuizApiError(err: any): ParsedQuizError {
  const status = err?.response?.status;
  const rawMessage = (err?.message || "").toLowerCase();
  const rawCode = err?.code || "";
  const errRes = err?.response?.data;

  const backendDetail =
    errRes?.detail ||
    errRes?.message ||
    errRes?.title ||
    (errRes?.errors ? Object.values(errRes.errors).flat().join(", ") : "");

  const fullRaw = `${rawMessage} ${rawCode} ${backendDetail}`.toLowerCase();
  const errorCode = String(errRes?.errorCode || errRes?.code || "").toUpperCase();

  // 0a. Thiếu từ quá hạn bắt buộc trong phiên ôn
  if (
    errorCode === "QUIZ.OVERDUE_ITEMS_REQUIRED" ||
    fullRaw.includes("quiz.overdue_items_required") ||
    fullRaw.includes("mandatory overdue")
  ) {
    return {
      title: "Thiếu từ quá hạn bắt buộc",
      message:
        backendDetail ||
        "Phiên ôn phải bao gồm tất cả các từ quá hạn bắt buộc (các từ quá hạn lâu nhất).",
      suggestion:
        "Vui lòng quay lại Sổ tay SRS để hệ thống chọn lại đúng danh sách từ bắt buộc trước khi bắt đầu.",
      technicalDetail: `HTTP ${status}: ${backendDetail || "QUIZ.OVERDUE_ITEMS_REQUIRED"}`,
      type: "eligibility",
      canRetry: false,
      showSuggestion: true,
    };
  }

  // 0b. Vượt giới hạn từ tối đa của phiên ôn
  if (
    errorCode === "QUIZ.MAX_ITEMS_EXCEEDED" ||
    fullRaw.includes("quiz.max_items_exceeded") ||
    fullRaw.includes("max_items_exceeded")
  ) {
    return {
      title: "Vượt giới hạn số từ trong phiên",
      message:
        backendDetail ||
        "Danh sách từ bạn chọn vượt quá số từ tối đa cho phép trong một phiên ôn.",
      suggestion:
        "Vui lòng quay lại Sổ tay SRS, bỏ bớt từ tự chọn rồi bắt đầu lại.",
      technicalDetail: `HTTP ${status}: ${backendDetail || "QUIZ.MAX_ITEMS_EXCEEDED"}`,
      type: "eligibility",
      canRetry: false,
      showSuggestion: true,
    };
  }

  // 1. Quá thời gian chờ (Timeout >= 60s hoặc kết nối chậm)
  if (
    rawCode === "ECONNABORTED" ||
    rawCode === "ETIMEDOUT" ||
    fullRaw.includes("timeout") ||
    fullRaw.includes("exceeded") ||
    status === 504
  ) {
    return {
      title: "Máy chủ phản hồi quá thời gian chờ (Timeout)",
      message:
        "Hệ thống đã đợi hơn 60 giây nhưng máy chủ chưa kịp hoàn tất tạo bộ câu hỏi Quiz. Điều này thường do máy chủ đang bận hoặc đường truyền mạng chập chờn.",
      suggestion:
        "Bạn có thể bấm 'Thử lại kết nối', hoặc quay lại Sổ tay SRS để chọn ít từ hơn (5 - 10 từ) để tải đề nhanh hơn.",
      technicalDetail: err?.message || "timeout of 60000ms exceeded (POST /api/srs/quizzes)",
      type: "timeout",
      canRetry: true,
    };
  }

  // 2. Không kết nối được Backend (ERR_NETWORK / Connection Refused)
  if (
    rawCode === "ERR_NETWORK" ||
    rawMessage.includes("network error") ||
    rawMessage.includes("connection refused") ||
    rawCode === "ENOTFOUND"
  ) {
    return {
      title: "Không thể kết nối đến máy chủ",
      message:
        "Ứng dụng không thể kết nối tới máy chủ Backend (http://localhost:8080).",
      suggestion:
        "Vui lòng kiểm tra lại kết nối mạng hoặc đảm bảo máy chủ backend đang chạy, sau đó bấm 'Thử lại kết nối'.",
      technicalDetail: err?.message || "ERR_NETWORK: Connection refused",
      type: "network",
      canRetry: true,
    };
  }

  // 3. Hết phiên đăng nhập (401 / 403)
  if (status === 401 || status === 403) {
    return {
      title: "Phiên đăng nhập đã hết hạn",
      message:
        "Tài khoản của bạn đã hết phiên làm việc hoặc chưa được cấp quyền truy cập.",
      suggestion:
        "Vui lòng quay lại hoặc đăng nhập lại tài khoản để tiếp tục quá trình ôn tập.",
      technicalDetail: `HTTP ${status}: ${backendDetail || "Unauthorized"}`,
      type: "auth",
      canRetry: false,
    };
  }

  // 3b. Đang có bài thi dở dang (409 / ACTIVE_ATTEMPT_EXISTS)
  if (status === 409 || fullRaw.includes("active_attempt") || fullRaw.includes("active attempt") || fullRaw.includes("in progress")) {
    return {
      title: "Bạn đang có một bài thi chưa hoàn tất",
      message:
        "Theo quy định của hệ thống, mỗi người học chỉ được phép tồn tại duy nhất 1 bài thi đang dở dang (InProgress) có hiệu lực trong 60 phút.",
      suggestion:
        "Bạn có thể tiếp tục làm bài thi cũ, hoặc bấm 'Hủy bài dở dang' để giải phóng khóa và tạo bài mới.",
      type: "active_attempt",
      canRetry: false,
    };
  }

  // 4. Từ vựng thuộc KnowledgeUnit tạm ẩn / ngừng sử dụng (400 / QUIZ.INACTIVE_KNOWLEDGE_UNIT)
  if (
    errRes?.errorCode === "QUIZ.INACTIVE_KNOWLEDGE_UNIT" ||
    fullRaw.includes("quiz.inactive_knowledge_unit") ||
    fullRaw.includes("currently inactive")
  ) {
    return {
      title: "Một số từ vựng hiện đang tạm ẩn",
      message:
        "Danh sách bạn chọn có chứa từ vựng thuộc đơn vị kiến thức đang tạm ẩn hoặc ngừng sử dụng nên không thể tạo bài Quiz.",
      suggestion:
        "Vui lòng quay lại Sổ tay SRS, bỏ chọn hoặc xóa các từ đang tạm ẩn rồi bắt đầu lại nhé!",
      technicalDetail: `HTTP ${status}: ${backendDetail || errRes?.errorCode || "QUIZ.INACTIVE_KNOWLEDGE_UNIT"}`,
      type: "eligibility",
      canRetry: false,
      showSuggestion: true,
    };
  }

  // 4a. Không có câu hỏi nào trong ngân hàng đề thi (400 / 404 / NO_QUESTIONS_AVAILABLE)
  if (
    fullRaw.includes("no_questions_available") ||
    fullRaw.includes("no bank questions found") ||
    fullRaw.includes("no questions") ||
    (fullRaw.includes("question") && (fullRaw.includes("not found") || fullRaw.includes("empty") || fullRaw.includes("chưa có câu hỏi")))
  ) {
    return {
      title: "Chưa có câu hỏi trong ngân hàng đề thi",
      message:
        "Tất cả các từ vựng bạn vừa chọn hiện chưa có câu hỏi trắc nghiệm tương ứng trong ngân hàng đề thi (đang được Giám tuyển biên soạn).",
      suggestion:
        "Vui lòng quay lại Sổ tay SRS và tick chọn các từ vựng khác để làm bài nhé!",
      technicalDetail: `HTTP ${status}: ${backendDetail || "No bank questions found for the selected items."}`,
      type: "eligibility",
      canRetry: false,
    };
  }

  // 4b. Lỗi không có thẻ đến hạn hôm nay (404 / NO_DUE_ITEMS)
  if (
    status === 404 ||
    fullRaw.includes("no_due_items") ||
    fullRaw.includes("no due") ||
    fullRaw.includes("không có từ vựng")
  ) {
    return {
      title: "Hôm nay không có từ nào cần ôn tập",
      message:
        "Tuyệt vời! Tất cả các từ vựng trong sổ tay của bạn hiện tại đều chưa đến hạn ôn tập hôm nay.",
      suggestion:
        "Bạn có thể quay lại Sổ tay SRS để chọn các từ muốn luyện tập tự do, hoặc xem thêm video để lưu từ mới nhé!",
      technicalDetail: `HTTP ${status}: ${backendDetail || "No due items"}`,
      type: "eligibility",
      canRetry: false,
    };
  }

  // 5. Lỗi điều kiện thẻ (400 - Thẻ chưa đủ điều kiện / validation)
  if (
    status === 400 &&
    (fullRaw.includes("eligible") ||
      fullRaw.includes("between 2 and 50") ||
      fullRaw.includes("at least one item") ||
      fullRaw.includes("validation"))
  ) {
    return {
      title: "Chưa chọn từ vựng để làm Quiz",
      message:
        "Bài thi trắc nghiệm Quiz cần tối thiểu 1 từ vựng hợp lệ trong Sổ tay SRS để hệ thống tạo câu hỏi.",
      suggestion:
        "Hãy quay lại Sổ tay SRS và tick chọn từ vựng trước khi bắt đầu bài thi nhé!",
      technicalDetail: `HTTP 400: ${backendDetail || "At least one item must be selected"}`,
      type: "eligibility",
      canRetry: false,
    };
  }

  // 5. Lỗi máy chủ nội bộ (500 / 502 / 503)
  if (status && status >= 500) {
    return {
      title: "Máy chủ đang gặp sự cố tạm thời",
      message:
        "Máy chủ xử lý đề thi gặp trục trặc nội bộ (HTTP 500). Đội ngũ kỹ thuật đang kiểm tra và khắc phục.",
      suggestion:
        "Bạn có thể bấm 'Thử lại kết nối' sau ít phút hoặc quay lại Sổ tay SRS.",
      technicalDetail: `HTTP ${status}: ${backendDetail || "Internal Server Error"}`,
      type: "server",
      canRetry: true,
    };
  }

  // 6. Lỗi chung khác
  return {
    title: "Không thể tải đề thi Quiz",
    message:
      backendDetail ||
      err?.message ||
      "Đã xảy ra lỗi không xác định trong quá trình khởi tạo đề thi.",
    suggestion:
      "Vui lòng quay lại kiểm tra danh sách từ vựng đã chọn hoặc bấm thử lại.",
    technicalDetail: err?.message || String(err),
    type: "unknown",
    canRetry: true,
  };
}

function SrsQuizContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const attemptIdParam = searchParams.get("attemptId");
  const attemptIdParamRef = useRef<string | null>(attemptIdParam);
  if (attemptIdParam) {
    attemptIdParamRef.current = attemptIdParam;
  }
  const wordsParam = searchParams.get("words");
  const statusParam = searchParams.get("status");
  const titleParam = searchParams.get("title");
  const modeParam = (searchParams.get("mode") as "exam" | "practice") || "exam";
  const [activeMode, setActiveMode] = useState<"exam" | "practice">(modeParam);
  const feedbackParam =
    (searchParams.get("feedback") as "instant" | "end") ||
    (activeMode === "exam" ? "end" : "instant");
  const pendingQuizConfigRef = useRef<PendingQuizLaunch | null>(null);
  const activeAttemptIdRef = useRef<string | null>(null);

  // State quản lý bài thi từ API
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [quizId, setQuizId] = useState<string | null>(null);
  const [quizCardIds, setQuizCardIds] = useState<string[]>([]);
  const [questions, setQuestions] = useState<SrsQuizQuestion[]>([]);
  const [isLoadingQuiz, setIsLoadingQuiz] = useState<boolean>(true);
  const [quizLoadError, setQuizLoadError] = useState<ParsedQuizError | null>(null);
  const [skippedItems, setSkippedItems] = useState<SkippedItemDto[]>([]);
  const [showSkippedNoticeModal, setShowSkippedNoticeModal] = useState<boolean>(false);

  // Hàng đợi lưu đáp án tức thời theo từng câu hỏi (POST/PUT /api/srs/attempts/{attemptId}/details)
  const detailIdMapRef = useRef<Record<string, string>>({});
  const detailSaveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const detailDebounceTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const lastSavedAnswerRef = useRef<Record<string, string>>({});
  const aiEvalPollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      Object.values(detailDebounceTimersRef.current).forEach((t) => clearTimeout(t));
      if (aiEvalPollTimerRef.current) clearTimeout(aiEvalPollTimerRef.current);
    };
  }, []);

  const clearPendingDetailTimers = useCallback(() => {
    Object.values(detailDebounceTimersRef.current).forEach((t) => clearTimeout(t));
    detailDebounceTimersRef.current = {};
  }, []);

  const enqueueSaveQuestionDetail = useCallback(
    (attId: string, qId: string, answerText: string, timeSpentMs: number) => {
      const trimmed = answerText.trim();
      if (!attId || !qId) return;
      const cacheKey = `${attId}:${qId}`;
      if (lastSavedAnswerRef.current[cacheKey] === trimmed) return;

      detailSaveQueueRef.current = detailSaveQueueRef.current
        .then(async () => {
          const safeMs = Math.min(600000, Math.max(800, Math.round(timeSpentMs || 1000)));
          if (!detailIdMapRef.current[qId] && typeof window !== "undefined") {
            try {
              const cached = JSON.parse(
                localStorage.getItem(`srs_attempt_details_${attId}`) || "{}"
              );
              if (cached && typeof cached === "object") {
                detailIdMapRef.current = { ...cached, ...detailIdMapRef.current };
              }
            } catch {}
          }

          const existingDetailId = detailIdMapRef.current[qId];
          if (existingDetailId) {
            if (!trimmed) {
              // Học viên hủy chọn (Deselect / Unanswered) -> gọi DELETE /api/srs/attempts/{attId}/details/{detailId}
              try {
                await srsApi.deleteAttemptDetail(attId, existingDetailId);
              } catch (delErr) {
                console.warn("Lỗi khi xóa detail đáp án:", delErr);
              }
              delete detailIdMapRef.current[qId];
              lastSavedAnswerRef.current[cacheKey] = "";
              if (typeof window !== "undefined") {
                try {
                  const cached = JSON.parse(
                    localStorage.getItem(`srs_attempt_details_${attId}`) || "{}"
                  );
                  delete cached[qId];
                  localStorage.setItem(
                    `srs_attempt_details_${attId}`,
                    JSON.stringify(cached)
                  );
                } catch {}
              }
              return;
            }

            await srsApi.updateAttemptDetail(attId, existingDetailId, {
              selectedAnswer: trimmed,
              timeSpentMs: safeMs,
            });
            lastSavedAnswerRef.current[cacheKey] = trimmed;
            return;
          }

          if (!trimmed) {
            lastSavedAnswerRef.current[cacheKey] = "";
            return;
          }

          try {
            const newDetailId = await srsApi.createAttemptDetail(attId, {
              quizItemId: qId,
              selectedAnswer: trimmed,
              timeSpentMs: safeMs,
            });
            if (newDetailId) {
              detailIdMapRef.current[qId] = newDetailId;
              if (typeof window !== "undefined") {
                try {
                  localStorage.setItem(
                    `srs_attempt_details_${attId}`,
                    JSON.stringify(detailIdMapRef.current)
                  );
                } catch {}
              }
            }
            lastSavedAnswerRef.current[cacheKey] = trimmed;
          } catch (detailErr: any) {
            if (detailErr?.response?.status === 409) {
              console.warn(`Detail câu hỏi ${qId} đã được ghi trên server trước đó (409).`);
            } else {
              console.warn(`Lỗi lưu đáp án nháp câu ${qId}:`, detailErr);
            }
          }
        })
        .catch(() => {});
    },
    []
  );

  // State đồng hồ đếm ngược 24 giờ
  const [timeRemaining, setTimeRemaining] = useState<number>(86400);
  const [isExpired, setIsExpired] = useState<boolean>(false);
  const expireTimeMsRef = useRef<number | null>(null);
  const hasAutoExpiredRef = useRef<boolean>(false);

  // Bộ đo thời gian thực tế từng câu hỏi (elapsedMs)
  const questionActiveStartRef = useRef<number>(Date.now());
  const questionElapsedTimesRef = useRef<Record<number, number>>({});

  // State tương tác trong bài thi
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({}); // { [index]: choiceId }

  // Tích lũy thời gian thực tế học viên suy nghĩ câu hiện tại (đo elapsedMs)
  const recordCurrentQuestionElapsed = useCallback(
    (targetIndex?: number) => {
      const idx = targetIndex !== undefined ? targetIndex : currentIndex;
      const now = Date.now();
      const delta = now - questionActiveStartRef.current;
      if (delta > 0 && delta < 3600000) {
        questionElapsedTimesRef.current[idx] =
          (questionElapsedTimesRef.current[idx] || 0) + delta;
      }
      questionActiveStartRef.current = now;
    },
    [currentIndex]
  );

  // State nộp bài và tổng kết điểm
  const hasInitiatedRef = useRef<string | null>(null);
  const isInitializingRef = useRef<boolean>(false);
  const isSubmittingRef = useRef<boolean>(false);
  const hasSubmittedRef = useRef<boolean>(false);
  const isTrappingBackRef = useRef<boolean>(false);
  const isRestartingRef = useRef<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showConfirmSubmitModal, setShowConfirmSubmitModal] = useState<boolean>(false);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [sessionResult, setSessionResult] = useState<QuizSessionResult | null>(null);
  const [isRefreshingAi, setIsRefreshingAi] = useState<boolean>(false);
  const lastSubmittedAnswersRef = useRef<Record<number, string>>({});
  const [isMounted, setIsMounted] = useState<boolean>(false);

  // State hủy bài thi (Cancel Quiz Attempt - Part 2.2)
  const [showCancelModal, setShowCancelModal] = useState<boolean>(false);
  const [isCancelling, setIsCancelling] = useState<boolean>(false);

  // State giải phóng bài thi bị kẹt dở dang 409 (Part 2.3)
  const [stuckAttemptId, setStuckAttemptId] = useState<string | null>(null);
  const [isCancellingStuck, setIsCancellingStuck] = useState<boolean>(false);
  const [isResumingStuck, setIsResumingStuck] = useState<boolean>(false);
  const [showResumePromptModal, setShowResumePromptModal] = useState<boolean>(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Khôi phục và tiếp tục làm bài thi đang dở dang (Auto-Resume / Seamless UX)
  const resumeAttemptById = useCallback(async (idToResume?: string): Promise<boolean> => {
    setIsResumingStuck(true);
    try {
      // 1. Ưu tiên hàng đầu: Khôi phục trực tiếp từ snapshot cục bộ đã lưu khi tạo đề
      if (typeof window !== "undefined") {
        const rawSnapshot = localStorage.getItem("srs_active_quiz_snapshot");
        if (rawSnapshot) {
          try {
            const cachedAttempt = JSON.parse(rawSnapshot);
            const cachedId = cachedAttempt.id || cachedAttempt.attemptId;
            const isMatch = !idToResume || !cachedId || cachedId === idToResume;
            const hasCanonicalBankIds =
              Array.isArray(cachedAttempt?.questions) &&
              cachedAttempt.questions.length > 0 &&
              cachedAttempt.questions.every((q: any) => Boolean(q?.bankQuestionId));
            if (hasCanonicalBankIds && isMatch) {
              const activeId = cachedId || idToResume;
              const mapped = mapQuizAttemptDtoToQuestions(cachedAttempt);

              // Khôi phục danh sách từ vựng bị bỏ qua (skippedItems) nếu có trong snapshot
              if (Array.isArray(cachedAttempt?.skippedItems) && cachedAttempt.skippedItems.length > 0) {
                setSkippedItems(cachedAttempt.skippedItems);
                setShowSkippedNoticeModal(true);
              } else {
                setSkippedItems([]);
              }

              let cachedAnswers: Record<number, string> = {};
              try {
                const ansRaw = localStorage.getItem("srs_active_quiz_answers");
                if (ansRaw) cachedAnswers = JSON.parse(ansRaw);
              } catch {}

              const firstUnansweredIndex = mapped.findIndex((_, idx) => !cachedAnswers[idx]);
              const targetIndex = firstUnansweredIndex >= 0 ? firstUnansweredIndex : 0;

              setAttemptId(activeId);
              setStuckAttemptId(activeId);
              setQuestions(mapped);
              setAnswers(cachedAnswers);
              setCurrentIndex(targetIndex);
              setSelectedOptionId(cachedAnswers[targetIndex] || null);

              detailIdMapRef.current = {};
              lastSavedAnswerRef.current = {};
              try {
                const cachedDetails = JSON.parse(
                  localStorage.getItem(`srs_attempt_details_${activeId}`) || "{}"
                );
                if (cachedDetails && typeof cachedDetails === "object") {
                  detailIdMapRef.current = cachedDetails;
                }
              } catch {}

              const startTimeMs = cachedAttempt.createdAt
                ? new Date(cachedAttempt.createdAt).getTime()
                : Date.now();
              const expireTimeMs = cachedAttempt.expiresAt
                ? new Date(cachedAttempt.expiresAt).getTime()
                : startTimeMs + 24 * 60 * 60 * 1000;
              const initialRemaining = Math.max(0, Math.floor((expireTimeMs - Date.now()) / 1000));

              // Nếu bài thi trong snapshot đã quá hạn -> Dọn sạch storage và chốt Expired trên Backend
              if (initialRemaining <= 0) {
                if (typeof window !== "undefined") {
                  if (activeId) localStorage.removeItem(`srs_attempt_details_${activeId}`);
                  localStorage.removeItem("srs_active_quiz_snapshot");
                  localStorage.removeItem("srs_active_quiz_answers");
                  localStorage.removeItem("srs_active_attempt_id");
                  sessionStorage.removeItem("srs_active_attempt_id");
                }
                if (activeId) {
                  const waitMs = Math.max(0, expireTimeMs + 2000 - Date.now());
                  if (waitMs > 0) {
                    setTimeout(() => {
                      srsApi.expireAttempt(activeId).catch(() => {});
                    }, waitMs);
                  } else {
                    srsApi.expireAttempt(activeId).catch(() => {});
                  }
                }
                return false;
              }

              expireTimeMsRef.current = expireTimeMs;
              hasAutoExpiredRef.current = false;
              setTimeRemaining(initialRemaining > 0 ? initialRemaining : 86400);
              setIsExpired(false);

              localStorage.setItem("srs_active_attempt_id", activeId);
              sessionStorage.setItem("srs_active_attempt_id", activeId);

              setQuizLoadError(null);
              return true;
            }
          } catch (parseErr) {
            console.error("Lỗi parse snapshot cục bộ:", parseErr);
          }
        }
      }

      // 2. Thử khôi phục từ backend nếu có idToResume (SRS 2.0: GET /api/srs/attempts/{attemptId})
      if (!idToResume) return false;
      const res = await srsApi.getAttemptById(idToResume);

      // NẾU BÀI THI ĐÃ HOÀN THÀNH: Tải kết quả và hiển thị trực tiếp màn hình tổng kết QuizSummary (không redirect /srs)
      if (res?.status === "Completed") {
        if (isRestartingRef.current) return false;
        try {
          const finishedResult = await srsApi.getAttemptResult(idToResume);
          if (finishedResult) {
            const mappedQuestions = mapQuizAttemptDtoToQuestions(res);
            setQuestions(mappedQuestions);
            applySubmittedResult(finishedResult, {}, false, mappedQuestions);
            setAttemptId(idToResume);
            if (finishedResult.quizId) setQuizId(finishedResult.quizId);
            setIsCompleted(true);
            setIsLoadingQuiz(false);
            if (typeof window !== "undefined") {
              localStorage.removeItem("srs_active_attempt_id");
              sessionStorage.removeItem("srs_active_attempt_id");
              saveLastCompletedQuizAttemptId(idToResume);
              sanitizeSrsQuizUrl();
            }
            return true;
          }
        } catch (fetchErr) {
          console.warn("Không thể tải kết quả bài thi đã hoàn thành:", fetchErr);
        }
      }

      // KIỂM TRA TRẠNG THÁI BÀI THI TỪ BACKEND:
      // Nếu bài thi đã kết thúc (Canceled, Expired) hoặc đã quá hạn expiresAt:
      // Tuyệt đối KHÔNG khôi phục, dọn sạch storage!
      const isDeadStatus =
        res?.status === "Canceled" ||
        res?.status === "Expired";
      const startTimeMs = res?.createdAt
        ? new Date(res.createdAt).getTime()
        : Date.now();
      const expireTimeMs = res?.expiresAt
        ? new Date(res.expiresAt).getTime()
        : startTimeMs + 24 * 60 * 60 * 1000;
      const initialRemaining = Math.max(0, Math.floor((expireTimeMs - Date.now()) / 1000));
      const isPastDue = initialRemaining <= 0;

      if (isDeadStatus || isPastDue) {
        console.warn(
          `Bài thi ${idToResume} không hợp lệ để khôi phục (Status: ${res?.status}, Hết hạn: ${isPastDue}). Đang chuyển hướng về trang SRS...`
        );
        if (typeof window !== "undefined") {
          localStorage.removeItem("srs_active_attempt_id");
          sessionStorage.removeItem("srs_active_attempt_id");
          localStorage.removeItem("srs_active_quiz_snapshot");
          localStorage.removeItem("srs_active_quiz_answers");
          clearLastCompletedQuizAttemptId();
          sanitizeSrsQuizUrl();
        }
        if (res?.status === "InProgress" && isPastDue) {
          try {
            const waitMs = Math.max(0, expireTimeMs + 2000 - Date.now());
            if (waitMs > 0) await new Promise((r) => setTimeout(r, waitMs));
            await srsApi.expireAttempt(idToResume);
          } catch {}
        }
        // Tuyệt đối không sinh đề mới khi bài thi đã kết thúc / đã bị hủy -> Điều hướng về /srs
        router.replace("/srs");
        return true;
      }

      const items = Array.isArray(res?.questions) ? res.questions : [];
      if (items.length === 0) {
        console.warn("Bài thi dở dang không có câu hỏi (0 items), tự động hủy để giải phóng khóa:", idToResume);
        try {
          await srsApi.deleteAttempt(idToResume);
          if (typeof window !== "undefined") {
            localStorage.removeItem(`srs_attempt_details_${idToResume}`);
            localStorage.removeItem("srs_active_attempt_id");
            sessionStorage.removeItem("srs_active_attempt_id");
          }
        } catch (cancelErr) {
          console.error("Lỗi khi tự động hủy bài thi rỗng:", cancelErr);
        }
        return false;
      }

      const candidateIds = (res.questions || [])
        .map((q: any) => q.savedItemId || q.itemId)
        .filter(Boolean) as string[];
      const userItemsMap = await loadUserItemsMapForQuiz(candidateIds);
      const restoredQuestions = mapQuizAttemptDtoToQuestions(res, userItemsMap);
      const activeId = res.id || idToResume;
      if (res?.quizId) {
        setQuizId(res.quizId);
      }

      // Khôi phục map detailId đã lưu (nếu cùng trình duyệt) & đáp án đã chọn trên Backend
      detailIdMapRef.current = {};
      lastSavedAnswerRef.current = {};
      if (typeof window !== "undefined") {
        try {
          const cachedDetails = JSON.parse(
            localStorage.getItem(`srs_attempt_details_${activeId}`) || "{}"
          );
          if (cachedDetails && typeof cachedDetails === "object") {
            detailIdMapRef.current = cachedDetails;
          }
        } catch {}
      }

      const restoredAnswers: Record<number, string> = {};
      items.forEach((q, idx) => {
        const savedAns = q.selectedAnswer;
        if (savedAns) {
          restoredAnswers[idx] = savedAns;
          const qKey = q.itemId || restoredQuestions[idx]?.id;
          if (qKey) {
            lastSavedAnswerRef.current[`${activeId}:${qKey}`] = savedAns.trim();
          }
        }
      });

      // Tìm câu đầu tiên chưa trả lời để đưa học viên vào đúng vị trí đó
      const firstUnansweredIndex = items.findIndex((q) => !q.selectedAnswer);
      const targetIndex = firstUnansweredIndex >= 0 ? firstUnansweredIndex : 0;

      activeAttemptIdRef.current = activeId;
      clearPendingQuizLaunch();
      clearLastCompletedQuizAttemptId();
      sanitizeSrsQuizUrl();
      setAttemptId(activeId);
      setStuckAttemptId(activeId);
      setQuestions(restoredQuestions);
      setAnswers(restoredAnswers);
      setCurrentIndex(targetIndex);
      setSelectedOptionId(restoredAnswers[targetIndex] || null);

      // Khôi phục danh sách từ vựng bị bỏ qua (skippedItems) nếu có
      if (Array.isArray(res?.skippedItems) && res.skippedItems.length > 0) {
        setSkippedItems(res.skippedItems);
        setShowSkippedNoticeModal(true);
      } else {
        setSkippedItems([]);
      }

      // Khôi phục đồng hồ đếm ngược 24 giờ theo startedAt từ Backend
      expireTimeMsRef.current = expireTimeMs;
      hasAutoExpiredRef.current = false;
      setTimeRemaining(initialRemaining > 0 ? initialRemaining : 86400);
      setIsExpired(false);

      // Lưu lại vào cả localStorage và sessionStorage để không bao giờ bị mất
      if (typeof window !== "undefined") {
        localStorage.setItem("srs_active_attempt_id", activeId);
        sessionStorage.setItem("srs_active_attempt_id", activeId);
      }

      setQuizLoadError(null);
      return true;
    } catch (err: any) {
      console.error("Lỗi khi tự động khôi phục bài thi cũ:", err);
      return false;
    } finally {
      setIsResumingStuck(false);
    }
  }, []);

  // 1. Khởi tạo đề thi Quiz từ Backend qua SRS 2.0 (POST /api/srs/quizzes)
  const initQuizAttempt = useCallback(
    async (forceNew: boolean = false, overrideCardIds?: string[]) => {
      if (isRestartingRef.current) return;
      if (!forceNew && (isInitializingRef.current || hasSubmittedRef.current || isCompleted)) return;
      if (forceNew) {
        hasSubmittedRef.current = false;
      }
      isInitializingRef.current = true;
      isSubmittingRef.current = false;
      setIsLoadingQuiz(true);
      setQuizLoadError(null);
      setAttemptId(null);
      setQuizId(null);
      setStuckAttemptId(null);
      clearPendingDetailTimers();
      detailIdMapRef.current = {};
      lastSavedAnswerRef.current = {};
      if (aiEvalPollTimerRef.current) {
        clearTimeout(aiEvalPollTimerRef.current);
        aiEvalPollTimerRef.current = null;
      }
      setCurrentIndex(0);
      setSelectedOptionId(null);
      setAnswers({});
      setShowConfirmSubmitModal(false);
      setShowCancelModal(false);
      setIsCompleted(false);
      setSessionResult(null);
      setTimeRemaining(86400);
      setIsExpired(false);
      expireTimeMsRef.current = null;
      questionElapsedTimesRef.current = {};
      questionActiveStartRef.current = Date.now();

      try {
        const pendingLaunch =
          pendingQuizConfigRef.current || readPendingQuizLaunch();
        if (pendingLaunch) {
          pendingQuizConfigRef.current = pendingLaunch;
        }
        const effectiveMode = pendingLaunch?.mode || modeParam;
        setActiveMode(effectiveMode);

        // Kiểm tra nếu bài thi vừa bị hủy gần đây hoặc người dùng bấm Back từ trang SRS về lại URL cũ
        if (typeof window !== "undefined" && !forceNew) {
          const isPendingDiscardActive = Boolean(pendingLaunch?.discardActive);
          if (isPendingDiscardActive) {
            sessionStorage.removeItem("srs_quiz_cancelled_at");
          } else {
            const cancelledAt = Number(sessionStorage.getItem("srs_quiz_cancelled_at") || 0);
            const isRecentlyCancelled = Date.now() - cancelledAt < 3600000;
            const isStarted = sessionStorage.getItem("srs_quiz_session_started");

            if (isRecentlyCancelled && !isStarted && (wordsParam || attemptIdParam)) {
              console.info("Người dùng back về URL bài thi đã hủy mà không bấm Làm bài mới. Đang quay về /srs...");
              clearPendingQuizLaunch();
              router.replace("/srs");
              return;
            }
          }
        }

        const requestedAttemptId = attemptIdParamRef.current;
        attemptIdParamRef.current = null;
        const pendingResumeId = consumePendingQuizResume();

        const hasPendingItems = Boolean(
          (overrideCardIds && overrideCardIds.length > 0) ||
          (pendingLaunch?.itemIds && pendingLaunch.itemIds.length > 0)
        );

        if (hasPendingItems || forceNew) {
          clearLastCompletedQuizAttemptId();
        }

        if (!forceNew && !hasPendingItems) {
          // Ưu tiên khôi phục theo: deep-link (?attemptId=...) -> pendingResume (từ /srs hoặc /srs/history)
          // -> phiên đang dở (localStorage/sessionStorage) -> kết quả vừa nộp (F5 trên Quiz Result)
          const explicitResumeId = requestedAttemptId || pendingResumeId;
          const targetResumeId =
            explicitResumeId ||
            (typeof window !== "undefined"
              ? localStorage.getItem("srs_active_attempt_id") ||
                sessionStorage.getItem("srs_active_attempt_id") ||
                readLastCompletedQuizAttemptId()
              : null);

          if (targetResumeId) {
            const resumed = await resumeAttemptById(targetResumeId);
            if (resumed) {
              setIsLoadingQuiz(false);
              return;
            }
            if (explicitResumeId) {
              sanitizeSrsQuizUrl();
              router.replace("/srs");
              return;
            }
            clearLastCompletedQuizAttemptId();
          }
        } else if (requestedAttemptId) {
          // Người dùng bấm trực tiếp vào deep-link có ?attemptId=...
          const resumed = await resumeAttemptById(requestedAttemptId);
          if (resumed) {
            setIsLoadingQuiz(false);
            return;
          }
          sanitizeSrsQuizUrl();
          router.replace("/srs");
          return;
        }

      let cardIds: string[] = [];
      if (overrideCardIds && overrideCardIds.length > 0) {
        cardIds = overrideCardIds;
      } else if (pendingLaunch?.itemIds && pendingLaunch.itemIds.length > 0) {
        cardIds = pendingLaunch.itemIds;
      } else if (wordsParam && wordsParam.trim()) {
        cardIds = wordsParam
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
      }

      // Kiểm tra định dạng GUID hợp lệ: loại bỏ hoàn toàn các ID mẫu hoặc dữ liệu giả lập (mock data)
      const isGuid = (val: string) =>
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

      const invalidMockIds = cardIds.filter((id) => !isGuid(id));
      if (invalidMockIds.length > 0) {
        setQuizLoadError({
          title: "Sổ tay chưa có từ vựng đã lưu",
          message:
            "Bài thi Quiz trắc nghiệm cần các từ vựng thật đã được lưu trong sổ tay để tạo bộ câu hỏi và các phương án A, B, C, D.",
          suggestion:
            "Hãy vào khám phá video bài học và bấm 'Lưu vào sổ tay' để thêm từ mới trước khi làm bài Quiz nhé!",
          technicalDetail: `Phát hiện ID không hợp lệ: ${invalidMockIds.slice(0, 3).join(", ")}${invalidMockIds.length > 3 ? "..." : ""}`,
          type: "eligibility",
          canRetry: false,
        });
        setIsLoadingQuiz(false);
        return;
      }

      let attempt: QuizAttemptDetailDto;
      const effectiveQuizMode =
        pendingQuizConfigRef.current?.mode || modeParam;
      const preferredQuizMode =
        effectiveQuizMode === "practice" ? "Cramming" : "SrsReview";

      // Chỉ tạo phiên khi có danh sách từ do người học chọn từ trang Sổ tay SRS.
      // Không tự động lấy toàn bộ từ đến hạn khi vào trực tiếp /srs/quiz.
      if (cardIds.length === 0) {
        setIsLoadingQuiz(false);
        router.replace("/srs");
        return;
      }

      // Gửi đúng danh sách người học đã chọn, không cắt bớt hay tự thay từ.
      const uniqueCardIds = Array.from(new Set(cardIds));
      setQuizCardIds(uniqueCardIds);

      if (uniqueCardIds.length < 1) {
        setQuizLoadError({
          title: "Chưa chọn từ vựng để làm Quiz",
          message:
            "Bài thi Quiz trắc nghiệm cần tối thiểu 1 thẻ từ vựng để tạo đề thi. Bạn chưa chọn từ nào.",
          suggestion:
            "Vui lòng quay lại Sổ tay SRS và tick chọn từ vựng để hệ thống tạo đề thi nhé!",
          technicalDetail: `Card IDs count: ${uniqueCardIds.length} (minimum required: 1)`,
          type: "eligibility",
          canRetry: false,
        });
        setIsLoadingQuiz(false);
        return;
      }

      try {
        attempt = await srsApi.createQuiz({
          itemIds: uniqueCardIds,
          mode: preferredQuizMode,
          ...(typeof pendingLaunch?.discardActive === "boolean"
            ? { discardActive: pendingLaunch.discardActive }
            : {}),
        });
      } catch (firstErr: any) {
          const firstErrorDetail =
            firstErr?.response?.data?.detail || firstErr?.response?.data?.message || "";
          const firstErrorCode = String(
            firstErr?.response?.data?.errorCode || firstErr?.response?.data?.code || ""
          ).toUpperCase();
          const firstErrorDetailLower = String(firstErrorDetail).toLowerCase();
          const isMandatoryOverdueError =
            firstErrorCode === "QUIZ.OVERDUE_ITEMS_REQUIRED" ||
            firstErrorDetailLower.includes("mandatory overdue");

          // Nếu Backend báo lỗi thẻ không "eligible" cho SrsReview (do các thẻ chưa đến hạn ôn hôm nay),
          // tự động fallback sang chế độ Cramming để học viên vẫn tạo được đề và luyện tập bình thường.
          // Không fallback cho lỗi thiếu từ quá hạn bắt buộc vì Cramming vẫn phải giữ các từ này.
          if (
            preferredQuizMode === "SrsReview" &&
            firstErr?.response?.status === 400 &&
            !isMandatoryOverdueError &&
            (firstErrorDetailLower.includes("eligible") || firstErrorDetailLower.includes("due"))
          ) {
            console.warn(
              "Thẻ chưa đến hạn SM-2, tự động fallback sang chế độ Cramming...",
              firstErrorDetail
            );
            attempt = await srsApi.createQuiz({
              itemIds: uniqueCardIds,
              mode: "Cramming",
              ...(typeof pendingLaunch?.discardActive === "boolean"
                ? { discardActive: pendingLaunch.discardActive }
                : {}),
            });
          } else {
            throw firstErr;
          }
        }

      const candidateIds = (attempt.questions || [])
        .map((q: any) => q.savedItemId || q.itemId)
        .filter(Boolean) as string[];
      const userItemsMap = await loadUserItemsMapForQuiz(candidateIds);

      const mappedQuestions = mapQuizAttemptDtoToQuestions(attempt, userItemsMap);

      const newAttemptId = attempt.id;
      // Phòng vệ: Nếu Backend tạo ra bài thi rỗng (0 câu hỏi), tự động hủy ngay lập tức để không bị khóa 409
      if (mappedQuestions.length === 0) {
        console.warn("Backend tạo bài thi với 0 câu hỏi, tự động hủy ngay để giải phóng khóa:", newAttemptId);
        try {
          await srsApi.deleteAttempt(newAttemptId);
        } catch (cancelZeroErr) {
          console.error("Lỗi khi hủy bài thi 0 câu hỏi:", cancelZeroErr);
        }
        if (typeof window !== "undefined") {
          localStorage.removeItem("srs_active_attempt_id");
          sessionStorage.removeItem("srs_active_attempt_id");
          localStorage.removeItem("srs_active_quiz_snapshot");
          localStorage.removeItem("srs_active_quiz_answers");
        }
        setQuizLoadError({
          title: "Chưa có câu hỏi trong ngân hàng đề thi",
          message: "Các từ vựng bạn chọn hiện chưa có câu hỏi trắc nghiệm tương ứng trong ngân hàng đề thi (đang được Giám tuyển biên soạn).",
          suggestion: "Vui lòng quay lại Sổ tay SRS và tick chọn các từ vựng khác để làm bài nhé!",
          type: "eligibility",
          canRetry: false,
        });
        setIsLoadingQuiz(false);
        return;
      }

      activeAttemptIdRef.current = newAttemptId;
      clearPendingQuizLaunch();
      clearLastCompletedQuizAttemptId();
      sanitizeSrsQuizUrl();
      setAttemptId(newAttemptId);
      if (typeof window !== "undefined") {
        localStorage.setItem("srs_active_attempt_id", newAttemptId);
        sessionStorage.setItem("srs_active_attempt_id", newAttemptId);
        localStorage.setItem("srs_active_quiz_snapshot", JSON.stringify(attempt));
      }
      setQuestions(mappedQuestions);

      // Cập nhật danh sách từ vựng bị bỏ qua (skippedItems)
      const currentSkipped = attempt.skippedItems || [];
      setSkippedItems(currentSkipped);
      if (currentSkipped.length > 0) {
        setShowSkippedNoticeModal(true);
      }

      // Khởi tạo hạn chót theo expiresAt hoặc createdAt + 24 giờ từ Backend
      const startTimeMs = attempt.createdAt
        ? new Date(attempt.createdAt).getTime()
        : Date.now();
      const expireTimeMs = attempt.expiresAt
        ? new Date(attempt.expiresAt).getTime()
        : startTimeMs + 24 * 60 * 60 * 1000;
      expireTimeMsRef.current = expireTimeMs;
      hasAutoExpiredRef.current = false;
      const initialRemaining = Math.max(0, Math.floor((expireTimeMs - Date.now()) / 1000));
      setTimeRemaining(initialRemaining > 0 ? initialRemaining : 86400);
      setIsExpired(initialRemaining <= 0);

      // Bắt đầu bấm giờ cho câu đầu tiên
      questionElapsedTimesRef.current = {};
      questionActiveStartRef.current = Date.now();
    } catch (err: any) {
      console.error("Lỗi khi tạo đề thi Quiz:", err);
      const errData = err?.response?.data;
      let foundStuckId: string | null = null;
      if (errData?.attemptId && typeof errData.attemptId === "string") {
        foundStuckId = errData.attemptId;
      } else if (errData?.activeAttemptId && typeof errData.activeAttemptId === "string") {
        foundStuckId = errData.activeAttemptId;
      } else if (errData?.data?.attemptId && typeof errData.data.attemptId === "string") {
        foundStuckId = errData.data.attemptId;
      } else if (typeof errData?.detail === "string") {
        foundStuckId = errData.detail.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i)?.[0] || null;
      } else if (typeof errData?.message === "string") {
        foundStuckId = errData.message.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i)?.[0] || null;
      }
      if (!foundStuckId && typeof window !== "undefined") {
        foundStuckId =
          localStorage.getItem("srs_active_attempt_id") ||
          sessionStorage.getItem("srs_active_attempt_id");
      }

      // XỬ LÝ LỖI 409 ACTIVE_ATTEMPT_EXISTS:
      const is409Conflict =
        err?.response?.status === 409 ||
        String(errData?.code || errData?.errorCode || "").includes("ACTIVE_ATTEMPT");

      if (is409Conflict) {
        if (!foundStuckId) {
          try {
            const activeList = await srsApi.getAttempts({
              status: "InProgress",
              pageNumber: 1,
              pageSize: 1,
            });
            const activeAttempt = activeList?.items?.[0];
            if (activeAttempt?.id) {
              foundStuckId = activeAttempt.id;
              if (typeof window !== "undefined") {
                localStorage.setItem("srs_active_attempt_id", activeAttempt.id);
              }
            }
          } catch {}
        }

        setStuckAttemptId(foundStuckId);

        // Thử tự động khôi phục ngay lập tức để học viên làm tiếp mà không bị gián đoạn
        if (foundStuckId) {
          const resumed = await resumeAttemptById(foundStuckId);
          if (resumed) {
            setIsLoadingQuiz(false);
            return;
          } else {
            // Nếu không thể khôi phục (do đã quá hạn hoặc kết thúc), chốt Expired nếu quá hạn hoặc giải phóng khóa
            try {
              const stuckInfo = await srsApi.getAttemptById(foundStuckId).catch(() => null);
              if (stuckInfo?.status === "InProgress") {
                const stuckStart = stuckInfo.createdAt
                  ? new Date(stuckInfo.createdAt).getTime()
                  : Date.now();
                const stuckExpire = stuckInfo.expiresAt
                  ? new Date(stuckInfo.expiresAt).getTime()
                  : stuckStart + 24 * 60 * 60 * 1000;
                if (!Number.isNaN(stuckExpire) && stuckExpire <= Date.now()) {
                  const waitMs = Math.max(0, stuckExpire + 2000 - Date.now());
                  if (waitMs > 0) await new Promise((r) => setTimeout(r, waitMs));
                  await srsApi.expireAttempt(foundStuckId);
                } else {
                  await srsApi.deleteAttempt(foundStuckId);
                }
              }
              if (typeof window !== "undefined") {
                localStorage.removeItem(`srs_attempt_details_${foundStuckId}`);
              }
            } catch {}
          }
        }
      }

      setStuckAttemptId(foundStuckId);

      const parsed = parseQuizApiError(err);
      setQuizLoadError(parsed);
      if (typeof window !== "undefined" && (wordsParam || attemptIdParam)) {
        sanitizeSrsQuizUrl();
      }
    } finally {
      isInitializingRef.current = false;
      setIsLoadingQuiz(false);
    }
  }, [wordsParam, modeParam, attemptIdParam]);

  const initKey = `${wordsParam || ""}_${modeParam || ""}_${attemptIdParam || ""}`;
  useEffect(() => {
    if (isRestartingRef.current) return;
    if (hasSubmittedRef.current || isCompleted) return;
    if (searchParams.get("completed") === "true") return;
    if (attemptIdParam && activeAttemptIdRef.current === attemptIdParam) return;
    if (hasInitiatedRef.current === initKey) return;
    hasInitiatedRef.current = initKey;
    initQuizAttempt();
  }, [initQuizAttempt, initKey, attemptIdParam, isCompleted, searchParams]);

  // Hiệu ứng đếm ngược đồng hồ 24 giờ theo thời gian thực (tránh lệch khi chuyển tab/sleep)
  useEffect(() => {
    if (!attemptId || isCompleted || isLoadingQuiz || quizLoadError) return;

    const updateTimer = () => {
      if (!expireTimeMsRef.current) return;
      const remainingMs = expireTimeMsRef.current - Date.now();
      const remaining = Math.max(0, Math.floor(remainingMs / 1000));
      setTimeRemaining(remaining);
      if (remaining <= 0) {
        setIsExpired(true);
        setShowConfirmSubmitModal(false);
        if (typeof window !== "undefined") {
          localStorage.removeItem("srs_active_attempt_id");
        }
        if (
          remainingMs <= -2000 &&
          !hasAutoExpiredRef.current &&
          !isSubmittingRef.current
        ) {
          hasAutoExpiredRef.current = true;
          srsApi.expireAttempt(attemptId).catch(() => {});
        }
      }
    };

    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [attemptId, isCompleted, isLoadingQuiz, quizLoadError]);

  // Cảnh báo nhẹ khi người dùng vô tình đóng tab hoặc tải lại trang trong lúc làm bài thi
  useEffect(() => {
    if (!attemptId || isCompleted) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [attemptId, isCompleted]);

  // Bắt sự kiện nút Back của trình duyệt khi đang làm bài dở dang (InProgress)
  useEffect(() => {
    if (!attemptId || isCompleted) return;

    if (!isTrappingBackRef.current) {
      window.history.pushState({ inQuiz: true }, "", window.location.href);
      isTrappingBackRef.current = true;
    }

    const handlePopState = () => {
      // Khi trình duyệt pop dummy state ra khỏi history, isTrappingBackRef.current trở thành false
      isTrappingBackRef.current = false;
      // Mở popup hỏi người dùng có muốn tiếp tục làm không hay hủy bài
      setShowCancelModal(true);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [attemptId, isCompleted]);

  const currentQuestion = questions[currentIndex];
  const rawCurrentAnswer = selectedOptionId ?? answers[currentIndex] ?? "";
  const currentAnswer = rawCurrentAnswer.trim() ? rawCurrentAnswer : null;
  const realQuestions = questions.filter((q) => !q.isSkipped);
  const realQuestionsCount = realQuestions.length;
  const answeredCount = questions.filter(
    (q, idx) => !q.isSkipped && Boolean(answers[idx] && answers[idx].trim() !== "")
  ).length;
  const isAllAnswered = realQuestionsCount > 0 && answeredCount === realQuestionsCount;
  const isLastQuestion = currentIndex === questions.length - 1;

  // 2. Chọn đáp án (Trắc nghiệm hoặc Gõ chữ Writing) & tự động lưu nháp lên Backend (debounce 350ms)
  const handleSelectOption = (optionId: string) => {
    if (!currentQuestion || isSubmitting || isExpired) return;
    recordCurrentQuestionElapsed(currentIndex);
    let nextAnswers: Record<number, string>;

    // Nếu bấm lại vào chính đáp án đang chọn -> Bỏ chọn (coi như chưa chọn gì)
    const isDeselecting = Boolean(
      optionId &&
      optionId.trim() !== "" &&
      (selectedOptionId === optionId || answers[currentIndex] === optionId)
    );
    const effectiveOptionId = isDeselecting ? "" : optionId;

    if (!effectiveOptionId || effectiveOptionId.trim() === "") {
      setSelectedOptionId(null);
      setAnswers((prev) => {
        const next = { ...prev };
        delete next[currentIndex];
        nextAnswers = next;
        return next;
      });

      if (attemptId && currentQuestion.id) {
        const qId = currentQuestion.id;
        const elapsedForQ = questionElapsedTimesRef.current[currentIndex] || 1000;
        if (detailDebounceTimersRef.current[qId]) {
          clearTimeout(detailDebounceTimersRef.current[qId]);
        }
        detailDebounceTimersRef.current[qId] = setTimeout(() => {
          enqueueSaveQuestionDetail(attemptId, qId, "", elapsedForQ);
        }, 350);
      }
    } else {
      setSelectedOptionId(effectiveOptionId);
      nextAnswers = { ...answers, [currentIndex]: effectiveOptionId };
      setAnswers(nextAnswers);

      if (attemptId && currentQuestion.id) {
        const qId = currentQuestion.id;
        const elapsedForQ = questionElapsedTimesRef.current[currentIndex] || 1000;
        if (detailDebounceTimersRef.current[qId]) {
          clearTimeout(detailDebounceTimersRef.current[qId]);
        }
        detailDebounceTimersRef.current[qId] = setTimeout(() => {
          enqueueSaveQuestionDetail(attemptId, qId, effectiveOptionId, elapsedForQ);
        }, 350);
      }
    }
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("srs_active_quiz_answers", JSON.stringify(nextAnswers!));
      } catch {}
    }
    setSubmitError(null);
  };

  // 3. Chuyển câu tự do (đẩy ngay đáp án đang chọn lên Backend nếu có)
  const handleNavigateToQuestion = (targetIndex: number) => {
    if (
      targetIndex < 0 ||
      targetIndex >= questions.length ||
      targetIndex === currentIndex ||
      isSubmitting
    ) {
      return;
    }

    // Tích lũy thời gian suy nghĩ của câu hiện tại trước khi chuyển
    recordCurrentQuestionElapsed(currentIndex);

    const activeAns = selectedOptionId?.trim() ? selectedOptionId : answers[currentIndex];
    if (activeAns && activeAns.trim() !== "") {
      setAnswers((prev) => ({ ...prev, [currentIndex]: activeAns }));
      if (attemptId && currentQuestion?.id) {
        const qId = currentQuestion.id;
        if (detailDebounceTimersRef.current[qId]) {
          clearTimeout(detailDebounceTimersRef.current[qId]);
          delete detailDebounceTimersRef.current[qId];
        }
        enqueueSaveQuestionDetail(
          attemptId,
          qId,
          activeAns,
          questionElapsedTimesRef.current[currentIndex] || 1000
        );
      }
    }

    setCurrentIndex(targetIndex);
    setSelectedOptionId(answers[targetIndex] || null);
    setSubmitError(null);
    questionActiveStartRef.current = Date.now();
  };

  const applySubmittedResult = useCallback(
    (
      result: QuizAttemptResultDto,
      finalAnswers: Record<number, string>,
      timedOut: boolean = false,
      providedQuestions?: SrsQuizQuestion[]
    ) => {
      if (result.quizId) setQuizId(result.quizId);
      lastSubmittedAnswersRef.current = finalAnswers;

      const activeQuestions =
        providedQuestions && providedQuestions.length > 0
          ? providedQuestions
          : questions;

      const knownDueIds = collectKnownDueWordIds(searchParams.get("dueWords"));
      const mapped = mapResultToQuizSessionData(
        result,
        activeQuestions,
        finalAnswers,
        questionElapsedTimesRef.current,
        quizCardIds,
        knownDueIds
      );
      setSessionResult({
        ...mapped.sessionResult,
        aiEvalTimedOut: timedOut && mapped.sessionResult.isEvaluated === false,
      });
      return mapped;
    },
    [questions, quizCardIds, searchParams]
  );

  const startAiEvaluationPolling = useCallback(
    (targetAttemptId: string, finalAnswers: Record<number, string>) => {
      if (aiEvalPollTimerRef.current) {
        clearTimeout(aiEvalPollTimerRef.current);
        aiEvalPollTimerRef.current = null;
      }

      let pollCount = 0;
      const MAX_POLLS = 12; // ~30s

      const pollEvaluation = async () => {
        if (isRestartingRef.current || !hasSubmittedRef.current) {
          aiEvalPollTimerRef.current = null;
          return;
        }
        pollCount += 1;
        try {
          const refreshed = await srsApi.getAttemptResult(targetAttemptId);
          if (isRestartingRef.current || !hasSubmittedRef.current) {
            aiEvalPollTimerRef.current = null;
            return;
          }
          const isDead =
            (refreshed as any).status === "Expired" ||
            (refreshed as any).status === "Canceled" ||
            (refreshed as any).status === 2 ||
            (refreshed as any).status === 3;
          if (isDead) {
            aiEvalPollTimerRef.current = null;
            applySubmittedResult(refreshed, finalAnswers, false);
            return;
          }
          const timedOut = pollCount >= MAX_POLLS && refreshed.isEvaluated === false;
          applySubmittedResult(refreshed, finalAnswers, timedOut);
          if (refreshed.isEvaluated || pollCount >= MAX_POLLS) {
            aiEvalPollTimerRef.current = null;
            return;
          }
        } catch {
          if (pollCount >= MAX_POLLS) {
            aiEvalPollTimerRef.current = null;
            setSessionResult((prev) =>
              prev ? { ...prev, aiEvalTimedOut: true } : prev
            );
            return;
          }
        }
        aiEvalPollTimerRef.current = setTimeout(pollEvaluation, 2500);
      };

      aiEvalPollTimerRef.current = setTimeout(pollEvaluation, 2500);
    },
    [applySubmittedResult]
  );

  const handleManualRefreshEvaluation = useCallback(async () => {
    if (!attemptId || isRefreshingAi) return;
    setIsRefreshingAi(true);
    try {
      const refreshed = await srsApi.getAttemptResult(attemptId);
      applySubmittedResult(
        refreshed,
        lastSubmittedAnswersRef.current,
        refreshed.isEvaluated === false
      );
    } catch {
      // Giữ trạng thái hiện tại để học viên có thể bấm kiểm tra lại
    } finally {
      setIsRefreshingAi(false);
    }
  }, [attemptId, isRefreshingAi, applySubmittedResult]);

  // 4. Nộp bài thi qua SRS 2.0: đồng bộ details còn thiếu -> PATCH /api/srs/attempts/{id}/submit -> GET /result
  const handleSubmitQuiz = async (overrideAnswers?: Record<number, string>) => {
    if (!attemptId || isSubmitting || isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    if (isExpired) {
      isSubmittingRef.current = false;
      if (typeof window !== "undefined") {
        localStorage.removeItem(`srs_attempt_details_${attemptId}`);
        localStorage.removeItem("srs_active_attempt_id");
      }
      setSubmitError(null);
      return;
    }

    // Tích lũy thời gian suy nghĩ của câu cuối cùng
    recordCurrentQuestionElapsed(currentIndex);

    // Thu thập toàn bộ đáp án của học viên
    const finalAnswers: Record<number, string> = {
      ...answers,
      ...(selectedOptionId && selectedOptionId.trim() !== ""
        ? { [currentIndex]: selectedOptionId }
        : {}),
      ...(overrideAnswers || {}),
    };

    // Chỉ yêu cầu làm tối thiểu 1 câu (cho phép nộp sớm, vd 3/10 câu -> chỉ chấm 3 câu đó)
    const hasAnyAnswer = questions.some(
      (q, idx) => !q.isSkipped && Boolean(finalAnswers[idx] && finalAnswers[idx].trim() !== "")
    );
    if (!hasAnyAnswer) {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      setSubmitError(
        "Bạn chưa trả lời câu hỏi nào. Vui lòng chọn hoặc nhập ít nhất 1 đáp án trước khi nộp bài!"
      );
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      // Flush mọi timer debounce & chỉ đồng bộ những câu thực sự đã trả lời lên Backend trước khi PATCH /submit
      clearPendingDetailTimers();
      questions.forEach((q, idx) => {
        if (q.isSkipped) return;
        const cleanAns = finalAnswers[idx] ? finalAnswers[idx].trim() : "";
        if (!cleanAns) return;
        const recordedTime = questionElapsedTimesRef.current[idx] || 0;
        const safeElapsedMs = Math.min(600000, Math.max(800, Math.round(recordedTime)));
        enqueueSaveQuestionDetail(attemptId, q.id, cleanAns, safeElapsedMs);
      });
      await detailSaveQueueRef.current;

      const result = await srsApi.submitAttempt(attemptId);
      const mapped = applySubmittedResult(result, finalAnswers);
      const {
        sessionResult: computedResult,
        cardQualities,
        actualCardIds,
        dueCardIdsInQuiz,
        totalQ,
        correctA,
        accRate,
      } = mapped;
      const updatedQuestions = computedResult.updatedQuestions;
      const dueCountInQuiz = dueCardIdsInQuiz.length;

      // Nếu Backend đang chấm AI bất đồng bộ (isEvaluated === false), tự động refresh feedback mỗi 2.5s (tối đa 30s)
      const isAttemptExpired =
        (result as any).status === "Expired" || (result as any).status === 2;
      const isAttemptCanceled =
        (result as any).status === "Canceled" || (result as any).status === 3;
      if (!isAttemptExpired && !isAttemptCanceled && result.isEvaluated === false) {
        startAiEvaluationPolling(attemptId, finalAnswers);
      }

      if (typeof window !== "undefined") {
        // Thu thập chính xác ID các thẻ đã ôn và kết quả đúng/sai từng từ
        const correctCardIds: string[] = [];
        const wrongCardIds: string[] = [];
        const historyEvents: SrsWordHistoryEvent[] = [];
        const nowIso = new Date().toISOString();

        updatedQuestions.forEach((uq, idx) => {
          const q = uq.question;
          const cId = actualCardIds[idx] || q.id;
          const isRight = Boolean(uq?.isCorrect);
          if (isRight) {
            correctCardIds.push(cId);
          } else {
            wrongCardIds.push(cId);
          }

          const prevRet = uq?.previousRetention ?? (q.sm2State?.retentionScore || 50);
          const nextRet = uq?.newRetention ?? (isRight ? Math.min(98, prevRet + 18) : Math.max(20, prevRet - 22));
          const deltaRet = nextRet - prevRet || (isRight ? 15 : -20);
          const prevInt = q.sm2State?.intervalDays || 1;
          const nextInt = uq?.newIntervalDays ?? (isRight ? Math.max(1, prevInt) : 1);

          historyEvents.push({
            id: `quiz-${attemptId || Date.now()}-${cId}`,
            wordId: cId,
            wordText: q.kanjiWord || q.itemFlashcard?.word,
            source: "quiz",
            timestamp: nowIso,
            actionLabel: isRight
              ? "Trả lời đúng trong bài Quiz trắc nghiệm"
              : "Chọn sai đáp án trong bài Quiz trắc nghiệm",
            detailNote: isRight
              ? `Câu hỏi: "${q.question}" • Đúng giúp độ nhớ tăng +${Math.abs(deltaRet)}% (${prevRet}% ➔ ${nextRet}%), chu kỳ ${prevInt}d ➔ ${nextInt}d.`
              : `Câu hỏi: "${q.question}" • Chọn sai làm độ nhớ giảm -${Math.abs(deltaRet)}% (${prevRet}% ➔ ${nextRet}%), reset chu kỳ về 1 ngày.`,
            prevRetention: prevRet,
            newRetention: nextRet,
            deltaRetention: isRight ? Math.abs(deltaRet) : -Math.abs(deltaRet),
            prevIntervalDays: prevInt,
            newIntervalDays: nextInt,
            isPositive: isRight,
            sessionId: attemptId || undefined,
          });
        });

        appendWordHistoryEvents(historyEvents);

        // Lưu trữ tổng số từ và kết quả ôn trong ngày hôm nay vào localStorage
        try {
          const todayStr = getLocalDateKey();
          const dailyKey = `srs_daily_stats_${todayStr}`;
          let currentDailyTotal = totalQ;
          let prevCardIds: string[] = [];
          let prevDueCardIds: string[] = [];
          let prevCorrectIds: string[] = [];
          let prevWrongIds: string[] = [];
          let prevCardQualities: Record<string, number> = {};

          const rawDaily = localStorage.getItem(dailyKey);
          if (rawDaily) {
            const parsedDaily = JSON.parse(rawDaily);
            currentDailyTotal = (parsedDaily?.reviewed || 0) + totalQ;
            prevCardIds = Array.isArray(parsedDaily?.reviewedCardIds) ? parsedDaily.reviewedCardIds : [];
            prevDueCardIds = Array.isArray(parsedDaily?.dueReviewedCardIds) ? parsedDaily.dueReviewedCardIds : [];
            prevCorrectIds = Array.isArray(parsedDaily?.correctCardIds) ? parsedDaily.correctCardIds : [];
            prevWrongIds = Array.isArray(parsedDaily?.wrongCardIds) ? parsedDaily.wrongCardIds : [];
            if (parsedDaily?.cardQualities && typeof parsedDaily.cardQualities === "object") {
              prevCardQualities = parsedDaily.cardQualities;
            }
          }

          const allReviewedCardIds = Array.from(new Set([...prevCardIds, ...actualCardIds]));
          const allDueReviewedCardIds = Array.from(new Set([...prevDueCardIds, ...dueCardIdsInQuiz]));
          const allCorrectIds = Array.from(new Set([...prevCorrectIds, ...correctCardIds]));
          const allWrongIds = Array.from(new Set([...prevWrongIds, ...wrongCardIds]));

          localStorage.setItem(
            dailyKey,
            JSON.stringify({
              date: todayStr,
              reviewed: currentDailyTotal,
              dueReviewed: allDueReviewedCardIds.length,
              dueReviewedCardIds: allDueReviewedCardIds,
              reviewedCardIds: allReviewedCardIds,
              correctCardIds: allCorrectIds,
              wrongCardIds: allWrongIds,
              cardQualities: { ...prevCardQualities, ...cardQualities },
              lastAccuracy: accRate,
              timestamp: Date.now(),
            })
          );
        } catch (storageErr) {
          console.error("Lỗi lưu trữ daily stats:", storageErr);
        }

        sessionStorage.setItem(
          "srs_last_quiz_completed",
          JSON.stringify({
            reviewed: totalQ,
            dueReviewed: dueCountInQuiz,
            dueReviewedCardIds: dueCardIdsInQuiz,
            correct: correctA,
            accuracy: accRate,
            solidified: updatedQuestions.filter((u) => u.isCorrect).length,
            reviewedIds: actualCardIds,
            reviewedCardIds: actualCardIds,
            correctCardIds,
            wrongCardIds,
            cardQualities,
            timestamp: Date.now(),
          })
        );
      }

      // Dọn dẹp storage phiên làm dở & giữ thanh địa chỉ sạch /srs/quiz (lưu lastCompletedAttemptId vào sessionStorage để F5 vẫn xem lại được)
      if (typeof window !== "undefined") {
        localStorage.removeItem(`srs_attempt_details_${attemptId}`);
        localStorage.removeItem("srs_active_attempt_id");
        sessionStorage.removeItem("srs_active_attempt_id");
        localStorage.removeItem("srs_active_quiz_snapshot");
        localStorage.removeItem("srs_active_quiz_answers");
        saveLastCompletedQuizAttemptId(attemptId);
        sanitizeSrsQuizUrl();
      }

      hasSubmittedRef.current = true;
      setIsCompleted(true);
    } catch (err: any) {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      console.error("Lỗi khi nộp bài Quiz:", err);
      const backendCode = err?.response?.data?.errorCode || err?.response?.data?.code;
      const errDetail = String(err?.response?.data?.detail || err?.response?.data?.message || "");

      // Nếu bài thi báo lỗi "not currently in progress" (do đã được nộp trước đó) -> gọi GET /result
      const isNotInProgress =
        backendCode === "QUIZ_ATTEMPT.NOT_IN_PROGRESS" ||
        backendCode === "QuizAttempt.NotInProgress" ||
        errDetail.toLowerCase().includes("not currently in progress");

      if (isNotInProgress) {
        try {
          const finishedResult = await srsApi.getAttemptResult(attemptId);
          if (finishedResult && (finishedResult.status === "Completed" || finishedResult.score !== undefined)) {
            if (typeof window !== "undefined") {
              localStorage.removeItem(`srs_attempt_details_${attemptId}`);
              localStorage.removeItem("srs_active_attempt_id");
              sessionStorage.removeItem("srs_active_attempt_id");
              localStorage.removeItem("srs_active_quiz_snapshot");
              localStorage.removeItem("srs_active_quiz_answers");
              saveLastCompletedQuizAttemptId(attemptId);
              sanitizeSrsQuizUrl();
            }

            applySubmittedResult(finishedResult, finalAnswers);
            const isFinishedExpired =
              (finishedResult as any).status === "Expired" || (finishedResult as any).status === 2;
            const isFinishedCanceled =
              (finishedResult as any).status === "Canceled" || (finishedResult as any).status === 3;
            if (!isFinishedExpired && !isFinishedCanceled && finishedResult.isEvaluated === false) {
              startAiEvaluationPolling(attemptId, finalAnswers);
            }
            hasSubmittedRef.current = true;
            setIsCompleted(true);
            setSubmitError(null);
            return;
          }
        } catch (fetchErr) {
          console.error("Không thể lấy kết quả bài thi đã hoàn tất:", fetchErr);
        }
      }

      if (
        backendCode === "QUIZ_ATTEMPT.EXPIRED" ||
        (err?.response?.status === 400 &&
          errDetail.toLowerCase().includes("expired"))
      ) {
        setIsExpired(true);
        setShowConfirmSubmitModal(false);
        if (typeof window !== "undefined") {
          localStorage.removeItem("srs_active_attempt_id");
          sessionStorage.removeItem("srs_active_attempt_id");
          localStorage.removeItem("srs_active_quiz_snapshot");
          localStorage.removeItem("srs_active_quiz_answers");
        }
        setSubmitError(null);
        return;
      }
      setSubmitError(
        getApiErrorMessage(err, "Không thể nộp bài thi lên máy chủ. Vui lòng bấm thử lại!")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // 5. Yêu cầu nộp bài: chỉ cần trả lời ít nhất 1 câu là mở được popup xác nhận nộp & chấm các câu đã làm
  const handleRequestSubmit = (overrideAnswers?: Record<number, string>) => {
    if (isSubmitting) return;

    const currentAns = (selectedOptionId ?? answers[currentIndex] ?? "").trim();
    const finalAnswers: Record<number, string> = {
      ...answers,
      ...(currentAns ? { [currentIndex]: currentAns } : {}),
      ...(overrideAnswers || {}),
    };

    const hasAnyAnswer = questions.some(
      (_, idx) => Boolean(finalAnswers[idx] && finalAnswers[idx].trim() !== "")
    );
    if (!hasAnyAnswer) {
      setSubmitError(
        "Bạn chưa trả lời câu hỏi nào. Vui lòng chọn hoặc nhập ít nhất 1 đáp án trước khi nộp bài!"
      );
      return;
    }

    setShowConfirmSubmitModal(true);
  };

  // 6. Nút Câu tiếp theo / Hoàn thành (lưu tức thì đáp án câu hiện tại trước khi chuyển)
  const handleConfirmAndNext = () => {
    if (!currentQuestion || isSubmitting) return;

    const isSkipped = Boolean(currentQuestion.isSkipped);
    const currentAnswer = selectedOptionId || answers[currentIndex];
    // TUYỆT ĐỐI không cho phép chuyển câu nếu chưa chọn đáp án (trừ khi là câu chờ biên soạn)
    if (!currentAnswer && !isSkipped) {
      return;
    }

    recordCurrentQuestionElapsed(currentIndex);
    const updatedAnswers = isSkipped ? { ...answers } : { ...answers, [currentIndex]: currentAnswer };
    if (!isSkipped) {
      setAnswers(updatedAnswers);
    }

    if (!isSkipped && attemptId && currentQuestion.id) {
      if (detailDebounceTimersRef.current[currentQuestion.id]) {
        clearTimeout(detailDebounceTimersRef.current[currentQuestion.id]);
        delete detailDebounceTimersRef.current[currentQuestion.id];
      }
      enqueueSaveQuestionDetail(
        attemptId,
        currentQuestion.id,
        currentAnswer,
        questionElapsedTimesRef.current[currentIndex] || 1000
      );
    }

    // Nếu ở câu cuối cùng: Giữ nguyên để học viên xem lại hoặc bấm nộp bài trên thanh Header
    if (isLastQuestion) {
      return;
    }

    // Chuyển sang câu tiếp theo
    if (currentIndex + 1 < questions.length) {
      if (
        typeof document !== "undefined" &&
        document.activeElement instanceof HTMLButtonElement
      ) {
        document.activeElement.blur();
      }
      const nextIndex = currentIndex + 1;
      setCurrentIndex(nextIndex);
      setSelectedOptionId(updatedAnswers[nextIndex] || null);
      setSubmitError(null);
      questionActiveStartRef.current = Date.now();
    }
  };

  // 7. Phím tắt Enter để chuyển câu nhanh & Escape để đóng các modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (showSkippedNoticeModal) {
          setShowSkippedNoticeModal(false);
          return;
        }
        if (showCancelModal) {
          handleDismissCancelModal();
          return;
        }
        if (showConfirmSubmitModal) {
          setShowConfirmSubmitModal(false);
          return;
        }
      }

      const isSkipped = Boolean(currentQuestion?.isSkipped);
      const hasChosen = Boolean(selectedOptionId || answers[currentIndex]) || isSkipped;
      // Chặn Enter khi người học đang chốt chữ bằng bộ gõ tiếng Nhật (Japanese IME)
      if (e.isComposing || e.keyCode === 229) {
        return;
      }
      if (
        e.key === "Enter" &&
        hasChosen &&
        !isCompleted &&
        !isLoadingQuiz &&
        !isSubmitting &&
        !showConfirmSubmitModal &&
        !showCancelModal &&
        !showSkippedNoticeModal &&
        !(typeof document !== "undefined" && Boolean(document.querySelector('[role="dialog"]')))
      ) {
        e.preventDefault();
        if (
          typeof document !== "undefined" &&
          document.activeElement instanceof HTMLElement
        ) {
          document.activeElement.blur();
        }
        handleConfirmAndNext();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    selectedOptionId,
    answers,
    currentIndex,
    currentQuestion?.isSkipped,
    isCompleted,
    isLoadingQuiz,
    isSubmitting,
    isLastQuestion,
    showConfirmSubmitModal,
    showCancelModal,
    showSkippedNoticeModal,
  ]);

  // 8. Làm lại bài thi qua API chuẩn SRS 2.0 (POST /api/srs/quizzes/{quizId}/retry)
  const handleRestart = async () => {
    if (isRestartingRef.current) return;
    isRestartingRef.current = true;

    // Thu thập danh sách ID các từ vựng của bài thi hiện tại để nếu retry theo quizId thất bại
    // thì hệ thống sẽ làm lại đúng các từ này thay vì tự động quét toàn bộ 23 từ đến hạn trong sổ tay!
    const currentCardIds = Array.from(
      new Set(
        [
          ...quizCardIds,
          ...questions.map((q) => (q as any).savedItemId || q.itemFlashcard?.id || q.id),
        ].filter((id): id is string => typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))
      )
    );

    if (!attemptId && !quizId) {
      await initQuizAttempt(true, currentCardIds);
      isRestartingRef.current = false;
      return;
    }

    setIsLoadingQuiz(true);
    hasSubmittedRef.current = false;
    setQuizLoadError(null);
    setSubmitError(null);
    setShowConfirmSubmitModal(false);
    isSubmittingRef.current = false;
    clearPendingDetailTimers();
    detailIdMapRef.current = {};
    lastSavedAnswerRef.current = {};
    if (aiEvalPollTimerRef.current) {
      clearTimeout(aiEvalPollTimerRef.current);
      aiEvalPollTimerRef.current = null;
    }

    try {
      let targetQuizId = quizId;
      if (!targetQuizId && attemptId) {
        try {
          const attemptSession = await srsApi.getAttemptById(attemptId).catch(() => null);
          if (attemptSession?.status === "Completed") {
            const prevRes = await srsApi.getAttemptResult(attemptId).catch(() => null);
            targetQuizId = prevRes?.quizId || null;
          }
        } catch {}
      }
      if (!targetQuizId) {
        throw new Error("Không tìm thấy quizId để làm lại bài thi.");
      }

      const newAttempt = await srsApi.retryQuiz(targetQuizId);
      const retryAttemptId = newAttempt.id;

      activeAttemptIdRef.current = retryAttemptId;
      hasInitiatedRef.current = `${wordsParam || ""}_${modeParam || ""}_${retryAttemptId}`;
      clearPendingQuizLaunch();
      clearLastCompletedQuizAttemptId();
      sanitizeSrsQuizUrl();
      setAttemptId(retryAttemptId);
      if (typeof window !== "undefined") {
        if (attemptId) {
          localStorage.removeItem(`srs_attempt_details_${attemptId}`);
        }
        localStorage.removeItem("srs_active_quiz_answers");
        localStorage.setItem("srs_active_attempt_id", retryAttemptId);
        sessionStorage.setItem("srs_active_attempt_id", retryAttemptId);
        localStorage.setItem("srs_active_quiz_snapshot", JSON.stringify(newAttempt));
      }

      const candidateIds = (newAttempt.questions || [])
        .map((q: any) => q.savedItemId || q.itemId)
        .filter(Boolean) as string[];
      const userItemsMap = await loadUserItemsMapForQuiz(candidateIds);
      const mapped = mapQuizAttemptDtoToQuestions(newAttempt, userItemsMap);
      setQuestions(mapped);
      setSkippedItems(newAttempt.skippedItems || []);
      setCurrentIndex(0);
      setSelectedOptionId(null);
      setAnswers({});
      setIsCompleted(false);
      setSessionResult(null);

      // Đặt lại hạn chót theo expiresAt hoặc createdAt + 24 giờ
      const startTimeMs = newAttempt.createdAt
        ? new Date(newAttempt.createdAt).getTime()
        : Date.now();
      const expireTimeMs = newAttempt.expiresAt
        ? new Date(newAttempt.expiresAt).getTime()
        : startTimeMs + 24 * 60 * 60 * 1000;
      expireTimeMsRef.current = expireTimeMs;
      const initialRemaining = Math.max(0, Math.floor((expireTimeMs - Date.now()) / 1000));
      setTimeRemaining(initialRemaining > 0 ? initialRemaining : 86400);
      setIsExpired(initialRemaining <= 0);

      questionElapsedTimesRef.current = {};
      questionActiveStartRef.current = Date.now();
    } catch (err: any) {
      console.warn("Lỗi khi retry theo quizId, tự động tạo lượt làm lại với đúng bộ từ hiện tại:", err);
      await initQuizAttempt(true, currentCardIds);
    } finally {
      setIsLoadingQuiz(false);
      setTimeout(() => {
        isRestartingRef.current = false;
      }, 350);
    }
  };

  // 9. Xác nhận hủy / tiếp tục bài thi đang làm dở dang (SRS 2.0: DELETE /api/srs/attempts/{attemptId})
  const handleDismissCancelModal = useCallback(() => {
    setShowCancelModal(false);
    // Nếu tiếp tục làm bài, khôi phục lại dummy state để bắt nút Back tiếp theo
    if (!isTrappingBackRef.current && attemptId && !isCompleted) {
      window.history.pushState({ inQuiz: true }, "", window.location.href);
      isTrappingBackRef.current = true;
    }
  }, [attemptId, isCompleted]);

  const handleConfirmCancelAttempt = async () => {
    if (!attemptId) {
      setShowCancelModal(false);
      router.replace("/srs");
      return;
    }

    setIsCancelling(true);
    clearPendingDetailTimers();
    try {
      const expireMs = expireTimeMsRef.current;
      const expiredNow =
        isExpired || (expireMs !== null && Date.now() >= expireMs);
      if (expiredNow) {
        const waitMs =
          expireMs !== null ? Math.max(0, expireMs + 2000 - Date.now()) : 0;
        if (waitMs > 0) await new Promise((r) => setTimeout(r, waitMs));
        await srsApi.expireAttempt(attemptId);
      } else {
        await srsApi.deleteAttempt(attemptId);
      }
    } catch (err: any) {
      console.warn("Backend deleteAttempt warning:", err);
    } finally {
      if (typeof window !== "undefined") {
        localStorage.removeItem(`srs_attempt_details_${attemptId}`);
        sessionStorage.setItem("srs_quiz_cancelled_at", String(Date.now()));
        sessionStorage.setItem(
          "srs_quiz_cancelled_words",
          (pendingQuizConfigRef.current?.itemIds || []).join(",") || wordsParam || ""
        );
        clearPendingQuizLaunch();
        clearLastCompletedQuizAttemptId();
        pendingQuizConfigRef.current = null;
        activeAttemptIdRef.current = null;
        sessionStorage.removeItem("srs_quiz_session_started");
        localStorage.removeItem("srs_active_attempt_id");
        sessionStorage.removeItem("srs_active_attempt_id");
        localStorage.removeItem("srs_active_quiz_snapshot");
        localStorage.removeItem("srs_active_quiz_answers");
      }
      toast.success("Đã hủy bài thi thành công. Lộ trình học tập của bạn được bảo toàn nguyên vẹn!");
      setShowCancelModal(false);
      setAttemptId(null);
      router.replace("/srs");
      setIsCancelling(false);
    }
  };

  // 9b. Tiếp tục làm tiếp bài thi cũ đang dở dang (Part 2.2b)
  const handleResumeStuckAttempt = async () => {
    setIsResumingStuck(true);
    try {
      const idToResume =
        stuckAttemptId ||
        (typeof window !== "undefined"
          ? localStorage.getItem("srs_active_attempt_id") ||
            sessionStorage.getItem("srs_active_attempt_id")
          : undefined);

      const ok = await resumeAttemptById(idToResume || undefined);
      if (ok) {
        setShowResumePromptModal(false);
        setQuizLoadError(null);
        toast.success("Đang tiếp tục bài thi dở dang của bạn!", { icon: "📝" });
      } else {
        toast.error(
          "Không thể khôi phục bài thi cũ. Bạn có thể bấm 'Hủy bài dở dang để làm lại' để tạo bài mới."
        );
      }
    } finally {
      setIsResumingStuck(false);
    }
  };

  // 10. Giải phóng bài thi bị kẹt dở dang 409 (SRS 2.0: DELETE /api/srs/attempts/{attemptId})
  const handleCancelStuckAttempt = async () => {
    setIsCancellingStuck(true);
    const toastId = toast.loading("Đang giải phóng bài thi dở dang...");
    clearPendingDetailTimers();
    try {
      const idToCancel =
        stuckAttemptId ||
        (typeof window !== "undefined"
          ? localStorage.getItem("srs_active_attempt_id") ||
            sessionStorage.getItem("srs_active_attempt_id")
          : null);

      if (idToCancel) {
        const remote = await srsApi.getAttemptById(idToCancel).catch(() => null);
        const remoteExpire = remote?.expiresAt
          ? new Date(remote.expiresAt).getTime()
          : Infinity;
        if (
          remote?.status === "InProgress" &&
          !Number.isNaN(remoteExpire) &&
          remoteExpire <= Date.now()
        ) {
          const waitMs = Math.max(0, remoteExpire + 2000 - Date.now());
          if (waitMs > 0) await new Promise((r) => setTimeout(r, waitMs));
          await srsApi.expireAttempt(idToCancel);
        } else if (!remote || remote.status === "InProgress") {
          await srsApi.deleteAttempt(idToCancel);
        }
      }

      if (typeof window !== "undefined") {
        if (idToCancel) {
          localStorage.removeItem(`srs_attempt_details_${idToCancel}`);
        }
        localStorage.removeItem("srs_active_attempt_id");
        sessionStorage.removeItem("srs_active_attempt_id");
        clearLastCompletedQuizAttemptId();
        localStorage.removeItem("srs_active_quiz_snapshot");
        localStorage.removeItem("srs_active_quiz_answers");
        sanitizeSrsQuizUrl();
      }
      setStuckAttemptId(null);
      setShowResumePromptModal(false);
      toast.success("Đã hủy bài thi dở dang thành công! Hệ thống đang tạo bài thi mới...", { id: toastId });
      await initQuizAttempt(true);
    } catch (cancelErr: any) {
      console.error("Lỗi khi giải phóng bài thi dở dang:", cancelErr);
      toast.error("Không thể hủy bài thi dở dang. Vui lòng thử lại!", { id: toastId });
    } finally {
      setIsCancellingStuck(false);
    }
  };

  const progressPercent =
    realQuestionsCount > 0
      ? Math.round((answeredCount / realQuestionsCount) * 100)
      : 0;

  // Render Popup kiểm tra bài thi dở dang InProgress khi mở/tải lại trang
  const renderResumePromptModal = () => {
    if (!isMounted || !showResumePromptModal || typeof document === "undefined") return null;
    return createPortal(
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-[99999] w-screen h-screen bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center space-y-4 shadow-2xl animate-in zoom-in-95 duration-200 my-auto"
        >
          <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/60 flex items-center justify-center shadow-md shadow-amber-500/10">
            <Clock className="w-6 h-6" />
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100">
              Bạn có bài thi đang diễn ra!
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
              Bạn có muốn tiếp tục làm bài thi này không? Nếu không, hệ thống sẽ hủy bài để giải phóng phiên làm bài cho bạn.
            </p>
          </div>

          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              type="button"
              disabled={isResumingStuck || isCancellingStuck}
              onClick={handleCancelStuckAttempt}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400 font-bold text-xs border border-rose-200/80 dark:border-rose-800 transition-colors cursor-pointer disabled:opacity-50"
            >
              {isCancellingStuck ? (
                <span className="inline-flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang hủy...</span>
                </span>
              ) : (
                <span>Hủy bài thi</span>
              )}
            </button>
            <button
              type="button"
              disabled={isResumingStuck || isCancellingStuck}
              onClick={handleResumeStuckAttempt}
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4A6B54] text-white font-bold text-xs shadow-md shadow-[#5B8267]/20 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
            >
              {isResumingStuck ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang nạp đề...</span>
                </>
              ) : (
                <span>Tiếp tục làm bài</span>
              )}
            </button>
          </div>
        </div>
      </div>,
      document.body
    );
  };

  // ── MÀN HÌNH TẢI ĐỀ THI (LOADING SKELETON) ──
  if (isLoadingQuiz || (showResumePromptModal && questions.length === 0)) {
    return (
      <div className="min-h-[500px] flex flex-col items-center justify-center p-8 space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center shadow-md shadow-[#5B8267]/20">
          <Loader2 className="w-7 h-7 animate-spin" />
        </div>
        <div className="text-center space-y-1.5 max-w-sm">
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-2">
            {showResumePromptModal ? "Đang chờ xác nhận bài thi cũ..." : "AI đang tạo đề thi trắc nghiệm..."}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {showResumePromptModal
              ? "Hệ thống phát hiện bài thi chưa hoàn tất. Vui lòng chọn làm tiếp hoặc hủy trong hộp thoại."
              : "Hệ thống đang chuẩn bị bộ câu hỏi và các phương án gây nhiễu thông minh dựa trên thẻ từ vựng của bạn."}
          </p>
        </div>

        {/* Modal kiểm tra bài thi InProgress khi vào lại trang */}
        {renderResumePromptModal()}
      </div>
    );
  }

  // ── MÀN HÌNH BÁO LỖI (ERROR STATE) ──
  if (quizLoadError) {
    const isTimeout = quizLoadError.type === "timeout";
    const isNetwork = quizLoadError.type === "network";
    const isAuth = quizLoadError.type === "auth";
    const isEligibility = quizLoadError.type === "eligibility";
    const isActiveAttempt = quizLoadError.type === "active_attempt";

    if (isEligibility) {
      return (
        <div className="min-h-[500px] h-full flex-1 flex flex-col items-center justify-center p-8 space-y-4 text-center">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center shadow-sm">
            <Sparkles className="w-7 h-7 text-[#5B8267]" />
          </div>
          <div className="space-y-1.5 max-w-sm">
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
              {quizLoadError.title}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {quizLoadError.message}
            </p>
            {quizLoadError.showSuggestion && quizLoadError.suggestion && (
              <p className="text-xs text-amber-700 dark:text-amber-300 leading-relaxed pt-1">
                {quizLoadError.suggestion}
              </p>
            )}
          </div>
          <div className="flex items-center justify-center gap-2.5 flex-wrap">
            <Link
              href="/srs"
              className="px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4A6B54] text-white text-xs font-bold transition-all shadow-md shadow-[#5B8267]/20"
            >
              Quay về Trung tâm SRS
            </Link>
            <Link
              href="/video_library"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold transition-all shadow-2xs"
            >
              <Film className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Khám phá thư viện Video</span>
            </Link>
          </div>
        </div>
      );
    }

    const IconComponent = isTimeout
      ? Clock
      : isNetwork
      ? WifiOff
      : isAuth
      ? ShieldAlert
      : isActiveAttempt
      ? BookOpen
      : AlertCircle;

    const iconColorClasses = isTimeout
      ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
      : isNetwork
      ? "bg-sky-500/10 text-sky-600 dark:text-sky-400"
      : isAuth
      ? "bg-purple-500/10 text-purple-600 dark:text-purple-400"
      : isActiveAttempt
      ? "bg-emerald-50 dark:bg-emerald-950/40 text-[#5B8267] dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/60 shadow-2xs"
      : "bg-rose-500/10 text-rose-600 dark:text-rose-400";

    return (
      <div className="max-w-md mx-auto my-10 p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-5 shadow-sm">
        <div
          className={cn(
            "w-14 h-14 mx-auto rounded-2xl flex items-center justify-center transition-transform hover:scale-105",
            iconColorClasses
          )}
        >
          <IconComponent className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <h3 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100">
            {quizLoadError.title}
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
            {quizLoadError.message}
          </p>
        </div>

        {/* Khung gợi ý xử lý thân thiện */}
        {quizLoadError.suggestion && (
          <div
            className={cn(
              "p-3.5 rounded-2xl text-left space-y-1 border",
              isActiveAttempt
                ? "bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200/70 dark:border-emerald-800/60"
                : "bg-amber-50/80 dark:bg-amber-950/30 border-amber-200/70 dark:border-amber-800/60"
            )}
          >
            <div
              className={cn(
                "text-[11px] font-bold flex items-center gap-1.5 uppercase tracking-wider",
                isActiveAttempt
                  ? "text-[#395342] dark:text-[#b5dec0]"
                  : "text-amber-800 dark:text-amber-300"
              )}
            >
              <span>{isActiveAttempt ? "Gợi ý học tập" : "Gợi ý xử lý"}</span>
            </div>
            <p
              className={cn(
                "text-xs leading-relaxed font-medium",
                isActiveAttempt
                  ? "text-[#27372e]/90 dark:text-[#c7dccd]"
                  : "text-amber-900/90 dark:text-amber-200"
              )}
            >
              {quizLoadError.suggestion}
            </p>
          </div>
        )}

        {/* Các nút hành động */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
          {isActiveAttempt ? (
            <>
              <button
                type="button"
                disabled={isResumingStuck || isCancellingStuck}
                onClick={handleResumeStuckAttempt}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4A6B54] text-white font-bold text-xs shadow-md shadow-[#5B8267]/20 transition-all cursor-pointer disabled:opacity-50 active:scale-95"
              >
                {isResumingStuck ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current" />
                )}
                <span>Tiếp tục làm bài thi cũ</span>
              </button>

              <button
                type="button"
                disabled={isCancellingStuck || isResumingStuck}
                onClick={handleCancelStuckAttempt}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-600/20 transition-all cursor-pointer disabled:opacity-50 active:scale-95"
              >
                {isCancellingStuck ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Ban className="w-3.5 h-3.5" />
                )}
                <span>Hủy bài dở dang để làm lại</span>
              </button>

              <Link
                href="/srs"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Về Sổ tay SRS</span>
              </Link>
            </>
          ) : (
            <>
              {quizLoadError.canRetry && (
                <button
                  type="button"
                  onClick={() => initQuizAttempt()}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4A6B54] text-white font-bold text-xs shadow-md shadow-[#5B8267]/20 transition-all cursor-pointer active:scale-95"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Thử lại kết nối</span>
                </button>
              )}

              <Link
                href="/srs"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Về Sổ tay SRS</span>
              </Link>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col space-y-2 sm:space-y-2.5 h-full min-h-0 pt-0.5 animate-in fade-in duration-300">
      {/* 1. Header Navigation */}
      {!isCompleted && currentQuestion && (
        <div className="shrink-0">
          <QuizHeader
            currentIndex={currentIndex}
            totalQuestions={questions.length}
            title={titleParam || undefined}
            statusKey={statusParam || undefined}
            mode={activeMode}
            feedback={feedbackParam}
            onRequestCancel={!isExpired ? () => setShowCancelModal(true) : undefined}
            onRequestSubmit={!isExpired ? () => handleRequestSubmit() : undefined}
            isSubmitting={isSubmitting}
            answeredCount={Object.keys(answers).length}
          />
        </div>
      )}

      {/* Cảnh báo khi bài thi đã hết hạn 24 giờ */}
      {isExpired && !isCompleted && (
        <div className="shrink-0 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in duration-200 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-rose-600 shrink-0 animate-pulse" />
            <div>
              <div className="font-bold text-sm text-rose-900 dark:text-rose-100">
                Phiên kiểm tra đã hết hạn (24 giờ)
              </div>
              <p className="text-xs text-rose-700 dark:text-rose-300 mt-0.5">
                Thời gian làm bài đã vượt quá 24 giờ. Kết quả những câu đã làm được bảo toàn và cập nhật lịch ôn tập.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/srs"
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs text-center transition-colors shadow-xs"
            >
              Về Sổ tay SRS
            </Link>
          </div>
        </div>
      )}

      {/* Thông báo lỗi khi nộp bài thất bại hoặc nhắc nhở chưa chọn đáp án */}
      {!isExpired && submitError && (
        <div
          className={cn(
            "p-3.5 sm:p-4 rounded-2xl border text-xs flex items-center justify-between gap-3 animate-in fade-in duration-200",
            submitError.includes("chưa chọn đáp án") || submitError.includes("chưa trả lời")
              ? "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200"
              : "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200"
          )}
        >
          <div className="flex items-center gap-2.5">
            {submitError.includes("chưa chọn đáp án") || submitError.includes("chưa trả lời") ? (
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span className="font-medium">{submitError}</span>
          </div>

          {/* Nếu là lỗi API máy chủ thì mới hiện nút Thử lại. Nếu là sót câu chưa chọn hoặc đã hết hạn thì KHÔNG hiện nút thử lại nộp */}
          {!submitError.includes("chưa chọn đáp án") &&
          !submitError.includes("chưa trả lời") &&
          !isExpired ? (
            <button
              type="button"
              onClick={() => handleSubmitQuiz()}
              disabled={isSubmitting}
              className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shrink-0 transition-colors cursor-pointer"
            >
              {isSubmitting ? "Đang gửi..." : "Thử lại"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSubmitError(null)}
              className="p-1 rounded-lg text-amber-700/60 hover:text-amber-900 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors shrink-0 cursor-pointer"
              title="Đóng thông báo"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* 2. Main Quiz Taking Experience */}
      {!isCompleted && currentQuestion ? (() => {
        const currentQuestionMeta = getQuestionTypeMeta(currentQuestion);
        const isCurrentTyping = currentQuestionMeta.isTyping;
        return (
        <div className="flex-1 min-h-0 flex flex-col pb-1 lg:pb-0">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 lg:gap-4.5 items-stretch flex-1 min-h-0 lg:h-full">
            {/* CỘT TRÁI (Left Column - 5 cols): TIẾN ĐỘ CÂU HỎI & HÀNH ĐỘNG */}
            <div className="order-2 lg:order-1 lg:col-span-5 xl:col-span-5 flex flex-col gap-3 sm:gap-3.5 min-h-0 lg:h-full">
              {/* Question Progress Tracker Card (Bảng câu hỏi - tự co giãn lấp đầy chiều cao cột trái) */}
              <div className="order-2 lg:order-1 flex-1 min-h-0 flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-4.5 shadow-2xs space-y-3">
                <div className="flex items-center justify-between pb-0.5">
                  <div>
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Bảng câu hỏi
                    </h3>
                    <div className="text-lg sm:text-xl font-black text-slate-800 dark:text-slate-100 mt-0.5">
                      Câu {currentIndex + 1}{" "}
                      <span className="text-xs font-semibold text-slate-400">
                        / {questions.length} câu
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] dark:border dark:border-[#7da78c]/45">
                      {progressPercent}%
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden my-1">
                  <div
                    className="h-full bg-[#5B8267] rounded-full transition-all duration-300"
                    style={{ width: `${Math.max(5, progressPercent)}%` }}
                  />
                </div>

                {/* Numbered Question Grid Table */}
                <div className="grid grid-cols-6 gap-1.5 sm:gap-2 py-2 px-1 flex-1 min-h-0 max-h-[300px] lg:max-h-none overflow-y-auto scrollbar-thin content-start">
                  {questions.map((q, qIdx) => {
                    const isCurrent = qIdx === currentIndex;
                    const isAnswered = Boolean(answers[qIdx] && answers[qIdx].trim() !== "");
                    const isSkipped = Boolean(q.isSkipped);
                    const qMeta = getQuestionTypeMeta(q);

                    return (
                      <button
                        key={q.id || qIdx}
                        type="button"
                        onClick={() => handleNavigateToQuestion(qIdx)}
                        title={
                          isSkipped
                            ? `Câu ${qIdx + 1} · Chờ biên soạn`
                            : isCurrent
                            ? `Câu ${qIdx + 1} · ${qMeta.label} (Đang làm)`
                            : isAnswered
                            ? `Câu ${qIdx + 1} · ${qMeta.label} (Đã trả lời)`
                            : `Câu ${qIdx + 1} · ${qMeta.label} (Chưa làm)`
                        }
                        className={cn(
                          "h-9 sm:h-10 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center transition-all cursor-pointer active:scale-95 border outline-none focus:outline-none select-none",
                          isCurrent
                            ? isSkipped
                              ? "bg-amber-600 text-white border-2 border-amber-600 shadow-sm ring-2 ring-amber-500/50 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 font-black z-10"
                              : "bg-[#5B8267] text-white border-[#5B8267] shadow-sm ring-2 ring-[#5B8267] ring-offset-2 ring-offset-white dark:ring-offset-slate-900 font-black z-10"
                            : isSkipped
                            ? "border border-dashed border-amber-300 dark:border-amber-700/60 bg-amber-50/40 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 hover:bg-amber-100/50 dark:hover:bg-amber-900/30"
                            : isAnswered
                            ? "bg-[#f3f7f4] text-[#395342] border-[#a3c4ad] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/55 hover:bg-[#e2ede5] dark:hover:bg-[#5B8267]/35"
                            : "bg-slate-50 text-slate-600 border border-slate-200/80 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-slate-300"
                        )}
                      >
                        {qIdx + 1}
                      </button>
                    );
                  })}
                </div>

                {/* Legend */}
                <div className="pt-3 mt-1 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-md bg-[#5B8267]" />
                    <span>Đang làm</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-md bg-[#7da78c]" />
                    <span>Đã chọn</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-md bg-slate-200 dark:bg-slate-700" />
                    <span>Chưa làm</span>
                  </div>
                  {questions.some((q) => q.isSkipped) && (
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-md border border-dashed border-amber-400 bg-amber-50 dark:bg-amber-950/40" />
                      <span>Chờ đề</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Button: Chuyển câu / Nộp bài */}
              <div className="order-1 lg:order-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-3 sm:p-3.5 shadow-2xs space-y-2 shrink-0">
                {!isLastQuestion ? (
                  <button
                    type="button"
                    onClick={handleConfirmAndNext}
                    disabled={isSubmitting || (!currentAnswer && !currentQuestion?.isSkipped)}
                    className={cn(
                      "w-full inline-flex items-center justify-center gap-2 px-4 py-2 sm:py-2.5 rounded-xl font-bold text-xs sm:text-sm text-white shadow-md transition-all select-none",
                      (currentAnswer || currentQuestion?.isSkipped) && !isSubmitting
                        ? "bg-[#5B8267] hover:bg-[#4a6b54] shadow-[#5B8267]/25 hover:scale-[1.01] active:scale-[0.98] cursor-pointer"
                        : "bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed shadow-none"
                    )}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Đang xử lý...</span>
                      </>
                    ) : (
                      <>
                        <span>Câu tiếp theo</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                ) : (
                  <div className="w-full text-center py-2.5 px-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                    Đã đến câu cuối cùng. Bấm <strong>Nộp bài</strong> ở thanh trên để hoàn thành.
                  </div>
                )}

                <div className="text-xs text-slate-500 dark:text-slate-400 text-center leading-relaxed">
                  {currentQuestion?.isSkipped ? (
                    <span className="text-amber-600 dark:text-amber-400 font-semibold inline-flex items-center gap-1.5 justify-center">
                      <Info className="w-3.5 h-3.5 shrink-0" />
                      Từ vựng đang chờ biên soạn
                    </span>
                  ) : currentAnswer ? (
                    <span className="text-[#5B8267] dark:text-[#b5dec0] font-bold inline-flex items-center gap-1.5 justify-center">
                      <span className="w-2 h-2 rounded-full bg-[#5B8267] animate-pulse shrink-0" />
                      {isCurrentTyping
                        ? "Đã nhập đáp án (Nhấn Enter để tiếp tục)"
                        : "Đã chọn đáp án (Nhấn Enter để tiếp tục)"}
                    </span>
                  ) : (
                    <span className="text-slate-400 dark:text-slate-500 inline-flex items-center gap-1.5 justify-center">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      {isCurrentTyping
                        ? "Vui lòng nhập đáp án để tiếp tục"
                        : "Vui lòng chọn 1 đáp án để tiếp tục"}
                    </span>
                  )}
                </div>
              </div>

              {/* Keyboard Shortcuts Guide (Thích ứng theo Trắc nghiệm vs Gõ chữ) */}
              <div className="order-3 lg:order-3 hidden sm:block rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-2.5 sm:p-3 shadow-2xs text-xs text-slate-500 dark:text-slate-400 space-y-2 shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-700 dark:text-slate-200 text-[10.5px] uppercase tracking-wider flex items-center gap-1.5">
                    <Keyboard className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span>Phím tắt</span>
                  </span>
                  {isCurrentTyping ? (
                    <span className="text-[10.5px] font-semibold text-amber-700 dark:text-amber-300">
                      Chế độ gõ trực tiếp
                    </span>
                  ) : (
                    <div className="flex items-center gap-1.5 text-[10.5px]">
                      <span className="text-slate-500">Chọn:</span>
                      <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded border border-slate-200 dark:border-slate-700">
                        1~4
                      </kbd>
                      <span className="text-slate-400">/</span>
                      <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded border border-slate-200 dark:border-slate-700">
                        A~D
                      </kbd>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-1.5 border-t border-slate-100 dark:border-slate-800/60 text-[10.5px]">
                  <span className="text-slate-600 dark:text-slate-300">Chuyển câu:</span>
                  <kbd className="px-2 py-0.5 text-[10.5px] font-mono font-bold bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 rounded border border-[#5B8267]/25">
                    Phím Enter ↵
                  </kbd>
                </div>
              </div>
            </div>

            {/* CỘT PHẢI (Right Column - 7 cols): NỘI DUNG CÂU HỎI TRẮC NGHIỆM HOẶC THÔNG BÁO TỪ CHỜ BIÊN SOẠN */}
            <div className="order-1 lg:order-2 lg:col-span-7 xl:col-span-7 flex flex-col min-h-0 lg:h-full">
              {currentQuestion.isSkipped ? (
                <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-6 sm:p-8 shadow-2xs flex flex-col items-center text-center justify-center space-y-5 h-full min-h-0 animate-in fade-in duration-200">
                  <div className="space-y-2 max-w-md">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100/80 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/40">
                      <span>Từ vựng đang chờ biên soạn</span>
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-black font-japanese text-slate-800 dark:text-slate-100 pt-1 leading-snug">
                      {currentQuestion.kanjiWord}
                      {currentQuestion.reading && (
                        <span className="text-base sm:text-lg font-medium text-slate-500 dark:text-slate-400 ml-2">
                          ({currentQuestion.reading})
                        </span>
                      )}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-normal pt-1">
                      Từ vựng này chưa có câu hỏi chính thức trong ngân hàng đề thi. Giám tuyển đang biên soạn và kiểm duyệt câu hỏi cho từ này.
                    </p>
                  </div>

                  {currentIndex < questions.length - 1 && (
                    <div className="pt-2 flex items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={handleConfirmAndNext}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4A6B54] text-white font-bold text-xs sm:text-sm shadow-md shadow-[#5B8267]/20 transition-all cursor-pointer active:scale-95"
                      >
                        <span>Sang câu tiếp theo</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {/* Origin & Dialogue Context (Chỉ hiển thị khi câu hỏi thực sự tạo từ hỏi đáp AI Q&A) */}
                  {currentQuestion.originType === "ai_qa" && currentQuestion.originContext && (
                    <QuizOriginCard
                      originType={currentQuestion.originType}
                      context={currentQuestion.originContext}
                    />
                  )}

                  {/* Quiz Question Card */}
                  <QuizQuestionCard
                    question={currentQuestion}
                    selectedOptionId={selectedOptionId}
                    isAnswered={false}
                    onSelectOption={handleSelectOption}
                  />
                </>
              )}
            </div>
          </div>
        </div>
        );
      })() : (
        /* 3. Quiz Summary with Score, Ranking & AI Feedback */
        sessionResult && (
          <QuizSummary
            result={sessionResult}
            onRestart={handleRestart}
            onRefreshEvaluation={handleManualRefreshEvaluation}
            isRefreshingAi={isRefreshingAi}
            isRestarting={isLoadingQuiz}
          />
        )
      )}

      {/* ── POPUP XÁC NHẬN NỘP BÀI (CONFIRMATION MODAL DÙNG PORTAL TRÀN 100% MÀN HÌNH) ── */}
      {isMounted && showConfirmSubmitModal && typeof document !== "undefined" && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setShowConfirmSubmitModal(false)}
          className="fixed inset-0 z-[99999] w-screen h-screen bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center space-y-4 shadow-2xl animate-in zoom-in-95 duration-200 my-auto"
          >
            {/* Nút tắt X ở góc trên bên phải popup */}
            <button
              type="button"
              onClick={() => setShowConfirmSubmitModal(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
              title="Đóng popup (Esc)"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1.5 pt-1">
              <h3 className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100">
                {answeredCount < realQuestionsCount
                  ? "Xác nhận nộp bài sớm?"
                  : "Hoàn tất bài kiểm tra!"}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                {answeredCount < realQuestionsCount ? (
                  <>
                    Bạn đã làm{" "}
                    <strong className="text-[#5B8267] font-bold">
                      {answeredCount}/{realQuestionsCount}
                    </strong>{" "}
                    câu hỏi. Hệ thống sẽ chỉ chấm điểm và tính kết quả trên{" "}
                    <strong>{answeredCount} câu đã làm</strong>. Bạn có muốn nộp luôn không?
                  </>
                ) : (
                  <>
                    Tuyệt vời! Bạn đã trả lời đủ{" "}
                    <strong className="text-[#5B8267] font-bold">
                      {realQuestionsCount}/{realQuestionsCount}
                    </strong>{" "}
                    câu hỏi. Bạn có muốn nộp bài để xem ngay kết quả không?
                  </>
                )}
              </p>
            </div>

            <div className="flex items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowConfirmSubmitModal(false)}
                className="w-1/2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors cursor-pointer"
              >
                Xem lại bài
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowConfirmSubmitModal(false);
                  handleSubmitQuiz();
                }}
                disabled={isSubmitting}
                className="w-1/2 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4A6B54] text-white font-bold text-xs shadow-md shadow-[#5B8267]/20 transition-all cursor-pointer active:scale-95"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang nộp...</span>
                  </>
                ) : (
                  <span>Nộp bài ngay</span>
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── POPUP XÁC NHẬN HỦY / TIẾP TỤC BÀI THI KHI BACK LẠI TRÌNH DUYỆT HOẶC BẤM HỦY (Part 2.2) ── */}
      {isMounted && showCancelModal && typeof document !== "undefined" && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => !isCancelling && handleDismissCancelModal()}
          className="fixed inset-0 z-[99999] w-screen h-screen bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center space-y-4 shadow-2xl animate-in zoom-in-95 duration-200 my-auto"
          >
            {/* Nút tắt X ở góc trên bên phải popup */}
            <button
              type="button"
              disabled={isCancelling}
              onClick={() => handleDismissCancelModal()}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
              title="Đóng popup (Esc)"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/60 flex items-center justify-center shadow-md shadow-amber-500/10">
              <Clock className="w-6 h-6" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100">
                Bạn có bài thi đang diễn ra!
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                Bạn có muốn tiếp tục làm bài thi này không? Nếu không, hệ thống sẽ hủy bài để giải phóng phiên làm bài cho bạn.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleConfirmCancelAttempt}
                disabled={isCancelling}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400 font-bold text-xs border border-rose-200/80 dark:border-rose-800 transition-colors cursor-pointer disabled:opacity-50"
              >
                {isCancelling ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang hủy...</span>
                  </>
                ) : (
                  <span>Hủy bài thi</span>
                )}
              </button>
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => handleDismissCancelModal()}
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4A6B54] text-white font-bold text-xs shadow-md shadow-[#5B8267]/20 transition-all cursor-pointer disabled:opacity-50"
              >
                Tiếp tục làm bài
              </button>
            </div>

            <div className="pt-0.5">
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => {
                  setShowCancelModal(false);
                  router.push("/srs");
                }}
                className="text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 underline underline-offset-4 cursor-pointer transition-colors"
              >
                Tạm dừng & Quay về trang SRS
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── POPUP THÔNG BÁO TỪ VỰNG CHỜ BIÊN SOẠN (KHI MỚI VÀO BÀI THI) ── */}
      {isMounted && showSkippedNoticeModal && skippedItems.length > 0 && typeof document !== "undefined" && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setShowSkippedNoticeModal(false)}
          className="fixed inset-0 z-[99999] w-screen h-screen bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 text-center space-y-4 shadow-2xl animate-in zoom-in-95 duration-200 my-auto"
          >
            <button
              type="button"
              onClick={() => setShowSkippedNoticeModal(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
              title="Đóng thông báo (Esc)"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 flex items-center justify-center mx-auto text-amber-600 dark:text-amber-400">
              <Info className="w-6 h-6" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100">
                Thông báo đề thi
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                Bài thi của bạn có{" "}
                <strong className="text-amber-600 dark:text-amber-400 font-bold">
                  {skippedItems.length} từ vựng
                </strong>{" "}
                chưa có câu hỏi chính thức (đang được Giám tuyển biên soạn):
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 max-h-36 overflow-y-auto space-y-1.5 text-left scrollbar-thin">
              {skippedItems.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-200 py-0.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                    <span className="font-japanese font-semibold truncate">{item.expression}</span>
                    {item.reading && (
                      <span className="text-slate-400 text-[11px] shrink-0">({item.reading})</span>
                    )}
                  </div>
                  <span className="text-[10px] font-medium text-amber-700 dark:text-amber-300 bg-amber-100/70 dark:bg-amber-900/50 px-2 py-0.5 rounded-md border border-amber-200/50 dark:border-amber-800/50 shrink-0">
                    Chờ biên soạn
                  </span>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal text-left">
              • Các từ này xuất hiện ở cuối danh sách câu hỏi để bạn dễ dàng theo dõi.
              <br />
              • Bạn không cần làm những câu này và thuật toán SM-2 vẫn bảo toàn dữ liệu học tập của bạn.
            </p>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowSkippedNoticeModal(false)}
                className="w-full py-2.5 px-4 rounded-xl bg-[#5B8267] hover:bg-[#4A6B54] text-white font-bold text-xs sm:text-sm shadow-md shadow-[#5B8267]/20 transition-all cursor-pointer active:scale-95"
              >
                Tôi đã hiểu
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Render modal kiểm tra nếu có */}
      {renderResumePromptModal()}

      {/* Toaster thông báo toàn cục cho màn hình Quiz (đồng bộ chuẩn SRS) */}
      <Toaster
        position="top-center"
        containerStyle={{
          zIndex: 999999,
        }}
        toastOptions={{
          duration: 4500,
          className:
            "!inline-flex !items-center !gap-2 !px-5 !py-2.5 !rounded-full !text-sm !font-bold !font-sans !shadow-2xl !backdrop-blur-md !border !bg-white/98 !text-slate-800 !border-slate-200/90 dark:!bg-[#151f28]/98 dark:!text-slate-100 dark:!border-slate-700/90 dark:!shadow-black/70",
          success: {
            className:
              "!border-2 !border-[#5B8267] dark:!border-[#7da78c]/85 !shadow-[#5B8267]/20 dark:!shadow-[#27372e]/60",
            iconTheme: {
              primary: "#5B8267",
              secondary: "#ffffff",
            },
          },
          error: {
            className:
              "!border-2 !border-rose-400 dark:!border-rose-500/80 !shadow-rose-500/15 dark:!shadow-rose-950/40",
            iconTheme: {
              primary: "#f43f5e",
              secondary: "#ffffff",
            },
          },
        }}
      />
    </div>
  );
}

export default function SrsQuizPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
          <div className="w-8 h-8 rounded-full border-2 border-[#5B8267] border-t-transparent animate-spin" />
        </div>
      }
    >
      <SrsQuizContent />
    </Suspense>
  );
}
