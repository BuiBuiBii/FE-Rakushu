"use client";

import React, { useState, useEffect, useCallback, useRef, Suspense } from "react";
import { createPortal } from "react-dom";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { srsApi } from "@/api/srs.api";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  QuizAttemptDto,
  CreateQuizAttemptRequest,
  SubmitQuizAttemptRequest,
  SrsItemDto,
} from "@/types/srs-api";
import { SrsQuizQuestion, QuizSessionResult } from "@/types/srs";
import {
  mapQuizAnswerToQuality,
  calculateSm2,
  estimateRetentionScore,
} from "@/lib/sm2-engine";
import { appendWordHistoryEvents, SrsWordHistoryEvent } from "@/lib/srs-word-history";
import { QuizHeader } from "@/components/srs/quiz/quiz-header";
import { QuizOriginCard } from "@/components/srs/quiz/quiz-origin-card";
import { QuizQuestionCard } from "@/components/srs/quiz/quiz-question-card";
import { QuizSummary } from "@/components/srs/quiz/quiz-summary";
import toast from "react-hot-toast";
import {
  ArrowRight,
  ArrowLeft,
  Keyboard,
  Loader2,
  AlertCircle,
  AlertTriangle,
  RefreshCw,
  BookOpen,
  Sparkles,
  Clock,
  WifiOff,
  ShieldAlert,
  CheckCircle2,
  X,
  Ban,
  Play,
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
function mapQuizAttemptDtoToQuestions(
  attempt: QuizAttemptDto,
  userItemsMap?: Map<string, SrsItemDto>
): SrsQuizQuestion[] {
  return attempt.questions.map((q, idx) => {
    // Trích xuất từ khóa nếu prompt chứa ngoặc 「...」 hoặc có dạng "Từ tiếng Nhật X có nghĩa..."
    const bracketMatch = q.prompt.match(/「([^」]+)」/);
    const keywordMatch = q.prompt.match(/Từ tiếng Nhật\s+([^\s]+)\s+có nghĩa/i);
    const cleanWord = bracketMatch
      ? bracketMatch[1]
      : keywordMatch
      ? keywordMatch[1]
      : (q as any).kanjiWord || "";

    const matchedItem = userItemsMap
      ? userItemsMap.get(q.itemId || (q as any).id || "") ||
        (cleanWord ? userItemsMap.get(cleanWord) : undefined)
      : undefined;

    const videoCtx = matchedItem?.videoContexts?.[0];
    const exampleJp = videoCtx?.originalSentence || (cleanWord ? `「${cleanWord}」` : "");
    const exampleVi =
      videoCtx?.translatedSentence ||
      (matchedItem?.meaning ? matchedItem.meaning : (q.reading ? `Cách đọc: ${q.reading}` : ""));

    const kanjiWord = matchedItem?.expression || cleanWord || q.prompt;
    const reading = matchedItem?.reading || q.reading || "";
    const videoTitle = videoCtx?.videoTitle || "Ngữ cảnh trắc nghiệm SRS";
    const timestamp = videoCtx?.startTime ? formatTimeSpan(videoCtx.startTime) : "00:00";

    return {
      id: q.questionId || q.itemId || (q as any).id || `q-${idx}`,
      title: `Câu hỏi ${q.position || idx + 1}`,
      question: q.prompt,
      questionType: q.questionType,
      kanjiWord,
      reading,
      originType: "saved_phrase",
      originContext: {
        videoId: videoCtx?.videoId || "immersion-video",
        videoTitle,
        timestamp,
        savedText: exampleJp || q.prompt,
        videoThumbnail: videoCtx?.thumbnailUrl,
      },
      options: (q.choices || []).map((c) => ({
        id: c.id,
        text: c.text,
      })),
      correctOptionId: "", // Backend sẽ trả về sau khi nộp bài
      adaptiveFeedback: {
        correctTitle: "Giải thích từ vựng",
        correctExplanation: "Đang chờ nộp bài để nhận giải thích chi tiết từ AI.",
        wrongExplanation: "Hãy ôn lại từ vựng này trong Sổ tay SRS.",
        nativeProTip: "Học từ vựng trong ngữ cảnh câu giúp nhớ lâu hơn.",
        usageExampleJp: exampleJp,
        usageExampleVi: exampleVi,
      },
      itemFlashcard: {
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
        videoThumbnail: videoCtx?.thumbnailUrl,
      },
      sm2State: {
        repetitions: 1,
        easeFactor: 2.5,
        intervalDays: 1,
        retentionScore: 50,
      },
    };
  });
}

export interface ParsedQuizError {
  title: string;
  message: string;
  suggestion: string;
  technicalDetail?: string;
  type: "timeout" | "network" | "server" | "auth" | "eligibility" | "active_attempt" | "unknown";
  canRetry: boolean;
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

  // 1. Quá thời gian chờ (Timeout >= 60s từ AI generator hoặc kết nối chậm)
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
        "Hệ thống đã đợi hơn 60 giây nhưng máy chủ chưa kịp hoàn tất tạo bộ câu hỏi Quiz. Điều này thường do dịch vụ AI đang bị quá tải hoặc đường truyền mạng chập chờn.",
      suggestion:
        "Bạn có thể bấm 'Thử lại kết nối', hoặc quay lại Sổ tay SRS để chọn ít từ hơn (5 - 10 từ) giúp AI tạo đề nhanh hơn.",
      technicalDetail: err?.message || "timeout of 60000ms exceeded (POST /api/srs/quiz-attempts)",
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

  // 4. Lỗi không có thẻ đến hạn hôm nay (404 / NO_DUE_ITEMS)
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

  // 5. Lỗi điều kiện thẻ (400 - Thẻ chưa đủ điều kiện / chưa đến hạn)
  if (
    status === 400 &&
    (fullRaw.includes("eligible") || fullRaw.includes("between 2 and 50"))
  ) {
    return {
      title: "Số lượng từ vựng chưa phù hợp",
      message:
        "Bài thi trắc nghiệm Quiz cần từ 2 đến 50 từ vựng hợp lệ để tạo câu hỏi và các phương án A, B, C, D.",
      suggestion:
        "Hãy quay lại Sổ tay SRS và tick chọn tối thiểu 2 từ vựng nhé!",
      technicalDetail: `HTTP 400: ${backendDetail || "Invalid card selection"}`,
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
  const wordsParam = searchParams.get("words");
  const statusParam = searchParams.get("status");
  const titleParam = searchParams.get("title");
  const modeParam = (searchParams.get("mode") as "exam" | "practice") || "exam";
  const feedbackParam =
    (searchParams.get("feedback") as "instant" | "end") ||
    (modeParam === "exam" ? "end" : "instant");
  const demoParam = searchParams.get("demo");

  // Nếu người dùng vào /srs/quiz?demo=true hoặc ?demo=result, chuyển ngay sang trang Demo kết quả
  useEffect(() => {
    if (demoParam === "true" || demoParam === "result") {
      router.replace("/srs/quiz/demo");
    }
  }, [demoParam, router]);

  // State quản lý bài thi từ API
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [quizCardIds, setQuizCardIds] = useState<string[]>([]);
  const [questions, setQuestions] = useState<SrsQuizQuestion[]>([]);
  const [isLoadingQuiz, setIsLoadingQuiz] = useState<boolean>(true);
  const [quizLoadError, setQuizLoadError] = useState<ParsedQuizError | null>(null);

  // State đồng hồ đếm ngược 60 phút
  const [timeRemaining, setTimeRemaining] = useState<number>(3600);
  const [isExpired, setIsExpired] = useState<boolean>(false);
  const expireTimeMsRef = useRef<number | null>(null);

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
  const isTrappingBackRef = useRef<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showConfirmSubmitModal, setShowConfirmSubmitModal] = useState<boolean>(false);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [sessionResult, setSessionResult] = useState<QuizSessionResult | null>(null);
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
            const isMatch = !idToResume || !cachedAttempt.attemptId || cachedAttempt.attemptId === idToResume;
            if (cachedAttempt?.questions?.length > 0 && isMatch) {
              const activeId = cachedAttempt.attemptId || idToResume;
              const mapped = mapQuizAttemptDtoToQuestions(cachedAttempt);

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

              const startTimeMs = cachedAttempt.startedAt ? new Date(cachedAttempt.startedAt).getTime() : Date.now();
              const expireTimeMs = startTimeMs + 60 * 60 * 1000;
              const initialRemaining = Math.max(0, Math.floor((expireTimeMs - Date.now()) / 1000));

              // Nếu bài thi trong snapshot đã quá hạn 60 phút -> Dọn sạch storage và từ chối khôi phục để tạo đề mới
              if (initialRemaining <= 0) {
                if (typeof window !== "undefined") {
                  localStorage.removeItem("srs_active_quiz_snapshot");
                  localStorage.removeItem("srs_active_quiz_answers");
                  localStorage.removeItem("srs_active_attempt_id");
                  sessionStorage.removeItem("srs_active_attempt_id");
                }
                return false;
              }

              expireTimeMsRef.current = expireTimeMs;
              setTimeRemaining(initialRemaining > 0 ? initialRemaining : 3600);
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

      // 2. Thử khôi phục từ backend nếu có idToResume
      if (!idToResume) return false;
      const res: any = await srsApi.getQuizResult(idToResume);

      // KIỂM TRA TRẠNG THÁI BÀI THI TỪ BACKEND:
      // Nếu bài thi đã kết thúc (Abandoned, Completed) hoặc đã quá hạn 60 phút:
      // Tuyệt đối KHÔNG khôi phục, dọn sạch storage để hệ thống tự động tạo đề mới!
      const isDeadStatus = res?.status === "Abandoned" || res?.status === "Completed";
      const startTimeMs = res?.startedAt ? new Date(res.startedAt).getTime() : Date.now();
      const expireTimeMs = startTimeMs + 60 * 60 * 1000;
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
          const url = new URL(window.location.href);
          url.searchParams.delete("attemptId");
          window.history.replaceState({}, "", url.toString());
        }
        if (res?.status === "InProgress" && isPastDue) {
          try {
            await srsApi.cancelQuizAttempt(idToResume);
          } catch {}
        }
        // Tuyệt đối không sinh đề mới khi bài thi đã kết thúc / đã bị hủy -> Điều hướng về /srs
        router.replace("/srs");
        return true;
      }

      const items = res?.answers || res?.results || res?.answerResults || [];
      if (!items || items.length === 0) {
        console.warn("Bài thi dở dang không có câu hỏi (0 items), tự động hủy để giải phóng khóa:", idToResume);
        try {
          await srsApi.cancelQuizAttempt(idToResume);
          if (typeof window !== "undefined") {
            localStorage.removeItem("srs_active_attempt_id");
            sessionStorage.removeItem("srs_active_attempt_id");
          }
        } catch (cancelErr) {
          console.error("Lỗi khi tự động hủy bài thi rỗng:", cancelErr);
        }
        return false;
      }

      const restoredQuestions: SrsQuizQuestion[] = items.map((q: any, idx: number) => {
        const bracketMatch = q.prompt?.match(/「([^」]+)」/);
        const keywordMatch = q.prompt?.match(/Từ tiếng Nhật\s+([^\s]+)\s+có nghĩa/i);
        const cleanWord = bracketMatch
          ? bracketMatch[1]
          : keywordMatch
          ? keywordMatch[1]
          : q.kanjiWord || "";

        const exampleJp = cleanWord ? `「${cleanWord}」` : "";
        const exampleVi = q.reading ? `Cách đọc: ${q.reading}` : "";

        return {
          id: q.questionId || q.id || `q-${idx}`,
          title: `Câu hỏi ${q.position || idx + 1}`,
          question: q.prompt,
          questionType: q.questionTypeCode || q.questionType || "MULTIPLE_CHOICE",
          kanjiWord: cleanWord || q.prompt,
          reading: q.reading || "",
          originType: "saved_phrase",
          originContext: {
            videoId: "immersion-video",
            videoTitle: "Ngữ cảnh trắc nghiệm SRS",
            timestamp: "00:00",
            savedText: exampleJp || q.prompt,
          },
          options: (q.choices || []).map((c: any) => ({
            id: c.id,
            text: c.text,
          })),
          correctOptionId: q.correctOptionId || "",
          adaptiveFeedback: {
            correctTitle: "Giải thích từ vựng",
            correctExplanation: q.explanation || "Đang chờ nộp bài để nhận giải thích chi tiết từ AI.",
            wrongExplanation: "Hãy ôn lại từ vựng này trong Sổ tay SRS.",
            nativeProTip: "Học từ vựng trong ngữ cảnh câu giúp nhớ lâu hơn.",
            usageExampleJp: exampleJp,
            usageExampleVi: exampleVi,
          },
          itemFlashcard: {
            word: cleanWord || "Từ vựng",
            reading: q.reading || "",
            romaji: "",
            meaning: "",
            partOfSpeech: "Cụm từ / Điểm ngữ pháp trọng tâm",
            jlptLevel: "N3",
            tags: ["Hội thoại", "Video trích dẫn"],
            exampleSentenceJp: exampleJp,
            exampleSentenceVi: exampleVi,
            videoTitle: "Ngữ cảnh trắc nghiệm SRS",
            timestamp: "00:00",
          },
          sm2State: {
            repetitions: 1,
            easeFactor: 2.5,
            intervalDays: 1,
            retentionScore: 50,
          },
        };
      });

      // Khôi phục các đáp án đã chọn trước đó
      const restoredAnswers: Record<number, string> = {};
      items.forEach((q: any, idx: number) => {
        if (q.selectedOptionId) {
          restoredAnswers[idx] = q.selectedOptionId;
        }
      });

      // Tìm câu đầu tiên chưa trả lời để đưa học viên vào đúng vị trí đó
      const firstUnansweredIndex = items.findIndex((q: any) => !q.selectedOptionId);
      const targetIndex = firstUnansweredIndex >= 0 ? firstUnansweredIndex : 0;

      const activeId = res.attemptId || idToResume;
      setAttemptId(activeId);
      setStuckAttemptId(activeId);
      setQuestions(restoredQuestions);
      setAnswers(restoredAnswers);
      setCurrentIndex(targetIndex);
      setSelectedOptionId(restoredAnswers[targetIndex] || null);

      // Khôi phục đồng hồ đếm ngược 60 phút theo startedAt từ Backend
      expireTimeMsRef.current = expireTimeMs;
      setTimeRemaining(initialRemaining > 0 ? initialRemaining : 3600);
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

  // 1. Khởi tạo đề thi Quiz từ Backend qua API 2 (POST /api/srs/quiz-attempts)
  const initQuizAttempt = useCallback(
    async (forceNew: boolean = false) => {
      if (!forceNew && isInitializingRef.current) return;
      isInitializingRef.current = true;
      setIsLoadingQuiz(true);
      setQuizLoadError(null);
      setAttemptId(null);
      setStuckAttemptId(null);
      setCurrentIndex(0);
      setSelectedOptionId(null);
      setAnswers({});
      setShowConfirmSubmitModal(false);
      setShowCancelModal(false);
      setIsCompleted(false);
      setSessionResult(null);
      setTimeRemaining(3600);
      setIsExpired(false);
      expireTimeMsRef.current = null;
      questionElapsedTimesRef.current = {};
      questionActiveStartRef.current = Date.now();

      try {
        // Kiểm tra nếu bài thi vừa bị hủy gần đây hoặc người dùng bấm Back từ trang SRS về lại URL cũ
        if (typeof window !== "undefined" && !forceNew) {
          const lastCancelledWords = sessionStorage.getItem("srs_quiz_cancelled_words");
          const cancelledAt = Number(sessionStorage.getItem("srs_quiz_cancelled_at") || 0);
          const isRecentlyCancelled = Date.now() - cancelledAt < 3600000;
          const isStarted = sessionStorage.getItem("srs_quiz_session_started");

          if (isRecentlyCancelled && !isStarted && (wordsParam || attemptIdParam)) {
            console.info("Người dùng back về URL bài thi đã hủy mà không bấm Làm bài mới. Đang quay về /srs...");
            router.replace("/srs");
            return;
          }
        }

        if (!forceNew) {
          // Nếu có attemptId được chỉ định rõ hoặc còn lưu phiên làm dở, ưu tiên khôi phục ngay
          const targetResumeId =
            attemptIdParam ||
            (typeof window !== "undefined"
              ? localStorage.getItem("srs_active_attempt_id") ||
                sessionStorage.getItem("srs_active_attempt_id")
              : null);

          if (targetResumeId) {
            const resumed = await resumeAttemptById(targetResumeId);
            if (resumed) {
              setIsLoadingQuiz(false);
              return;
            }
          }
        }

      let cardIds: string[] = [];
      if (wordsParam && wordsParam.trim()) {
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

      let attempt: QuizAttemptDto;

      // Trường hợp 1: Không có cardIds cụ thể -> Backend tự động bốc toàn bộ thẻ đến hạn hôm nay (itemIds: null)
      if (cardIds.length === 0) {
        try {
          attempt = await srsApi.createQuizAttempt({
            itemIds: null,
            attemptMode: "SrsReview",
            questionFormat: "MC",
          });
        } catch (autoErr: any) {
          const autoDetail = autoErr?.response?.data?.detail || autoErr?.response?.data?.message || "";
          const autoCode = autoErr?.response?.data?.errorCode || "";
          if (
            autoErr?.response?.status === 404 ||
            autoCode === "SRS.NO_DUE_ITEMS" ||
            autoDetail.toLowerCase().includes("no due") ||
            autoDetail.toLowerCase().includes("không có từ vựng")
          ) {
            setQuizLoadError({
              title: "Hôm nay không có từ nào cần ôn tập",
              message:
                "Tuyệt vời! Tất cả các từ vựng trong sổ tay của bạn hiện tại đều chưa đến hạn ôn tập.",
              suggestion:
                "Bạn có thể quay lại Sổ tay SRS để chọn các từ muốn luyện tập tự do, hoặc xem thêm video để lưu từ mới nhé!",
              technicalDetail: "SRS.NO_DUE_ITEMS: Không có thẻ đến hạn hôm nay",
              type: "eligibility",
              canRetry: false,
            });
            setIsLoadingQuiz(false);
            return;
          }
          throw autoErr;
        }
      } else {
        // Trường hợp 2: Người dùng tick chọn các từ vựng cụ thể từ Sổ tay
        const uniqueCardIds = Array.from(new Set(cardIds)).slice(0, 50);
        setQuizCardIds(uniqueCardIds);

        if (uniqueCardIds.length < 2) {
          setQuizLoadError({
            title: "Số lượng từ chưa đủ để làm Quiz",
            message:
              "Bài thi Quiz trắc nghiệm cần tối thiểu 2 thẻ từ vựng khác nhau để tạo các câu hỏi và 4 phương án lựa chọn (A, B, C, D). Bạn đang chọn ít hơn 2 từ.",
            suggestion:
              "Vui lòng quay lại Sổ tay SRS và tick chọn từ 2 từ trở lên để hệ thống tạo đề thi nhé!",
            technicalDetail: `Card IDs count: ${uniqueCardIds.length} (minimum required: 2)`,
            type: "eligibility",
            canRetry: false,
          });
          setIsLoadingQuiz(false);
          return;
        }

        try {
          attempt = await srsApi.createQuizAttempt({
            itemIds: uniqueCardIds,
            cardIds: uniqueCardIds,
            attemptMode: "SrsReview",
            questionFormat: "MC",
          });
        } catch (firstErr: any) {
          const firstErrorDetail =
            firstErr?.response?.data?.detail || firstErr?.response?.data?.message || "";

          // Nếu Backend báo lỗi thẻ không "eligible" cho SrsReview (do các thẻ chưa đến hạn ôn hôm nay),
          // tự động fallback sang chế độ CustomPractice để học viên vẫn tạo được đề và luyện tập bình thường
          if (
            firstErr?.response?.status === 400 &&
            (firstErrorDetail.toLowerCase().includes("eligible") || firstErrorDetail.toLowerCase().includes("due"))
          ) {
            console.warn(
              "Thẻ chưa đến hạn SM-2, tự động fallback sang chế độ Practice...",
              firstErrorDetail
            );
            attempt = await srsApi.createQuizAttempt({
              itemIds: uniqueCardIds,
              cardIds: uniqueCardIds,
              attemptMode: "CustomPractice",
              questionFormat: "MC",
            });
          } else {
            throw firstErr;
          }
        }
      }

      let userItemsMap: Map<string, SrsItemDto> | undefined = undefined;
      try {
        const userItems = await srsApi.getItems({ pageSize: 50 });
        if (Array.isArray(userItems)) {
          userItemsMap = new Map();
          userItems.forEach((it) => {
            if (it.id) userItemsMap!.set(it.id, it);
            if (it.expression) userItemsMap!.set(it.expression, it);
          });
        }
      } catch (loadItemsErr) {
        console.warn("Không thể tải srsApi.getItems() cho Quiz:", loadItemsErr);
      }

      const mappedQuestions = mapQuizAttemptDtoToQuestions(attempt, userItemsMap);

      // Phòng vệ: Nếu Backend tạo ra bài thi rỗng (0 câu hỏi), tự động hủy ngay lập tức để không bị khóa 409
      if (mappedQuestions.length === 0) {
        console.warn("Backend tạo bài thi với 0 câu hỏi, tự động hủy ngay để giải phóng khóa:", attempt.attemptId);
        try {
          await srsApi.cancelQuizAttempt(attempt.attemptId);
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
          title: "Không có câu hỏi ôn tập phù hợp",
          message: "Các từ vựng bạn chọn hiện chưa có câu hỏi trắc nghiệm tương ứng trong ngân hàng đề thi.",
          suggestion: "Vui lòng quay lại Sổ tay SRS và tick chọn các từ vựng khác để làm bài nhé!",
          type: "eligibility",
          canRetry: false,
        });
        setIsLoadingQuiz(false);
        return;
      }

      setAttemptId(attempt.attemptId);
      if (typeof window !== "undefined") {
        localStorage.setItem("srs_active_attempt_id", attempt.attemptId);
        sessionStorage.setItem("srs_active_attempt_id", attempt.attemptId);
        localStorage.setItem("srs_active_quiz_snapshot", JSON.stringify(attempt));
      }
      setQuestions(mappedQuestions);

      // Khởi tạo hạn chót 60 phút theo startedAt từ Backend
      const startTimeMs = attempt.startedAt ? new Date(attempt.startedAt).getTime() : Date.now();
      const expireTimeMs = startTimeMs + 60 * 60 * 1000;
      expireTimeMsRef.current = expireTimeMs;
      const initialRemaining = Math.max(0, Math.floor((expireTimeMs - Date.now()) / 1000));
      setTimeRemaining(initialRemaining > 0 ? initialRemaining : 3600);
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
            const activeRes = await fetch("/api/srs/active-quiz");
            const activeData = await activeRes.json();
            if (activeData?.hasActive && activeData?.attemptId) {
              foundStuckId = activeData.attemptId;
              if (typeof window !== "undefined") {
                localStorage.setItem("srs_active_attempt_id", activeData.attemptId);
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
            // Nếu không thể khôi phục (do đã quá hạn hoặc kết thúc), giải phóng khóa trên server
            try {
              await fetch("/api/srs/active-quiz", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ attemptId: foundStuckId }),
              });
            } catch {}
          }
        }
      }

      setStuckAttemptId(foundStuckId);

      const parsed = parseQuizApiError(err);
      setQuizLoadError(parsed);
    } finally {
      isInitializingRef.current = false;
      setIsLoadingQuiz(false);
    }
  }, [wordsParam, modeParam]);

  const initKey = `${wordsParam || ""}_${modeParam || ""}_${attemptIdParam || ""}`;
  useEffect(() => {
    if (hasInitiatedRef.current === initKey) return;
    hasInitiatedRef.current = initKey;
    initQuizAttempt();
  }, [initQuizAttempt, initKey]);

  // Hiệu ứng đếm ngược đồng hồ 60 phút theo thời gian thực (tránh lệch khi chuyển tab/sleep)
  useEffect(() => {
    if (!attemptId || isCompleted || isLoadingQuiz || quizLoadError) return;

    const updateTimer = () => {
      if (!expireTimeMsRef.current) return;
      const remaining = Math.max(0, Math.floor((expireTimeMsRef.current - Date.now()) / 1000));
      setTimeRemaining(remaining);
      if (remaining <= 0) {
        setIsExpired(true);
        setShowConfirmSubmitModal(false);
        if (typeof window !== "undefined") {
          localStorage.removeItem("srs_active_attempt_id");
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
  const answeredCount = Object.values(answers).filter((v) => v && v.trim() !== "").length;
  const isAllAnswered = questions.length > 0 && answeredCount === questions.length;
  const isLastQuestion = currentIndex === questions.length - 1;

  // 2. Chọn đáp án (Trắc nghiệm hoặc Gõ chữ Writing)
  const handleSelectOption = (optionId: string) => {
    if (!currentQuestion || isSubmitting || isExpired) return;
    recordCurrentQuestionElapsed(currentIndex);
    let nextAnswers: Record<number, string>;
    if (!optionId || optionId.trim() === "") {
      setSelectedOptionId(null);
      setAnswers((prev) => {
        const next = { ...prev };
        delete next[currentIndex];
        nextAnswers = next;
        return next;
      });
    } else {
      setSelectedOptionId(optionId);
      nextAnswers = { ...answers, [currentIndex]: optionId };
      setAnswers(nextAnswers);
    }
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("srs_active_quiz_answers", JSON.stringify(nextAnswers!));
      } catch {}
    }
    setSubmitError(null);
  };

  // 3. Chuyển câu tự do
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

    if (selectedOptionId && selectedOptionId.trim() !== "") {
      setAnswers((prev) => ({ ...prev, [currentIndex]: selectedOptionId }));
    }

    setCurrentIndex(targetIndex);
    setSelectedOptionId(answers[targetIndex] || null);
    setSubmitError(null);
    questionActiveStartRef.current = Date.now();
  };

  // 4. Nộp bài thi qua API 3 (POST /api/srs/quiz-attempts/{id}/submit)
  const handleSubmitQuiz = async (overrideAnswers?: Record<number, string>) => {
    if (!attemptId || isSubmitting || isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    if (isExpired) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("srs_active_attempt_id");
      }
      setSubmitError(
        "Thời gian làm bài thi (60 phút) đã hết hạn. Bài thi đã tự động bị hủy theo quy định SM-2."
      );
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

    // KIỂM TRA CHẶT CHẼ: Tuyệt đối không cho nộp bài nếu còn câu chưa làm
    // và TUYỆT ĐỐI không tự động gán đáp án "A"
    const unansweredIndex = questions.findIndex(
      (_, idx) => !finalAnswers[idx] || finalAnswers[idx].trim() === ""
    );
    if (unansweredIndex !== -1) {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      handleNavigateToQuestion(unansweredIndex);
      setSubmitError(
        `Bạn chưa trả lời Câu ${unansweredIndex + 1}. Vui lòng chọn hoặc nhập đáp án trước khi nộp bài!`
      );
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const submissionAnswers = questions.map((q, idx) => {
        const recordedTime = questionElapsedTimesRef.current[idx] || 0;
        // Đo elapsedMs thực tế từng câu: chặn biên an toàn từ 800ms tới 600,000ms (10 phút)
        const safeElapsedMs = Math.min(600000, Math.max(800, Math.round(recordedTime)));
        const qId = q.id;
        const cleanAns = finalAnswers[idx].trim();

        return {
          questionId: qId,
          itemId: qId,
          selectedOptionId: cleanAns, // Sử dụng chính xác đáp án học viên chọn hoặc nhập
          textAnswer: cleanAns,
          elapsedMs: safeElapsedMs,
        };
      });

      const payload: SubmitQuizAttemptRequest = {
        answers: submissionAnswers,
      };

      const result = await srsApi.submitQuizAttempt(attemptId, payload);

      // Chuyển đổi dữ liệu kết quả từ Backend sang QuizSessionResult cho component QuizSummary
      // Đồng thời tính toán điểm chất lượng SM-2 (Quality 1..5) theo elapsedMs chuẩn
      const cardQualities: Record<string, number> = {};
      const actualCardIds = quizCardIds.length > 0 ? quizCardIds : questions.map((q) => q.id);

      // Backend trả về mảng kết quả là `answers` (hoặc `results` tùy phiên bản DTO)
      const rawResults: any[] = (result as any).answers || (result as any).results || [];

      const updatedQuestions = (rawResults.length > 0 ? rawResults : questions).map((r, idx) => {
        const rId = r.questionId || r.itemId || (r as any).id;
        const q =
          questions.find((item) => item.id === rId) || questions[idx];
        const userAns = (r.selectedOptionId || finalAnswers[idx] || "").trim().toLowerCase();
        const targetCorrectId = (r.correctOptionId || q.correctOptionId || "").trim().toLowerCase();
        const correctOpt = q.options?.find(
          (o) => o.id.trim().toLowerCase() === targetCorrectId
        );
        const targetCorrectText = (correctOpt?.text || "").trim().toLowerCase();

        let isCorrect: boolean;
        if (q.options && q.options.length > 0) {
          // Trắc nghiệm: Bắt buộc userAns phải khớp ID hoặc Text của phương án đúng
          isCorrect =
            userAns === targetCorrectId ||
            (targetCorrectText !== "" && userAns === targetCorrectText);
        } else {
          // Câu hỏi nhập liệu (Writing): Ưu tiên kết quả Backend, fallback so sánh chuỗi
          isCorrect = r.isCorrect ?? (userAns === targetCorrectId);
        }
        const elapsedMsForQ = submissionAnswers[idx]?.elapsedMs || 8000;
        const quality = mapQuizAnswerToQuality({
          isCorrect,
          elapsedMs: elapsedMsForQ,
        });
        const cardIdForQ = actualCardIds[idx] || q.id;
        cardQualities[cardIdForQ] = quality;

        const sm2Preview = calculateSm2({
          lastRepetitions: q.sm2State.repetitions,
          lastFactor: q.sm2State.easeFactor,
          lastInterval: q.sm2State.intervalDays,
          lastLapses: 0,
          quality,
        });

        const newRetention = sm2Preview.retentionScore;

        return {
          question: {
            ...q,
            correctOptionId: r.correctOptionId || q.correctOptionId,
            adaptiveFeedback: {
              correctTitle: isCorrect ? "Chính xác!" : "Cần củng cố",
              correctExplanation:
                r.feedback ||
                r.explanation ||
                (isCorrect
                  ? "Bạn đã ghi nhớ rất tốt!"
                  : `Đáp án chính xác là ${r.correctOptionId || q.correctOptionId}.`),
              wrongExplanation: isCorrect
                ? ""
                : `Bạn đã chọn đáp án ${r.selectedOptionId || finalAnswers[idx]}, nhưng đáp án chính xác là ${r.correctOptionId || q.correctOptionId}.`,
              nativeProTip: isCorrect
                ? "Tuyệt vời! Bạn đã nắm vững cách dùng của từ này trong ngữ cảnh."
                : "Hãy ôn lại ví dụ câu thoại và luyện nghe phát âm để khắc sâu trí nhớ nhé!",
              usageExampleJp: q.adaptiveFeedback?.usageExampleJp || (q.kanjiWord ? `「${q.kanjiWord}」` : ""),
              usageExampleVi: q.adaptiveFeedback?.usageExampleVi || (q.reading ? `Cách đọc: ${q.reading}` : ""),
            },
          },
          userSelectedId: r.selectedOptionId || finalAnswers[idx],
          isCorrect,
          previousRetention: q.sm2State.retentionScore || 50,
          newRetention,
          newIntervalDays: sm2Preview.intervalDays,
        };
      });

      const totalQ = (result as any).totalItems || (result as any).totalQuestions || questions.length;
      const correctA = updatedQuestions.filter((u) => u.isCorrect).length;
      const accRate = Math.round((correctA / (totalQ || 1)) * 100);

      // Tính toán số lượng từ CẦN ÔN thực sự có trong đề thi này
      let knownDueIds: string[] = [];
      const dueWordsParam = searchParams.get("dueWords")?.split(",").filter(Boolean);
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
          const todayStr = new Date().toISOString().slice(0, 10);
          const rawBase = localStorage.getItem(`srs_daily_baseline_${todayStr}`);
          if (rawBase) {
            const parsed = JSON.parse(rawBase);
            if (Array.isArray(parsed?.dueCardIds)) knownDueIds.push(...parsed.dueCardIds);
          }
        } catch {}
      }
      knownDueIds = Array.from(new Set(knownDueIds));

      const dueCardIdsInQuiz = actualCardIds.filter((cId) =>
        knownDueIds.some((did) => did === cId)
      );
      const dueCountInQuiz = dueCardIdsInQuiz.length;

      setSessionResult({
        totalQuestions: totalQ,
        dueReviewedCount: dueCountInQuiz,
        correctCount: correctA,
        accuracyRate: accRate,
        xpEarned: correctA * 25 + 20,
        solidifiedCount: updatedQuestions.filter((u) => u.isCorrect).length,
        updatedQuestions,
      });

      if (typeof window !== "undefined") {
        // Thu thập chính xác ID các thẻ đã ôn và kết quả đúng/sai từng từ
        const correctCardIds: string[] = [];
        const wrongCardIds: string[] = [];
        const historyEvents: SrsWordHistoryEvent[] = [];
        const nowIso = new Date().toISOString();

        questions.forEach((q, idx) => {
          const cId = actualCardIds[idx] || q.id;
          const uq = updatedQuestions[idx];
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
          const todayStr = new Date().toISOString().slice(0, 10);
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

      // Xóa triệt để toàn bộ phiên làm bài khỏi localStorage và sessionStorage khi đã nộp bài thành công
      if (typeof window !== "undefined") {
        localStorage.removeItem("srs_active_attempt_id");
        sessionStorage.removeItem("srs_active_attempt_id");
        localStorage.removeItem("srs_active_quiz_snapshot");
        localStorage.removeItem("srs_active_quiz_answers");
        const url = new URL(window.location.href);
        url.searchParams.delete("attemptId");
        window.history.replaceState({}, "", url.toString());
      }

      // Đảm bảo không còn phiên zombie nào InProgress trên database
      try {
        await fetch("/api/srs/active-quiz", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ attemptId }),
        });
      } catch {}

      setIsCompleted(true);
    } catch (err: any) {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      console.error("Lỗi khi nộp bài Quiz:", err);
      const backendCode = err?.response?.data?.errorCode || err?.response?.data?.code;
      const errDetail = String(err?.response?.data?.detail || err?.response?.data?.message || "");

      // Nếu bài thi báo lỗi "The quiz attempt is not currently in progress" (do bài thi này thực chất đã được nộp thành công trước đó)
      const isNotInProgress =
        backendCode === "QUIZ_ATTEMPT.NOT_IN_PROGRESS" ||
        backendCode === "QuizAttempt.NotInProgress" ||
        errDetail.toLowerCase().includes("not currently in progress");

      if (isNotInProgress) {
        try {
          const finishedResult: any = await srsApi.getQuizResult(attemptId);
          if (finishedResult && (finishedResult.status === "Completed" || finishedResult.score !== undefined)) {
            if (typeof window !== "undefined") {
              localStorage.removeItem("srs_active_attempt_id");
              sessionStorage.removeItem("srs_active_attempt_id");
              localStorage.removeItem("srs_active_quiz_snapshot");
              localStorage.removeItem("srs_active_quiz_answers");
              const url = new URL(window.location.href);
              url.searchParams.delete("attemptId");
              window.history.replaceState({}, "", url.toString());
            }

            const rawResults: any[] = finishedResult.answers || finishedResult.results || finishedResult.answerResults || [];
            const totalQ = finishedResult.totalItems || questions.length;
            const correctA = finishedResult.correctItems ?? rawResults.filter((u) => u.isCorrect).length;
            const accRate = Math.round((correctA / (totalQ || 1)) * 100);

            const updatedQuestions = (rawResults.length > 0 ? rawResults : questions).map((r, idx) => {
              const rId = r.questionId || r.itemId || (r as any).id;
              const q = questions.find((item) => item.id === rId) || questions[idx];
              const isCorrect = r.isCorrect ?? (finalAnswers[idx] === q.correctOptionId);
              return {
                question: {
                  ...q,
                  correctOptionId: r.correctOptionId || q.correctOptionId,
                  adaptiveFeedback: {
                    correctTitle: isCorrect ? "Chính xác!" : "Cần củng cố",
                    correctExplanation: r.feedback || r.explanation || (isCorrect ? "Bạn đã ghi nhớ rất tốt!" : `Đáp án đúng là ${r.correctOptionId || q.correctOptionId}.`),
                    wrongExplanation: isCorrect ? "" : `Đáp án chính xác là ${r.correctOptionId || q.correctOptionId}.`,
                    nativeProTip: isCorrect
                      ? "Tuyệt vời! Bạn đã nắm vững cách dùng của từ này trong ngữ cảnh."
                      : "Hãy ôn lại ví dụ câu thoại và luyện nghe phát âm để khắc sâu trí nhớ nhé!",
                    usageExampleJp: q.adaptiveFeedback?.usageExampleJp || (q.kanjiWord ? `「${q.kanjiWord}」` : ""),
                    usageExampleVi: q.adaptiveFeedback?.usageExampleVi || (q.reading ? `Cách đọc: ${q.reading}` : ""),
                  },
                },
                userSelectedId: r.selectedOptionId || finalAnswers[idx],
                isCorrect,
                previousRetention: q.sm2State.retentionScore || 50,
                newRetention: isCorrect ? 80 : 30,
                newIntervalDays: isCorrect ? 6 : 1,
              };
            });

            setSessionResult({
              totalQuestions: totalQ,
              dueReviewedCount: totalQ,
              correctCount: correctA,
              accuracyRate: accRate,
              xpEarned: correctA * 25 + 20,
              solidifiedCount: correctA,
              updatedQuestions,
            });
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
      }
      setSubmitError(
        getApiErrorMessage(err, "Không thể nộp bài thi lên máy chủ. Vui lòng bấm thử lại!")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // 5. Yêu cầu nộp bài: kiểm tra nếu còn sót câu thì chuyển tới câu đó và nhắc nhở (không có nút Thử lại)
  // Nếu đã chọn đầy đủ 100% câu hỏi ➔ Mở popup xác nhận nộp bài
  const handleRequestSubmit = (overrideAnswers?: Record<number, string>) => {
    if (isSubmitting) return;

    const currentAns = (selectedOptionId ?? answers[currentIndex] ?? "").trim();
    const finalAnswers: Record<number, string> = {
      ...answers,
      ...(currentAns ? { [currentIndex]: currentAns } : {}),
      ...(overrideAnswers || {}),
    };

    // Kiểm tra câu chưa trả lời
    const unansweredIndex = questions.findIndex(
      (_, idx) => !finalAnswers[idx] || finalAnswers[idx].trim() === ""
    );
    if (unansweredIndex !== -1) {
      handleNavigateToQuestion(unansweredIndex);
      setSubmitError(
        `Bạn chưa trả lời Câu ${unansweredIndex + 1}. Vui lòng chọn hoặc nhập đáp án trước khi nộp bài!`
      );
      return;
    }

    // Đã hoàn tất mọi câu hỏi ➔ Mở popup xác nhận
    setShowConfirmSubmitModal(true);
  };

  // 6. Nút Câu tiếp theo / Hoàn thành
  const handleConfirmAndNext = () => {
    if (!currentQuestion || isSubmitting) return;

    const currentAnswer = selectedOptionId || answers[currentIndex];
    // TUYỆT ĐỐI không cho phép chuyển câu nếu chưa chọn đáp án
    if (!currentAnswer) {
      return;
    }

    const updatedAnswers = { ...answers, [currentIndex]: currentAnswer };
    setAnswers(updatedAnswers);

    // Nếu ở câu cuối cùng ➔ Kiểm tra và mở popup xác nhận nộp bài
    if (isLastQuestion) {
      handleRequestSubmit(updatedAnswers);
      return;
    }

    // Chuyển sang câu tiếp theo
    if (currentIndex + 1 < questions.length) {
      recordCurrentQuestionElapsed(currentIndex);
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
        if (showCancelModal) {
          handleDismissCancelModal();
          return;
        }
        if (showConfirmSubmitModal) {
          setShowConfirmSubmitModal(false);
          return;
        }
      }

      const hasChosen = Boolean(selectedOptionId || answers[currentIndex]);
      if (
        e.key === "Enter" &&
        hasChosen &&
        !isCompleted &&
        !isLoadingQuiz &&
        !isSubmitting &&
        !showConfirmSubmitModal &&
        !showCancelModal &&
        !(typeof document !== "undefined" && Boolean(document.querySelector('[role="dialog"]')))
      ) {
        handleConfirmAndNext();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    selectedOptionId,
    answers,
    currentIndex,
    isCompleted,
    isLoadingQuiz,
    isSubmitting,
    isLastQuestion,
    showConfirmSubmitModal,
    showCancelModal,
  ]);

  // 8. Làm lại bài thi qua API chuẩn (POST /api/srs/quiz-attempts/{id}/retry)
  const handleRestart = async (retryMode: "All" | "MistakesOnly" = "All") => {
    if (!attemptId) {
      initQuizAttempt();
      return;
    }

    setIsLoadingQuiz(true);
    setQuizLoadError(null);
    setSubmitError(null);
    setShowConfirmSubmitModal(false);

    try {
      const newAttempt = await srsApi.retryQuizAttempt(attemptId, { retryMode });
      setAttemptId(newAttempt.attemptId);
      if (typeof window !== "undefined") {
        localStorage.setItem("srs_active_attempt_id", newAttempt.attemptId);
      }
      const mapped = mapQuizAttemptDtoToQuestions(newAttempt);
      setQuestions(mapped);
      setCurrentIndex(0);
      setSelectedOptionId(null);
      setAnswers({});
      setIsCompleted(false);
      setSessionResult(null);

      // Đặt lại hạn chót 60 phút cho bài thi làm lại
      const startTimeMs = newAttempt.startedAt ? new Date(newAttempt.startedAt).getTime() : Date.now();
      const expireTimeMs = startTimeMs + 60 * 60 * 1000;
      expireTimeMsRef.current = expireTimeMs;
      const initialRemaining = Math.max(0, Math.floor((expireTimeMs - Date.now()) / 1000));
      setTimeRemaining(initialRemaining > 0 ? initialRemaining : 3600);
      setIsExpired(initialRemaining <= 0);

      questionElapsedTimesRef.current = {};
      questionActiveStartRef.current = Date.now();
    } catch (err: any) {
      console.error("Lỗi khi retry bài Quiz:", err);
      const errCode = err?.response?.data?.errorCode || err?.response?.data?.code;
      if (
        errCode === "QUIZ_ATTEMPT.NO_MISTAKES" ||
        errCode === "QUIZ_ATTEMPT.NO_MISTAKES_TO_RETRY" ||
        (typeof err?.response?.data?.message === "string" &&
          err.response.data.message.toLowerCase().includes("no mistakes"))
      ) {
        toast.success("Chúc mừng! Bạn đã trả lời đúng 100%, không có câu sai nào để thi lại!");
        setIsLoadingQuiz(false);
        return;
      }
      // Fallback nếu không retry được thì tạo bài thi mới
      initQuizAttempt();
    } finally {
      setIsLoadingQuiz(false);
    }
  };

  // 9. Xác nhận hủy bài thi đang làm dở dang (POST /api/srs/quiz-attempts/{id}/cancel - Part 2.2)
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
    try {
      // 1. Gọi trực tiếp API hủy bài thi chính thức (POST /api/srs/quiz-attempts/{id}/cancel)
      await srsApi.cancelQuizAttempt(attemptId);
    } catch (err: any) {
      console.warn("Backend cancelQuizAttempt warning:", err);
      try {
        await fetch("/api/srs/active-quiz", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ attemptId }),
        });
      } catch {}
    } finally {
      if (typeof window !== "undefined") {
        sessionStorage.setItem("srs_quiz_cancelled_at", String(Date.now()));
        sessionStorage.setItem("srs_quiz_cancelled_words", wordsParam || "");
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

  // 10. Giải phóng bài thi bị kẹt dở dang 409 (Part 2.3)
  const handleCancelStuckAttempt = async () => {
    setIsCancellingStuck(true);
    const toastId = toast.loading("Đang giải phóng bài thi dở dang...");
    try {
      const idToCancel =
        stuckAttemptId ||
        (typeof window !== "undefined"
          ? localStorage.getItem("srs_active_attempt_id") ||
            sessionStorage.getItem("srs_active_attempt_id")
          : null);

      if (idToCancel) {
        try {
          await srsApi.cancelQuizAttempt(idToCancel);
        } catch (apiErr) {
          console.warn("Backend cancel API trả về lỗi:", apiErr);
        }
      }

      // Luôn gọi API route nội bộ để đảm bảo giải phóng triệt để khóa trên DB
      await fetch("/api/srs/active-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId: idToCancel }),
      });

      if (typeof window !== "undefined") {
        localStorage.removeItem("srs_active_attempt_id");
        sessionStorage.removeItem("srs_active_attempt_id");
        localStorage.removeItem("srs_active_quiz_snapshot");
        localStorage.removeItem("srs_active_quiz_answers");
        const url = new URL(window.location.href);
        url.searchParams.delete("attemptId");
        window.history.replaceState({}, "", url.toString());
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

  // 10b. Tạo bài thi mới ngay lập tức sau khi hết hạn 60 phút hoặc cần đổi đề
  const handleForceCreateNewQuiz = useCallback(async () => {
    setIsExpired(false);
    setQuizLoadError(null);
    const toastId = toast.loading("Đang khởi tạo đề thi mới...");
    try {
      if (typeof window !== "undefined") {
        localStorage.removeItem("srs_active_attempt_id");
        sessionStorage.removeItem("srs_active_attempt_id");
        localStorage.removeItem("srs_active_quiz_snapshot");
        localStorage.removeItem("srs_active_quiz_answers");
        const url = new URL(window.location.href);
        url.searchParams.delete("attemptId");
        window.history.replaceState({}, "", url.toString());
      }

      if (stuckAttemptId) {
        try {
          await srsApi.cancelQuizAttempt(stuckAttemptId);
        } catch {}
      }

      try {
        await fetch("/api/srs/active-quiz", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ attemptId: stuckAttemptId || null }),
        });
      } catch {}

      toast.success("Đang bốc câu hỏi mới...", { id: toastId });
      await initQuizAttempt(true);
    } catch (err: any) {
      console.error("Lỗi khi tạo bài thi mới:", err);
      toast.error("Không thể tạo bài thi mới. Vui lòng thử lại!", { id: toastId });
    }
  }, [initQuizAttempt, stuckAttemptId]);

  const progressPercent =
    questions.length > 0
      ? Math.round((answeredCount / questions.length) * 100)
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
          className="relative w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center space-y-5 shadow-2xl animate-in zoom-in-95 duration-200 my-auto"
        >
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/60 flex items-center justify-center shadow-md shadow-amber-500/10">
            <Clock className="w-7 h-7" />
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              <span>Trạng thái: InProgress</span>
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100">
              Bạn đang có bài thi chưa hoàn tất
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
              Hệ thống kiểm tra thấy bạn đang có bài thi dở dang (InProgress) còn hiệu lực trong 60 phút. Bạn có muốn tiếp tục làm bài không?
            </p>
          </div>

          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 text-[11px] text-slate-500 dark:text-slate-400 text-left space-y-1.5">
            <p>• <strong>Muốn làm tiếp:</strong> Cho vô làm tiếp các câu hỏi với tiến trình và thời gian đã lưu.</p>
            <p>• <strong>Không làm tiếp:</strong> Hủy bài thi dở dang này để tạo đề mới mà không bị phạt điểm SM-2.</p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              disabled={isResumingStuck || isCancellingStuck}
              onClick={handleCancelStuckAttempt}
              className="w-full sm:w-1/2 order-2 sm:order-1 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400 font-bold text-xs border border-rose-200/80 dark:border-rose-800 transition-colors cursor-pointer disabled:opacity-50"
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
              className="w-full sm:w-1/2 order-1 sm:order-2 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4A6B54] text-white font-bold text-xs shadow-md shadow-[#5B8267]/20 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
            >
              {isResumingStuck ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang nạp đề...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Tiếp tục làm tiếp</span>
                </>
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
            <Sparkles className="w-4 h-4 text-[#5B8267]" />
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

    const IconComponent = isTimeout
      ? Clock
      : isNetwork
      ? WifiOff
      : isAuth
      ? ShieldAlert
      : isActiveAttempt || isEligibility
      ? BookOpen
      : AlertCircle;

    const iconColorClasses = isTimeout
      ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
      : isNetwork
      ? "bg-sky-500/10 text-sky-600 dark:text-sky-400"
      : isAuth
      ? "bg-purple-500/10 text-purple-600 dark:text-purple-400"
      : isActiveAttempt || isEligibility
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
              isEligibility || isActiveAttempt
                ? "bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200/70 dark:border-emerald-800/60"
                : "bg-amber-50/80 dark:bg-amber-950/30 border-amber-200/70 dark:border-amber-800/60"
            )}
          >
            <div
              className={cn(
                "text-[11px] font-bold flex items-center gap-1.5 uppercase tracking-wider",
                isEligibility || isActiveAttempt
                  ? "text-emerald-800 dark:text-emerald-300"
                  : "text-amber-800 dark:text-amber-300"
              )}
            >
              <Sparkles
                className={cn(
                  "w-3.5 h-3.5",
                  isEligibility || isActiveAttempt
                    ? "text-[#5B8267] dark:text-emerald-400"
                    : "text-amber-600 dark:text-amber-400"
                )}
              />
              <span>{isEligibility || isActiveAttempt ? "Gợi ý học tập" : "Gợi ý xử lý"}</span>
            </div>
            <p
              className={cn(
                "text-xs leading-relaxed font-medium",
                isEligibility || isActiveAttempt
                  ? "text-emerald-900/90 dark:text-emerald-200"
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

              <Link
                href="/srs/quiz/demo"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-300/80 dark:border-amber-700 font-bold text-xs transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>Xem trước kết quả Quiz (Demo)</span>
              </Link>
            </>
          ) : isEligibility ? (
            <>
              <Link
                href="/video_library"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4A6B54] text-white font-bold text-xs shadow-md shadow-[#5B8267]/20 transition-all cursor-pointer active:scale-95"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Khám phá video bài học</span>
              </Link>
              <Link
                href="/srs"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Về Sổ tay SRS</span>
              </Link>

              <Link
                href="/srs/quiz/demo"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-300/80 dark:border-amber-700 font-bold text-xs transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>Xem trước kết quả Quiz (Demo)</span>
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

              <Link
                href="/srs/quiz/demo"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-300/80 dark:border-amber-700 font-bold text-xs transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>Xem trước kết quả Quiz (Demo)</span>
              </Link>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2.5 sm:space-y-3 pt-0.5 animate-in fade-in duration-300">
      {/* 1. Header Navigation */}
      {!isCompleted && currentQuestion && (
        <QuizHeader
          currentIndex={currentIndex}
          totalQuestions={questions.length}
          title={titleParam || undefined}
          statusKey={statusParam || undefined}
          wordsParam={wordsParam || undefined}
          mode={modeParam}
          feedback={feedbackParam}
          remainingSeconds={timeRemaining}
          onRequestCancel={!isExpired ? () => setShowCancelModal(true) : undefined}
        />
      )}

      {/* Cảnh báo khi bài thi đã hết hạn 60 phút */}
      {isExpired && !isCompleted && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in duration-200 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-rose-600 shrink-0 animate-pulse" />
            <div>
              <div className="font-bold text-sm text-rose-900 dark:text-rose-100">
                Thời gian làm bài thi (60 phút) đã hết hạn!
              </div>
              <p className="text-xs text-rose-700 dark:text-rose-300 mt-0.5">
                Bài thi đã quá thời hạn 60 phút và tự động bị hủy theo quy định SM-2 (không trừ điểm SM-2 và đã tự động giải phóng khóa phiên thi).
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleForceCreateNewQuiz}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4A6B54] text-white font-bold text-xs transition-colors shadow-xs cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Tạo bài thi mới ngay</span>
            </button>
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
      {submitError && (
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
      {!isCompleted && currentQuestion ? (
        <div className="space-y-4 pb-12 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
            {/* CỘT TRÁI (Left Column - 5 cols): TIẾN ĐỘ CÂU HỎI & HÀNH ĐỘNG */}
            <div className="lg:col-span-5 xl:col-span-5 flex flex-col space-y-2.5 sm:space-y-3 self-stretch">
              {/* Question Progress Tracker Card (Bảng câu hỏi) */}
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-3.5 sm:p-4 shadow-2xs space-y-2.5 shrink-0">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Bảng câu hỏi
                    </h3>
                    <div className="text-lg font-black text-slate-800 dark:text-slate-100 mt-0.5">
                      Câu {currentIndex + 1}{" "}
                      <span className="text-xs font-semibold text-slate-400">
                        / {questions.length} câu
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400">
                      {progressPercent}%
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#5B8267] rounded-full transition-all duration-300"
                    style={{ width: `${Math.max(5, progressPercent)}%` }}
                  />
                </div>

                {/* Numbered Question Grid Table */}
                <div className="grid grid-cols-6 gap-1.5 sm:gap-2 p-0.5">
                  {questions.map((q, qIdx) => {
                    const isCurrent = qIdx === currentIndex;
                    const isAnswered = Boolean(answers[qIdx] && answers[qIdx].trim() !== "");

                    return (
                      <button
                        key={q.id || qIdx}
                        type="button"
                        onClick={() => handleNavigateToQuestion(qIdx)}
                        title={
                          isCurrent
                            ? `Câu ${qIdx + 1} (Đang làm)`
                            : isAnswered
                            ? `Câu ${qIdx + 1} (Đã trả lời)`
                            : `Câu ${qIdx + 1} (Chưa làm)`
                        }
                        className={cn(
                          "h-9 sm:h-10 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center transition-all cursor-pointer active:scale-95 border outline-none focus:outline-none select-none",
                          isCurrent
                            ? "bg-[#5B8267] text-white border-[#5B8267] shadow-sm ring-2 ring-[#5B8267] ring-offset-2 ring-offset-white dark:ring-offset-slate-900 font-black z-10"
                            : isAnswered
                            ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60"
                            : "bg-slate-50 text-slate-600 border border-slate-200/80 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-slate-300"
                        )}
                      >
                        {qIdx + 1}
                      </button>
                    );
                  })}
                </div>

                {/* Legend */}
                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-md bg-[#5B8267]" />
                    <span>Đang làm</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-md bg-emerald-500" />
                    <span>Đã chọn</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-md bg-slate-200 dark:bg-slate-700" />
                    <span>Chưa làm</span>
                  </div>
                </div>
              </div>

              {/* Action Button: Chuyển câu / Nộp bài */}
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-3 sm:p-3.5 shadow-2xs space-y-2 shrink-0">
                <button
                  type="button"
                  onClick={handleConfirmAndNext}
                  disabled={isSubmitting || !currentAnswer}
                  className={cn(
                    "w-full inline-flex items-center justify-center gap-2 px-4 py-2 sm:py-2.5 rounded-xl font-bold text-xs sm:text-sm text-white shadow-md transition-all select-none",
                    currentAnswer && !isSubmitting
                      ? "bg-[#5B8267] hover:bg-[#4a6b54] shadow-[#5B8267]/25 hover:scale-[1.01] active:scale-[0.98] cursor-pointer"
                      : "bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed shadow-none"
                  )}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang nộp bài & chấm điểm...</span>
                    </>
                  ) : (
                    <>
                      <span>
                        {isLastQuestion
                          ? "Hoàn thành & Nộp bài"
                          : "Câu tiếp theo"}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                {/* Nút nộp bài sớm nếu đã trả lời xong toàn bộ câu hỏi */}
                {isAllAnswered && !isLastQuestion && (
                  <button
                    type="button"
                    onClick={() => handleRequestSubmit()}
                    disabled={isSubmitting}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-[#5B8267]/40 text-[#5B8267] dark:text-emerald-400 bg-[#5B8267]/5 hover:bg-[#5B8267]/10 font-bold text-xs transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Đã trả lời đủ các câu • Nộp bài ngay</span>
                  </button>
                )}

                <div className="text-xs text-slate-500 dark:text-slate-400 text-center leading-relaxed">
                  {currentAnswer ? (
                    <span className="text-[#5B8267] dark:text-emerald-400 font-bold inline-flex items-center gap-1.5 justify-center">
                      <span className="w-2 h-2 rounded-full bg-[#5B8267] animate-pulse shrink-0" />
                      Đã chọn đáp án (Nhấn Enter để tiếp tục)
                    </span>
                  ) : (
                    <span className="text-slate-400 dark:text-slate-500 inline-flex items-center gap-1.5 justify-center">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      Vui lòng chọn 1 đáp án để tiếp tục
                    </span>
                  )}
                </div>
              </div>

              {/* Keyboard Shortcuts Guide (Thu nhỏ gọn gàng) */}
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-2.5 sm:p-3 shadow-2xs text-xs text-slate-500 dark:text-slate-400 space-y-2 shrink-0">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700 dark:text-slate-200 text-[10.5px] uppercase tracking-wider flex items-center gap-1.5">
                    <Keyboard className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span>Phím tắt</span>
                  </span>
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
                </div>

                <div className="flex items-center justify-between pt-1.5 border-t border-slate-100 dark:border-slate-800/60 text-[10.5px]">
                  <span className="text-slate-600 dark:text-slate-300">Chuyển câu:</span>
                  <kbd className="px-2 py-0.5 text-[10.5px] font-mono font-bold bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 rounded border border-[#5B8267]/25">
                    Phím Enter ↵
                  </kbd>
                </div>
              </div>
            </div>

            {/* CỘT PHẢI (Right Column - 7 cols): NỘI DUNG CÂU HỎI TRẮC NGHIỆM */}
            <div className="lg:col-span-7 xl:col-span-7 flex flex-col space-y-2.5 sm:space-y-3 self-stretch">
              {/* Origin & Dialogue Context */}
              <QuizOriginCard
                originType={currentQuestion.originType}
                context={currentQuestion.originContext}
              />

              {/* Quiz Question Card */}
              <QuizQuestionCard
                question={currentQuestion}
                selectedOptionId={selectedOptionId}
                isAnswered={false}
                onSelectOption={handleSelectOption}
              />
            </div>
          </div>
        </div>
      ) : (
        /* 3. Quiz Summary with Score, Ranking & AI Feedback */
        sessionResult && (
          <QuizSummary result={sessionResult} onRestart={() => handleRestart("All")} onRetryMistakes={() => handleRestart("MistakesOnly")} />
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
            className="relative w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center space-y-5 shadow-2xl animate-in zoom-in-95 duration-200 my-auto"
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

            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center shadow-md shadow-[#5B8267]/20">
              <Sparkles className="w-7 h-7" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100">
                Hoàn tất bài kiểm tra!
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                Tuyệt vời! Bạn đã trả lời đủ{" "}
                <strong className="text-[#5B8267] font-bold">
                  {questions.length}/{questions.length}
                </strong>{" "}
                câu hỏi. Bạn có muốn nộp bài để xem ngay kết quả không?
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/60 text-xs text-left space-y-1.5">
              <div className="font-bold text-[#5B8267] dark:text-emerald-400 flex items-center gap-1.5 text-xs">
                <CheckCircle2 className="w-4 h-4 text-[#5B8267] shrink-0" />
                <span>Sau khi nộp bài:</span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                • Hệ thống sẽ chấm điểm và tự động cập nhật lịch ôn tập từ vựng cho bạn.
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                • Những câu làm sai sẽ được ưu tiên xếp lịch để bạn ôn lại sớm nhất.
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
            className="relative w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center space-y-5 shadow-2xl animate-in zoom-in-95 duration-200 my-auto"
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

            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/60 flex items-center justify-center shadow-md shadow-amber-500/10">
              <Clock className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                <span>Đang làm dở (InProgress)</span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100">
                Bạn có bài thi đang diễn ra!
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                Bài thi này đang ở trạng thái InProgress. Bạn có muốn tiếp tục làm bài không? Nếu không, hệ thống sẽ hủy bài thi này để giải phóng phiên làm bài cho bạn.
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 text-[11px] text-slate-500 dark:text-slate-400 text-left space-y-1.5">
              <div className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Bảo toàn dữ liệu học tập:</span>
              </div>
              <p>• Thuật toán SM-2 giữ nguyên vẹn độ vững bền trí nhớ (không bị tính điểm sai).</p>
              <p>• Giải phóng phiên bài thi (60 phút) để bạn có thể tạo bài thi mới bất cứ lúc nào.</p>
            </div>

            <div className="flex items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => handleDismissCancelModal()}
                className="w-1/2 px-4 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4A6B54] text-white font-bold text-xs shadow-md shadow-[#5B8267]/20 transition-all cursor-pointer disabled:opacity-50"
              >
                Tiếp tục làm bài
              </button>
              <button
                type="button"
                onClick={handleConfirmCancelAttempt}
                disabled={isCancelling}
                className="w-1/2 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400 font-bold text-xs border border-rose-200/80 dark:border-rose-800 transition-colors cursor-pointer disabled:opacity-50"
              >
                {isCancelling ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang hủy...</span>
                  </>
                ) : (
                  <span>Hủy bài & Thoát</span>
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Render modal kiểm tra nếu có */}
      {renderResumePromptModal()}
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
