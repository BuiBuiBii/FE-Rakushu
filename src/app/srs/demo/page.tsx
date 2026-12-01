"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import axios from "axios";
import { srsApi } from "@/api/srs.api";
import {
  SrsItemDto,
  QuizAttemptDto,
  QuizAttemptResultDto,
} from "@/types/srs-api";
import { getAccessToken, API_BASE_URL } from "@/api/axios-client";
import { getApiErrorMessage } from "@/lib/api-error";
import { runSm2UnitTests } from "@/lib/sm2-engine";
import toast, { Toaster } from "react-hot-toast";
import {
  Loader2,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  BookOpen,
  Layers,
  KeyRound,
  Terminal,
  Clock,
  ArrowRight,
  Sparkles,
  HelpCircle,
  Check,
  BrainCircuit,
  Trophy,
  XCircle,
  Award,
  Flame,
  AlertTriangle,
  Ban,
  RotateCcw,
} from "lucide-react";

export default function SrsApiInteractivePlaygroundPage() {
  const [filterIsActive, setFilterIsActive] = useState<boolean>(true);
  const [filterDueOnly, setFilterDueOnly] = useState<boolean>(false);
  const [cards, setCards] = useState<SrsItemDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusCode, setStatusCode] = useState<number | null>(null);
  const [responseTimeMs, setResponseTimeMs] = useState<number | null>(null);
  const [rawResponse, setRawResponse] = useState<any>(null);
  const [hasToken, setHasToken] = useState<boolean>(true);

  // States cho API Bước 2: Tạo Quiz (POST /api/srs/quizzes -> GET /api/srs/attempts/{id})
  const [quizAttempt, setQuizAttempt] = useState<QuizAttemptDto | null>(null);
  const [isCreatingQuiz, setIsCreatingQuiz] = useState<boolean>(false);
  const [quizErrorMessage, setQuizErrorMessage] = useState<string | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});

  // States cho API Bước 4: Nộp bài chấm điểm (PATCH /submit -> GET /result)
  const [quizResult, setQuizResult] = useState<QuizAttemptResultDto | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitErrorMessage, setSubmitErrorMessage] = useState<string | null>(null);

  // States cho Hủy bài thi (DELETE /api/srs/attempts/{attemptId})
  const [isCancelling, setIsCancelling] = useState<boolean>(false);
  const [stuckAttemptId, setStuckAttemptId] = useState<string | null>(null);
  const [manualCancelId, setManualCancelId] = useState<string>("");

  // 1. Kiểm tra Token
  useEffect(() => {
    const token = getAccessToken();
    setHasToken(Boolean(token));
  }, []);

  // 2. Gọi API Số 1: GET /api/srs/saved-items?isActive=&dueOnly=
  const executeApiCall = useCallback(async (isActiveVal: boolean, dueOnlyVal: boolean) => {
    setIsLoading(true);
    setErrorMessage(null);
    setStatusCode(null);
    setResponseTimeMs(null);
    setQuizAttempt(null);
    setSelectedAnswers({});

    const startTime = performance.now();

    try {
      const data = await srsApi.getSavedItems({
        isActive: isActiveVal,
        dueOnly: dueOnlyVal,
      });

      const endTime = performance.now();
      setResponseTimeMs(Math.round(endTime - startTime));
      setStatusCode(200);
      setCards(data);
      setRawResponse(data);
    } catch (err: any) {
      const endTime = performance.now();
      setResponseTimeMs(Math.round(endTime - startTime));

      const status = err?.response?.status;
      setStatusCode(status || 0);
      setRawResponse(err?.response?.data || { error: err.message });

      setErrorMessage(getApiErrorMessage(err, "Đã xảy ra lỗi không xác định khi tải từ vựng."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    executeApiCall(filterIsActive, filterDueOnly);
  }, [filterIsActive, filterDueOnly, executeApiCall]);

  // 3. Gọi API Số 2: Tạo đề thi Quiz trắc nghiệm (POST /api/srs/quizzes -> GET /api/srs/attempts/{attemptId})
  type QuizScenario = "normal" | "practice" | "test_error_400" | "test_error_404" | "test_error_401";

  const handleCreateQuiz = async (scenario: QuizScenario = "normal") => {
    setIsCreatingQuiz(true);
    setQuizErrorMessage(null);
    setQuizAttempt(null);

    const startTime = performance.now();

    try {
      let targetCardIds: string[] = cards.map((c) => c.id);
      let targetMode: string = filterDueOnly ? "SrsReview" : "Cramming";

      // Kịch bản test:
      if (scenario === "practice") {
        targetMode = "Cramming";
      } else if (scenario === "test_error_400") {
        targetCardIds = [];
      } else if (scenario === "test_error_404") {
        targetCardIds = ["00000000-0000-0000-0000-000000000000"];
      }

      let attempt: QuizAttemptDto;

      if (scenario === "test_error_401") {
        const res = await axios.post<QuizAttemptDto>(
          `${API_BASE_URL}/api/srs/quizzes`,
          { itemIds: targetCardIds, mode: targetMode },
          {
            headers: {
              Authorization: "Bearer invalid_expired_token_for_testing_401",
            },
          }
        );
        attempt = res.data;
      } else {
        attempt = await srsApi.createQuiz({
          itemIds: targetCardIds,
          mode: targetMode,
        });
      }

      const activeId = attempt?.id || "";
      if (activeId) {
        try {
          localStorage.setItem("srs_active_attempt_id", activeId);
        } catch {}
      }

      const endTime = performance.now();
      setResponseTimeMs(Math.round(endTime - startTime));
      setStatusCode(200);
      setQuizAttempt(attempt);
      setRawResponse(attempt);
      setStuckAttemptId(null);
    } catch (err: any) {
      const endTime = performance.now();
      setResponseTimeMs(Math.round(endTime - startTime));
      const status = err?.response?.status;
      setStatusCode(status || 0);
      const errData = err?.response?.data;
      setRawResponse(errData || { error: err.message });

      // ========================================================
      // BẮT CHI TIẾT TỪNG LOẠI LỖI KHI TẠO ĐỀ THI QUIZ
      // ========================================================
      const mappedMsg = getApiErrorMessage(err, "Đã có lỗi không xác định xảy ra khi Backend tạo đề thi.");
      setQuizErrorMessage(mappedMsg);

      // Nếu gặp lỗi 409 (ACTIVE_ATTEMPT_EXISTS): Tự động trích xuất attemptId từ phản hồi hoặc localStorage
      let foundId: string | null = null;
      if (errData?.attemptId && typeof errData.attemptId === "string") {
        foundId = errData.attemptId;
      } else if (errData?.activeAttemptId && typeof errData.activeAttemptId === "string") {
        foundId = errData.activeAttemptId;
      } else if (errData?.data?.attemptId && typeof errData.data.attemptId === "string") {
        foundId = errData.data.attemptId;
      } else if (typeof errData?.detail === "string") {
        foundId = errData.detail.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i)?.[0] || null;
      } else if (typeof errData?.message === "string") {
        foundId = errData.message.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i)?.[0] || null;
      }

      if (!foundId && typeof window !== "undefined") {
        foundId = localStorage.getItem("srs_active_attempt_id");
      }

      if (foundId) {
        setStuckAttemptId(foundId);
        setManualCancelId(foundId);
      }
    } finally {
      setIsCreatingQuiz(false);
    }
  };

  // Chọn đáp án thử nghiệm cho một câu hỏi
  const handleSelectChoice = (itemId: string, choiceId: string) => {
    setSelectedAnswers((prev) => ({
      ...prev,
      [itemId]: choiceId,
    }));
  };

  // 4. Gọi API Số 3: Lưu details từng câu + Nộp bài chấm điểm (PATCH /api/srs/attempts/{attemptId}/submit -> GET /result)
  type SubmitScenario = "normal" | "test_error_empty_answers" | "test_error_fake_id";

  const handleSubmitQuiz = async (scenario: SubmitScenario = "normal") => {
    if (!quizAttempt) return;

    setIsSubmitting(true);
    setSubmitErrorMessage(null);
    const startTime = performance.now();

    try {
      let targetAttemptId = quizAttempt.id;

      if (scenario === "test_error_fake_id") {
        targetAttemptId = "00000000-0000-0000-0000-000000000000";
      } else if (scenario === "normal") {
        for (let idx = 0; idx < quizAttempt.questions.length; idx += 1) {
          const q = quizAttempt.questions[idx];
          const qId = q.itemId || `q-${idx}`;
          const chosen = selectedAnswers[qId] || q.choices[0]?.id || "A";
          try {
            await srsApi.createAttemptDetail(targetAttemptId, {
              quizItemId: qId,
              selectedAnswer: chosen,
              timeSpentMs: 2800,
            });
          } catch (detailErr: any) {
            if (detailErr?.response?.status !== 409) throw detailErr;
          }
        }
      }

      const res = await srsApi.submitAttempt(targetAttemptId);

      const endTime = performance.now();
      setResponseTimeMs(Math.round(endTime - startTime));
      setStatusCode(200);
      setQuizResult(res);
      setRawResponse(res);
    } catch (err: any) {
      const endTime = performance.now();
      setResponseTimeMs(Math.round(endTime - startTime));
      const status = err?.response?.status;
      setStatusCode(status || 0);
      setRawResponse(err?.response?.data || { error: err.message });

      if (status === 400) {
        setSubmitErrorMessage(
          "Lỗi 400 (Dữ liệu không hợp lệ): Chưa có đáp án được lưu hoặc phiên thi đã hết hạn."
        );
      } else if (status === 401) {
        setSubmitErrorMessage(
          "Lỗi 401 (Chưa xác thực): Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại!"
        );
      } else if (status === 404) {
        setSubmitErrorMessage(
          "Lỗi 404 (Không tìm thấy): Bài thi không tồn tại hoặc đã được nộp trước đó!"
        );
      } else {
        setSubmitErrorMessage(
          err?.response?.data?.message || err?.message || "Đã xảy ra lỗi khi nộp bài."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // 5. Gọi API Số 4: Lấy lại kết quả một lượt thi (GET /api/srs/attempts/{attemptId}/result)
  const handleGetQuizResult = async () => {
    if (!quizAttempt) return;

    setIsSubmitting(true);
    setSubmitErrorMessage(null);
    const startTime = performance.now();

    try {
      const res = await srsApi.getAttemptResult(quizAttempt.id);
      const endTime = performance.now();
      setResponseTimeMs(Math.round(endTime - startTime));
      setStatusCode(200);
      setQuizResult(res);
      setRawResponse(res);
    } catch (err: any) {
      const endTime = performance.now();
      setResponseTimeMs(Math.round(endTime - startTime));
      const status = err?.response?.status;
      setStatusCode(status || 0);
      setRawResponse(err?.response?.data || { error: err.message });
      setSubmitErrorMessage(
        err?.response?.data?.message || "Lỗi khi lấy lại kết quả từ Backend."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // 6. Gọi API Số 5: Làm lại toàn bộ bài thi (POST /api/srs/quizzes/{quizId}/retry)
  const [isRetrying, setIsRetrying] = useState<boolean>(false);

  const handleRetryQuiz = async (fakeId = false) => {
    const targetQuizId = fakeId
      ? "00000000-0000-0000-0000-000000000000"
      : quizResult?.quizId;
    if (!targetQuizId) {
      toast.error("Cần có quizId từ kết quả bài thi để gọi POST /api/srs/quizzes/{quizId}/retry.");
      return;
    }

    setIsRetrying(true);
    setSubmitErrorMessage(null);
    const startTime = performance.now();

    try {
      const newAttempt = await srsApi.retryQuiz(targetQuizId);
      const endTime = performance.now();
      setResponseTimeMs(Math.round(endTime - startTime));
      setStatusCode(200);

      // Cập nhật attempt mới, ẩn bảng điểm cũ, reset câu trả lời để làm lượt mới
      setQuizAttempt(newAttempt);
      setQuizResult(null);
      setSelectedAnswers({});
      setRawResponse(newAttempt);
    } catch (err: any) {
      const endTime = performance.now();
      setResponseTimeMs(Math.round(endTime - startTime));
      const status = err?.response?.status;
      setStatusCode(status || 0);
      setRawResponse(err?.response?.data || { error: err.message });

      if (status === 404) {
        setSubmitErrorMessage(
          "Lỗi 404 (Không tìm thấy): Đề Quiz không tồn tại để làm lại."
        );
      } else if (status === 401) {
        setSubmitErrorMessage(
          "Lỗi 401 (Chưa xác thực): Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại!"
        );
      } else {
        setSubmitErrorMessage(
          err?.response?.data?.message || err?.message || "Lỗi khi gọi API Retry bài thi."
        );
      }
    } finally {
      setIsRetrying(false);
    }
  };

  // 6. Gọi API Hủy bài thi (DELETE /api/srs/attempts/{attemptId})
  const handleCancelQuiz = async () => {
    const idToDelete = quizAttempt?.id;
    if (!idToDelete) return;
    setIsCancelling(true);
    const toastId = toast.loading("Đang gọi DELETE /api/srs/attempts/{attemptId}...");
    try {
      await srsApi.deleteAttempt(idToDelete);
      toast.success(
        `Đã hủy bài thi thành công! Mã: ${idToDelete.slice(0, 8)}... (Trạng thái: Canceled)`,
        { id: toastId }
      );
      setQuizAttempt(null);
      setSelectedAnswers({});
      setStatusCode(204);
      setRawResponse({ attemptId: idToDelete, status: "Canceled" });
    } catch (err: any) {
      toast.error(getApiErrorMessage(err, "Không thể hủy bài thi."), { id: toastId });
    } finally {
      setIsCancelling(false);
    }
  };

  // 6b. Hủy bài thi dở dang đang bị kẹt (giải phóng khóa 409 ACTIVE_ATTEMPT_EXISTS)
  const handleCancelStuckAttempt = async (targetIdToCancel?: string) => {
    const idToCancel = (targetIdToCancel || stuckAttemptId || manualCancelId || "").trim();
    if (!idToCancel) {
      toast.error("Vui lòng nhập mã attemptId cần hủy.");
      return;
    }

    setIsCancelling(true);
    const toastId = toast.loading(`Đang gọi DELETE /api/srs/attempts/${idToCancel.slice(0, 8)}...`);
    try {
      await srsApi.deleteAttempt(idToCancel);
      toast.success(
        `Đã hủy bài thi cũ thành công! Khóa InProgress đã được giải phóng (Status: Canceled). Giờ bạn có thể bấm Tạo Quiz mới!`,
        { id: toastId, duration: 5000 }
      );
      setStuckAttemptId(null);
      setQuizErrorMessage(null);
      setStatusCode(204);
      try {
        localStorage.removeItem("srs_active_attempt_id");
      } catch {}
    } catch (cancelErr: any) {
      toast.error(getApiErrorMessage(cancelErr, "Không thể hủy bài thi."), { id: toastId });
    } finally {
      setIsCancelling(false);
    }
  };

  // 7. Hàm kiểm thử mô phỏng các mã lỗi đặc thù SRS để test thông báo UI
  const testSimulateError = (errorCode: string) => {
    const fakeErr = {
      response: {
        data: {
          code: errorCode,
          message: "Lỗi kiểm thử phản hồi từ Backend",
        },
      },
    };
    const msg = getApiErrorMessage(fakeErr);
    toast.error(msg, { duration: 4000 });
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7] p-4 sm:p-8 text-[#2D3436]">
      <Toaster position="top-center" />
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-[#5B8267]/10 text-[#5B8267] mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                Bàn Kiểm thử API SRS: Lấy Thẻ ➔ Tạo Đề Thi Quiz
              </div>
              <h1 className="text-2xl font-bold text-stone-900">
                Thử nghiệm API Bước 2: Tạo Quiz (<code>POST /api/srs/quizzes</code>)
              </h1>
              <p className="text-sm text-stone-500 mt-1">
                Xem trực tiếp chiếc túi <code>payload</code> gửi đi và bộ đề thi trắc nghiệm AI sinh trả về.
              </p>
            </div>

            <Link
              href="/srs"
              className="text-xs text-[#5B8267] hover:underline flex items-center gap-1 font-medium"
            >
              Về trang SRS Hub <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Controls: Bộ lọc boolean chuẩn SRS 2.0 (isActive & dueOnly) */}
          <div className="mt-6 pt-4 border-t border-stone-100 space-y-3">
            <div className="text-xs font-bold text-stone-700 flex items-center justify-between">
              <span>GET /api/srs/saved-items?isActive={String(filterIsActive)}&amp;dueOnly={String(filterDueOnly)}</span>
              <span className="text-[11px] text-stone-500 font-normal">
                isActive: <strong>{String(filterIsActive)}</strong> • dueOnly: <strong>{String(filterDueOnly)}</strong>
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setFilterDueOnly(false)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      !filterDueOnly ? "bg-white text-[#5B8267] shadow-sm" : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>dueOnly=false</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterDueOnly(true)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      filterDueOnly ? "bg-white text-amber-600 shadow-sm" : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>dueOnly=true</span>
                  </button>
                </div>

                <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setFilterIsActive(true)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      filterIsActive ? "bg-white text-[#5B8267] shadow-sm" : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>isActive=true</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterIsActive(false)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      !filterIsActive ? "bg-white text-stone-800 shadow-sm" : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>isActive=false</span>
                  </button>
                </div>
              </div>

            <div className="flex items-center gap-3">
              <div
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${
                  hasToken
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-amber-50 text-amber-700 border-amber-200"
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                {hasToken ? "Đã có Bearer Token" : "Chưa có Token (401)"}
              </div>

              <button
                onClick={() => executeApiCall(filterIsActive, filterDueOnly)}
                disabled={isLoading || isCreatingQuiz}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#5B8267] hover:bg-[#4A6B54] text-white rounded-lg text-xs font-semibold transition disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
                Lấy lại thẻ
              </button>
            </div>
          </div>
        </div>
      </div>

        {/* Status Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-white p-3 rounded-xl border border-stone-200/80 shadow-sm">
            <span className="text-stone-400 block font-medium">HTTP Status</span>
            <span
              className={`text-base font-bold mt-0.5 inline-block ${
                statusCode === 200 || statusCode === 201 || statusCode === 204
                  ? "text-emerald-600"
                  : statusCode === null
                  ? "text-stone-400"
                  : "text-red-600"
              }`}
            >
              {statusCode
                ? `${statusCode} ${
                    statusCode === 200 || statusCode === 201 || statusCode === 204
                      ? "OK"
                      : "Error"
                  }`
                : "Chưa gọi"}
            </span>
          </div>

          <div className="bg-white p-3 rounded-xl border border-stone-200/80 shadow-sm">
            <span className="text-stone-400 block font-medium">Thời gian phản hồi</span>
            <span className="text-base font-bold text-stone-700 mt-0.5 inline-block">
              {responseTimeMs !== null ? `${responseTimeMs} ms` : "--"}
            </span>
          </div>

          <div className="bg-white p-3 rounded-xl border border-stone-200/80 shadow-sm">
            <span className="text-stone-400 block font-medium">Số thẻ nạp vào</span>
            <span className="text-base font-bold text-[#5B8267] mt-0.5 inline-block">
              {cards.length} thẻ
            </span>
          </div>

          <div className="bg-white p-3 rounded-xl border border-stone-200/80 shadow-sm">
            <span className="text-stone-400 block font-medium">Trạng thái Quiz</span>
            <span className="text-base font-bold text-stone-700 mt-0.5 inline-block">
              {isCreatingQuiz
                ? "AI đang tạo đề..."
                : quizAttempt
                ? `Đã tạo (${quizAttempt.questions.length} câu)`
                : "Chưa tạo"}
            </span>
          </div>
        </div>

        {/* DANH SÁCH THẺ & BẢNG NÚT BẤM KIỂM THỬ KỊCH BẢN API 2 */}
        <div className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-100">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#5B8267]" />
              <h2 className="font-bold text-stone-900">
                1. Dữ liệu thẻ từ vựng hiện có ({cards.length} thẻ)
              </h2>
            </div>

            {/* BẢNG CÁC NÚT BẤM TEST KỊCH BẢN API 2 */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Nút 1: Tạo Quiz chuẩn */}
              <button
                onClick={() => handleCreateQuiz("normal")}
                disabled={isCreatingQuiz || cards.length === 0}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-[#5B8267] hover:from-emerald-500 hover:to-[#4a6b54] text-white font-bold text-xs rounded-lg shadow-sm transition disabled:opacity-50"
                title="Tạo Quiz chuẩn với danh sách thẻ thật"
              >
                {isCreatingQuiz ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <BrainCircuit className="w-3.5 h-3.5" />
                )}
                <span>1. Tạo Quiz chuẩn ({cards.length} thẻ)</span>
              </button>

              {/* Nút 2: Test Cramming Mode */}
              <button
                onClick={() => handleCreateQuiz("practice")}
                disabled={isCreatingQuiz || cards.length === 0}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg shadow-sm transition disabled:opacity-50"
                title="Tạo Quiz với mode = Cramming"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>2. Test Cramming Mode</span>
              </button>

              {/* Nút 3: Test Lỗi 400 Bad Request */}
              <button
                onClick={() => handleCreateQuiz("test_error_400")}
                disabled={isCreatingQuiz}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-lg shadow-sm transition disabled:opacity-50"
                title="Gửi cardIds rỗng [] để ép Backend trả 400"
              >
                <AlertCircle className="w-3.5 h-3.5" />
                <span>3. Test Lỗi 400 (cardIds rỗng)</span>
              </button>

              {/* Nút 4: Test Lỗi 404 Not Found */}
              <button
                onClick={() => handleCreateQuiz("test_error_404")}
                disabled={isCreatingQuiz}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg shadow-sm transition disabled:opacity-50"
                title="Gửi cardId ma không tồn tại để ép Backend trả 404"
              >
                <AlertCircle className="w-3.5 h-3.5" />
                <span>4. Test Lỗi 404 (cardId ma)</span>
              </button>

              {/* Nút 5: Test Lỗi 401 Unauthorized */}
              <button
                onClick={() => handleCreateQuiz("test_error_401")}
                disabled={isCreatingQuiz}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-700 hover:bg-slate-800 text-white font-bold text-xs rounded-lg shadow-sm transition disabled:opacity-50"
                title="Gửi Token giả mạo để ép Backend trả 401"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>5. Test Lỗi 401 (Token hỏng)</span>
              </button>

              {/* Nút 5: Đặt lại */}
              {quizAttempt && (
                <button
                  onClick={() => {
                    setQuizAttempt(null);
                    setQuizErrorMessage(null);
                    setSelectedAnswers({});
                  }}
                  className="px-2.5 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs rounded-lg transition"
                >
                  Xóa kết quả
                </button>
              )}
            </div>
          </div>

          {/* Hộp Báo lỗi khi tạo Quiz */}
          {quizErrorMessage && (
            <div
              className={`p-4 rounded-xl space-y-3 ${
                statusCode === 409
                  ? "bg-amber-50 border border-amber-200 text-amber-900"
                  : "bg-red-50 border border-red-200 text-red-700"
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-xs">
                {statusCode === 409 ? (
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                )}
                <span>
                  {statusCode === 409
                    ? "Đang có bài thi dở dang chưa hoàn tất (HTTP 409 Conflict)"
                    : `Không thể tạo đề thi (HTTP ${statusCode})`}
                </span>
              </div>
              <p className="text-xs font-medium leading-relaxed">
                {quizErrorMessage}
              </p>

              {/* KHU VỰC GIẢI PHÓNG KHÓA 409 */}
              {statusCode === 409 && (
                <div className="p-3 bg-white/90 rounded-xl border border-amber-200 space-y-2.5 text-xs">
                  <p className="text-stone-700 leading-relaxed text-[11.5px]">
                    💡 <strong>Quy định nghiệp vụ SRS:</strong> Mỗi học viên chỉ được tồn tại duy nhất 1 bài thi đang dở dang (InProgress) trong vòng 60 phút. Để tạo bài mới, bạn cần bấm <strong>Hủy bài thi cũ</strong> hoặc chờ hết 60 phút.
                  </p>

                  {/* Nút hủy nhanh nếu phát hiện được ID bài cũ */}
                  {stuckAttemptId && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleCancelStuckAttempt(stuckAttemptId)}
                        disabled={isCancelling}
                        className="flex items-center gap-1.5 px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg shadow-sm transition disabled:opacity-50 cursor-pointer"
                      >
                        {isCancelling ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Ban className="w-3.5 h-3.5" />
                        )}
                        <span>Hủy bài thi cũ ({stuckAttemptId.slice(0, 8)}...) để mở khóa</span>
                      </button>
                    </div>
                  )}

                  {/* Nhập ID thủ công nếu không tự phát hiện được */}
                  <div className="pt-2 border-t border-amber-200/60 flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-stone-500 font-medium">
                      Hoặc dán mã attemptId để hủy:
                    </span>
                    <input
                      type="text"
                      value={manualCancelId}
                      onChange={(e) => setManualCancelId(e.target.value)}
                      placeholder="Mã UUID bài thi cần hủy..."
                      className="px-2.5 py-1.5 text-xs rounded-lg border border-stone-300 bg-white font-mono w-64 focus:border-rose-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleCancelStuckAttempt(manualCancelId)}
                      disabled={isCancelling || !manualCancelId.trim()}
                      className="px-3 py-1.5 bg-stone-800 hover:bg-stone-900 text-white text-xs font-bold rounded-lg transition disabled:opacity-40 cursor-pointer"
                    >
                      {isCancelling ? "Đang hủy..." : "Hủy bài bằng ID"}
                    </button>
                  </div>
                </div>
              )}

              <div className="pt-1 flex items-center gap-3">
                <button
                  onClick={() => handleCreateQuiz("normal")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold transition"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Thử tạo lại đề thi
                </button>
                {statusCode === 401 && (
                  <Link
                    href="/login"
                    className="text-xs text-red-700 font-bold underline hover:text-red-900"
                  >
                    Đến trang Đăng nhập
                  </Link>
                )}
              </div>
            </div>
          )}

          {/* Tóm tắt danh sách các thẻ chuẩn bị nạp vào Quiz */}
          {cards.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {cards.slice(0, 8).map((card) => (
                <div
                  key={card.id}
                  className="p-2.5 rounded-lg border border-stone-100 bg-stone-50/70 text-xs"
                >
                  <div className="font-bold text-stone-900 truncate">{card.expression}</div>
                  <div className="text-[11px] text-stone-500 truncate">{card.meaning}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* HIỂN THỊ KẾT QUẢ ĐỀ THI DO AI BACKEND SINH RA */}
        {quizAttempt && (
          <div className="bg-white border-2 border-[#5B8267]/30 rounded-2xl p-6 shadow-md space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-100">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                  <Check className="w-3.5 h-3.5" />
                  Đã tạo đề thi thành công từ Backend!
                </div>
                <h3 className="text-lg font-bold text-stone-900 mt-1">
                  Đề thi gồm {quizAttempt.questions.length} câu trắc nghiệm
                </h3>
                <p className="text-xs text-stone-500 font-mono mt-0.5">
                  Mã bài thi (id): {quizAttempt.id}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-lg text-xs font-bold bg-stone-100 text-stone-700">
                  Chế độ: {quizAttempt.mode || "SrsReview"}
                </span>

                {/* Nút Gọi DELETE /api/srs/attempts/{id} */}
                <button
                  onClick={handleCancelQuiz}
                  disabled={isCancelling}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition cursor-pointer shadow-xs"
                  title="Thoát bài thi giữa chừng, gọi DELETE /api/srs/attempts/{id} để giải phóng khóa InProgress"
                >
                  {isCancelling ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Ban className="w-3.5 h-3.5" />
                  )}
                  <span>Hủy bài thi (Cancel)</span>
                </button>
              </div>
            </div>

            {/* Danh sách các câu hỏi trắc nghiệm hoặc Empty State */}
            {quizAttempt.questions.length === 0 ? (
              <div className="py-8 text-center text-xs text-stone-500 space-y-2">
                <AlertCircle className="w-6 h-6 text-amber-500 mx-auto" />
                <p className="font-semibold text-stone-700">Không có câu hỏi nào được sinh ra từ các thẻ này.</p>
                <p>Hãy thử chuyển sang chế độ 'Practice' hoặc chọn các thẻ từ vựng khác.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {quizAttempt.questions.map((q, idx) => {
                  const qId = q.itemId || `q-${idx}`;
                  return (
                    <div
                      key={qId}
                      className="p-5 rounded-xl border border-stone-200/80 bg-stone-50/40 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold text-[#5B8267] uppercase tracking-wider">
                          Câu {q.sequence || idx + 1} ({q.questionType})
                        </span>
                        <span className="text-[10px] font-mono text-stone-400">
                          ID: {qId.slice(0, 8)}...
                        </span>
                      </div>

                      {/* Đề bài Question */}
                      <h4 className="text-base font-bold text-stone-900 leading-relaxed">
                        {q.question}
                      </h4>

                      {/* 4 Lựa chọn A, B, C, D */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                        {q.choices.map((choice) => {
                          const isSelected = selectedAnswers[qId] === choice.id;
                          return (
                            <button
                              key={choice.id}
                              onClick={() => handleSelectChoice(qId, choice.id)}
                              className={`flex items-center gap-3 p-3 rounded-xl border text-left text-xs font-medium transition cursor-pointer ${
                                isSelected
                                  ? "bg-[#5B8267] text-white border-[#5B8267] shadow-sm font-bold"
                                  : "bg-white hover:bg-stone-50 border-stone-200 text-stone-800"
                              }`}
                            >
                              <span
                                className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                                  isSelected
                                    ? "bg-white/20 text-white"
                                    : "bg-stone-100 text-stone-600"
                                }`}
                              >
                                {choice.id}
                              </span>
                              <span className="leading-snug">{choice.text}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ======================================================== */}
            {/* KHU VỰC THỬ NGHIỆM API SỐ 3: NỘP BÀI CHẤM ĐIỂM (SUBMIT) */}
            {/* ======================================================== */}
            <div className="pt-4 border-t border-stone-200/80 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                    <Award className="w-4 h-4 text-[#5B8267]" />
                    <span>Nộp bài thi & Chấm điểm (PATCH /api/srs/attempts/{`{id}`}/submit)</span>
                  </h4>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Đã chọn {Object.keys(selectedAnswers).length}/{quizAttempt.questions.length} câu trả lời.
                  </p>
                </div>

                {/* HÀNG NÚT TEST NỘP BÀI */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* Nút 1: Nộp bài chuẩn */}
                  <button
                    onClick={() => handleSubmitQuiz("normal")}
                    disabled={isSubmitting}
                    className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-emerald-600 to-[#5B8267] hover:from-emerald-500 hover:to-[#4a6b54] text-white font-bold text-xs rounded-xl shadow-md transition disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Award className="w-3.5 h-3.5" />
                    )}
                    <span>1. Nộp bài chấm điểm (PATCH /submit)</span>
                  </button>

                  {/* Nút 2: Test Lỗi 400 */}
                  <button
                    onClick={() => handleSubmitQuiz("test_error_empty_answers")}
                    disabled={isSubmitting}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-lg shadow-sm transition disabled:opacity-50"
                    title="Gọi PATCH /submit khi chưa lưu đáp án nào"
                  >
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>2. Test Submit khi chưa lưu details</span>
                  </button>

                  {/* Nút 3: Test Lỗi 404 (attemptId ma) */}
                  <button
                    onClick={() => handleSubmitQuiz("test_error_fake_id")}
                    disabled={isSubmitting}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg shadow-sm transition disabled:opacity-50"
                    title="Gửi attemptId ma để ép Backend trả 404"
                  >
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>3. Test Lỗi 404 (attemptId ma)</span>
                  </button>

                  {/* Nút 4: Xem lại kết quả cũ (GET /result) */}
                  <button
                    onClick={handleGetQuizResult}
                    disabled={isSubmitting}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-700 hover:bg-stone-800 text-white font-bold text-xs rounded-lg shadow-sm transition disabled:opacity-50"
                    title="Gọi GET /result để lấy lại kết quả"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSubmitting ? "animate-spin" : ""}`} />
                    <span>4. Gọi GET /result</span>
                  </button>
                </div>
              </div>

              {/* Lỗi khi Nộp bài */}
              {submitErrorMessage && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 space-y-2 text-xs">
                  <div className="flex items-center gap-2 font-bold text-red-800">
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                    <span>Nộp bài thất bại (HTTP {statusCode})</span>
                  </div>
                  <p className="leading-relaxed font-medium">{submitErrorMessage}</p>
                </div>
              )}
            </div>

            {/* ======================================================== */}
            {/* BẢNG ĐIỂM TỔNG KẾT VÀ FEEDBACK TỪ BACKEND AI */}
            {/* ======================================================== */}
            {quizResult && (
              <div className="p-6 rounded-2xl bg-gradient-to-br from-emerald-50/80 via-white to-stone-50 border-2 border-emerald-300 shadow-lg space-y-6 animate-in fade-in duration-300">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-emerald-100">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-950/20">
                      <Trophy className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
                        Bảng Điểm Tổng Kết (Completed)
                      </div>
                      <h3 className="text-2xl font-black text-stone-900">
                        {quizResult.score} / 100 Điểm
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    <div className="px-3 py-1.5 rounded-xl bg-white border border-stone-200 shadow-sm text-center">
                      <span className="text-stone-400 block font-medium">Đúng</span>
                      <span className="text-emerald-700 font-bold text-sm">
                        {quizResult.correctItems ?? 0} / {quizResult.totalItems ?? 0} câu
                      </span>
                    </div>

                    <div className="px-3 py-1.5 rounded-xl bg-white border border-stone-200 shadow-sm text-center">
                      <span className="text-stone-400 block font-medium">Thời gian nộp</span>
                      <span className="text-stone-700 font-bold text-sm">
                        {quizResult.completedAt
                          ? new Date(quizResult.completedAt).toLocaleTimeString("vi-VN")
                          : "--"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Kết quả chi tiết từng câu */}
                <div className="space-y-4">
                  <h4 className="text-xs font-black uppercase tracking-wider text-stone-500">
                    Chi tiết từng câu và phản hồi của AI:
                  </h4>

                  {(quizResult.answers || []).map((res, idx) => {
                    const resId = res.itemId || `res-${idx}`;
                    return (
                      <div
                        key={resId}
                        className={`p-4 rounded-xl border transition space-y-2.5 ${
                          res.isCorrect
                            ? "bg-emerald-50/40 border-emerald-200"
                            : "bg-rose-50/40 border-rose-200"
                        }`}
                      >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-stone-800">
                          Câu {res.sequence || idx + 1}: {res.question}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            res.isCorrect
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {res.isCorrect ? (
                            <>
                              <Check className="w-3.5 h-3.5" /> Đúng
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5" /> Sai
                            </>
                          )}
                        </span>
                      </div>

                      {/* Đáp án đã chọn vs Đáp án đúng */}
                      <div className="flex flex-wrap items-center gap-4 text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="text-stone-400 font-medium">Bạn chọn:</span>
                          <span
                            className={`font-bold px-2 py-0.5 rounded text-[11px] ${
                              res.isCorrect
                                ? "bg-emerald-200/60 text-emerald-900"
                                : "bg-rose-200/60 text-rose-900"
                            }`}
                          >
                            Đáp án {res.selectedAnswer}
                          </span>
                        </div>

                        {!res.isCorrect && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-stone-400 font-medium">Đáp án đúng:</span>
                            <span className="font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[11px]">
                              Đáp án {res.correctAnswer}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Lời giải thích và feedback của AI */}
                      <div className="p-3 rounded-lg bg-white/80 border border-stone-200/60 text-xs text-stone-700 leading-relaxed">
                        <span className="font-bold text-[#5B8267] block mb-0.5">
                          💡 Giải thích từ AI:
                        </span>
                        {res.feedback || res.explanation || "Không có lời giải thích bổ sung."}
                      </div>
                    </div>
                  );
                })}
                </div>

                {/* ======================================================== */}
                {/* KHU VỰC THỬ NGHIỆM API SỐ 4: RETRY BÀI THI (POST /quizzes/{quizId}/retry) */}
                {/* ======================================================== */}
                <div className="pt-4 border-t border-emerald-200/80 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h5 className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                      <RefreshCw className="w-3.5 h-3.5 text-[#5B8267]" />
                      <span>API Số 4: Làm lại toàn bộ Quiz (POST /api/srs/quizzes/&#123;quizId&#125;/retry)</span>
                    </h5>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      Tạo một lượt thi mới giữ nguyên bộ đề gốc từ quizId (không nhận retryMode).
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => handleRetryQuiz(false)}
                      disabled={isRetrying}
                      className="flex items-center gap-1.5 px-4 py-2 bg-[#5B8267] hover:bg-[#4A6B54] text-white font-bold text-xs rounded-xl shadow-md transition disabled:opacity-50"
                      title="Làm lại bài thi với attemptId hợp lệ hiện tại"
                    >
                      {isRetrying ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5" />
                      )}
                      <span>1. Làm lại bài thi (POST /retry)</span>
                    </button>

                    <button
                      onClick={() => handleRetryQuiz(true)}
                      disabled={isRetrying}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg shadow-sm transition disabled:opacity-50"
                      title="Gửi attemptId ma 00000000-0000-0000-0000-000000000000 để ép Backend trả 404"
                    >
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>2. Test Lỗi 404 (ID ma)</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* BẢNG KIỂM THỬ TRỰC QUAN CÁC TRẠNG THÁI VÀ MÃ LỖI SRS (STEP 1 TESTING PANEL) */}
        <div className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-stone-100">
            <Sparkles className="w-5 h-5 text-[#5B8267]" />
            <h3 className="font-bold text-stone-900 text-sm">
              Kiểm thử Toast thông báo hiển thị cho các Trạng thái & Mã lỗi SRS
            </h3>
          </div>
          <p className="text-xs text-stone-500 leading-relaxed">
            Bấm các nút dưới đây để kích hoạt kiểm thử hiển thị Toast tiếng Việt tương ứng với các mã lỗi backend mới nhất:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => testSimulateError("QUIZ_ATTEMPT.ACTIVE_ATTEMPT_EXISTS")}
              className="flex items-start gap-2.5 p-3 rounded-xl border border-amber-200 bg-amber-50/50 hover:bg-amber-100/60 text-left transition cursor-pointer"
            >
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-amber-900">409 ACTIVE_ATTEMPT_EXISTS</div>
                <div className="text-[11px] text-amber-700">Đang có bài dở dang trong 60 phút</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => testSimulateError("QUIZ_ATTEMPT.EXPIRED")}
              className="flex items-start gap-2.5 p-3 rounded-xl border border-rose-200 bg-rose-50/50 hover:bg-rose-100/60 text-left transition cursor-pointer"
            >
              <Clock className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-rose-900">400 QUIZ_ATTEMPT.EXPIRED</div>
                <div className="text-[11px] text-rose-700">Hết hạn làm bài 60 phút (Expired)</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => testSimulateError("SAVED_ITEM.DUPLICATE_MEANING")}
              className="flex items-start gap-2.5 p-3 rounded-xl border border-sky-200 bg-sky-50/50 hover:bg-sky-100/60 text-left transition cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-sky-900">409 SAVED_ITEM.DUPLICATE_MEANING</div>
                <div className="text-[11px] text-sky-700">Nghĩa từ vựng đã có trong Sổ tay</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => testSimulateError("SAVED_ITEM.NOT_FOUND")}
              className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-left transition cursor-pointer"
            >
              <AlertCircle className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-slate-900">404 SAVED_ITEM.NOT_FOUND</div>
                <div className="text-[11px] text-slate-600">Không tìm thấy thẻ trong sổ tay</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => testSimulateError("FLASHCARD_SESSION.ACTIVE_SESSION_EXISTS")}
              className="flex items-start gap-2.5 p-3 rounded-xl border border-amber-200 bg-amber-50/50 hover:bg-amber-100/60 text-left transition cursor-pointer"
            >
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-amber-900">409 FLASHCARD_SESSION.ACTIVE</div>
                <div className="text-[11px] text-amber-700">Đang có phiên Flashcard dở dang</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => testSimulateError("FLASHCARD_SESSION.EXPIRED")}
              className="flex items-start gap-2.5 p-3 rounded-xl border border-rose-200 bg-rose-50/50 hover:bg-rose-100/60 text-left transition cursor-pointer"
            >
              <Clock className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-rose-900">400 FLASHCARD_SESSION.EXPIRED</div>
                <div className="text-[11px] text-rose-700">Phiên Flashcard quá hạn 60 phút</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => testSimulateError("FLASHCARD_SESSION.INCOMPLETE_RATINGS")}
              className="flex items-start gap-2.5 p-3 rounded-xl border border-orange-200 bg-orange-50/50 hover:bg-orange-100/60 text-left transition cursor-pointer"
            >
              <AlertCircle className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-orange-900">400 INCOMPLETE_RATINGS</div>
                <div className="text-[11px] text-orange-700">Chưa đánh giá đủ 100% thẻ trong phiên</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => testSimulateError("BANK_QUESTION.CHOICE_NOT_FOUND")}
              className="flex items-start gap-2.5 p-3 rounded-xl border border-purple-200 bg-purple-50/50 hover:bg-purple-100/60 text-left transition cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-purple-900">400 CHOICE_NOT_FOUND</div>
                <div className="text-[11px] text-purple-700">Không tìm thấy Choice ID ngân hàng đề</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => testSimulateError("BANK_QUESTION.INVALID_DIFFICULTY")}
              className="flex items-start gap-2.5 p-3 rounded-xl border border-indigo-200 bg-indigo-50/50 hover:bg-indigo-100/60 text-left transition cursor-pointer"
            >
              <Layers className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-indigo-900">400 INVALID_DIFFICULTY</div>
                <div className="text-[11px] text-indigo-700">Độ khó không hợp lệ (Easy/Medium/Hard)</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                toast.success("Đã hủy bài thi thành công! (Trạng thái: Canceled, giải phóng khóa InProgress)", {
                  duration: 4000,
                  icon: "🚫",
                });
              }}
              className="flex items-start gap-2.5 p-3 rounded-xl border border-[#5B8267]/30 bg-[#5B8267]/5 hover:bg-[#5B8267]/10 text-left transition cursor-pointer"
            >
              <Ban className="w-4 h-4 text-[#5B8267] shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-[#5B8267]">Thành công: Cancel Session/Quiz</div>
                <div className="text-[11px] text-stone-600">Hủy phiên dở dang, giải phóng khóa</div>
              </div>
            </button>
          </div>
        </div>

        {/* BẢNG KIỂM CHỨNG TOÁN HỌC ENGINE SUPERMEMO-2 (5 ĐIỀU KIỆN BIÊN BẮT BUỘC) */}
        <div className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-stone-100">
            <div className="flex items-center gap-2">
              <BrainCircuit className="w-5 h-5 text-[#5B8267]" />
              <h3 className="font-bold text-stone-900 text-sm">
                Kiểm chứng Thuật toán SuperMemo-2 (SM-2 Pure Engine — 5 Unit Tests)
              </h3>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
              {runSm2UnitTests().allPassed ? "PASS 5/5 (100%)" : "CHECK"}
            </span>
          </div>

          <div className="space-y-2">
            {runSm2UnitTests().results.map((tc) => (
              <div
                key={tc.id}
                className="p-3 rounded-xl border border-emerald-200/80 bg-emerald-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2 font-bold text-stone-800">
                  <CheckCircle2 className="w-4 h-4 text-[#5B8267] shrink-0" />
                  <span>{tc.name}</span>
                </div>
                <span className="font-mono text-[11px] text-[#5B8267] font-semibold bg-white px-2.5 py-1 rounded-lg border border-emerald-200/70">
                  {tc.details}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Khung soi dữ liệu JSON thô (Raw JSON Inspector) */}
        {rawResponse && (
          <details className="bg-stone-900 text-stone-200 rounded-2xl p-4 text-xs font-mono border border-stone-800">
            <summary className="cursor-pointer font-bold flex items-center gap-2 select-none text-stone-400 hover:text-stone-200">
              <Terminal className="w-4 h-4 text-[#5B8267]" />
              Xem dữ liệu JSON gốc trả về từ Backend (Bấm để mở)
            </summary>
            <pre className="mt-3 p-3 bg-stone-950 rounded-lg overflow-x-auto text-[11px] text-emerald-400 max-h-60 overflow-y-auto">
              {JSON.stringify(rawResponse, null, 2)}
            </pre>
          </details>
        )}
      </div>
    </div>
  );
}
