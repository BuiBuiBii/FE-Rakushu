"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import axios from "axios";
import { srsApi } from "@/api/srs.api";
import { SrsCardDto, QuizAttemptDto } from "@/types/srs-api";
import { getAccessToken, API_BASE_URL } from "@/api/axios-client";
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
} from "lucide-react";

type EndpointMode = "due" | "active";

export default function SrsApiInteractivePlaygroundPage() {
  const [mode, setMode] = useState<EndpointMode>("due");
  const [cards, setCards] = useState<SrsCardDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusCode, setStatusCode] = useState<number | null>(null);
  const [responseTimeMs, setResponseTimeMs] = useState<number | null>(null);
  const [rawResponse, setRawResponse] = useState<any>(null);
  const [hasToken, setHasToken] = useState<boolean>(true);

  // States cho API Số 2: Tạo Quiz (createQuizAttempt)
  const [quizAttempt, setQuizAttempt] = useState<QuizAttemptDto | null>(null);
  const [isCreatingQuiz, setIsCreatingQuiz] = useState<boolean>(false);
  const [quizErrorMessage, setQuizErrorMessage] = useState<string | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});

  // 1. Kiểm tra Token
  useEffect(() => {
    const token = getAccessToken();
    setHasToken(Boolean(token));
  }, []);

  // 2. Gọi API Số 1: Lấy danh sách thẻ
  const executeApiCall = useCallback(async (selectedMode: EndpointMode) => {
    setIsLoading(true);
    setErrorMessage(null);
    setStatusCode(null);
    setResponseTimeMs(null);
    setQuizAttempt(null);
    setSelectedAnswers({});

    const startTime = performance.now();

    try {
      let data: SrsCardDto[];
      if (selectedMode === "due") {
        data = await srsApi.getDueCards();
      } else {
        data = await srsApi.getActiveCards();
      }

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

      if (status === 401) {
        setErrorMessage(
          "Lỗi 401 (Chưa xác thực): Bạn chưa đăng nhập hoặc Token đã hết hạn."
        );
      } else if (status === 503) {
        setErrorMessage(
          "Lỗi 503 (Dịch vụ không khả dụng): Máy chủ Backend đang bị tắt hoặc quá tải."
        );
      } else if (err?.code === "ERR_NETWORK" || !err?.response) {
        setErrorMessage(
          "Lỗi kết nối mạng: Không thể kết nối tới Backend (Kiểm tra lại Docker localhost:8080)."
        );
      } else {
        setErrorMessage(
          err?.response?.data?.message || err?.message || "Đã xảy ra lỗi không xác định."
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    executeApiCall(mode);
  }, [mode, executeApiCall]);

  // 3. Gọi API Số 2: Tạo đề thi Quiz trắc nghiệm (POST /api/srs/quiz-attempts)
  type QuizScenario = "normal" | "practice" | "test_error_400" | "test_error_404" | "test_error_401";

  const handleCreateQuiz = async (scenario: QuizScenario = "normal") => {
    setIsCreatingQuiz(true);
    setQuizErrorMessage(null);
    setQuizAttempt(null);

    const startTime = performance.now();

    try {
      let targetCardIds: string[] = cards.map((c) => c.cardId);
      let targetMode: string = mode === "due" ? "SrsReview" : "Practice";

      // Kịch bản test:
      if (scenario === "practice") {
        targetMode = "Practice";
      } else if (scenario === "test_error_400") {
        // Cố tình gửi mảng rỗng để test lỗi 400 Bad Request
        targetCardIds = [];
      } else if (scenario === "test_error_404") {
        // Cố tình gửi ID ma không tồn tại để test lỗi 404 Not Found
        targetCardIds = ["00000000-0000-0000-0000-000000000000"];
      }

      // Đóng gói chiếc túi payload:
      const payload = {
        cardIds: targetCardIds,
        attemptMode: targetMode,
        questionFormat: "MC",
      };

      let attempt: QuizAttemptDto;

      if (scenario === "test_error_401") {
        // Cố tình gửi token giả mạo để ép Backend trả lỗi 401 Unauthorized
        const res = await axios.post<QuizAttemptDto>(
          `${API_BASE_URL}/api/srs/quiz-attempts`,
          payload,
          {
            headers: {
              Authorization: "Bearer invalid_expired_token_for_testing_401",
            },
          }
        );
        attempt = res.data;
      } else {
        // Gửi túi payload bình thường qua srsApi:
        attempt = await srsApi.createQuizAttempt(payload);
      }

      const endTime = performance.now();
      setResponseTimeMs(Math.round(endTime - startTime));
      setStatusCode(200);
      setQuizAttempt(attempt);
      setRawResponse(attempt);
    } catch (err: any) {
      const endTime = performance.now();
      setResponseTimeMs(Math.round(endTime - startTime));
      const status = err?.response?.status;
      setStatusCode(status || 0);
      setRawResponse(err?.response?.data || { error: err.message });

      // ========================================================
      // BẮT CHI TIẾT TỪNG LOẠI LỖI KHI TẠO ĐỀ THI QUIZ
      // ========================================================
      if (status === 400) {
        setQuizErrorMessage(
          "Lỗi 400 (Dữ liệu không hợp lệ): Danh sách thẻ trống hoặc định dạng câu hỏi không đúng chuẩn."
        );
      } else if (status === 401) {
        setQuizErrorMessage(
          "Lỗi 401 (Chưa xác thực): Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để nhận Token mới."
        );
      } else if (status === 404) {
        setQuizErrorMessage(
          "Lỗi 404 (Không hợp lệ): Thẻ không tồn tại, hoặc ở chế độ 'SrsReview' bạn chỉ được gửi các thẻ ĐÃ ĐẾN HẠN ôn tập."
        );
      } else if (status === 500 || status === 504) {
        setQuizErrorMessage(
          "Lỗi 500/504 (AI Timeout): Máy chủ AI chế câu hỏi bị quá tải hoặc phản hồi chậm. Vui lòng thử lại!"
        );
      } else if (err?.code === "ERR_NETWORK" || !err?.response) {
        setQuizErrorMessage(
          "Lỗi kết nối mạng: Không thể kết nối tới máy chủ Backend (Docker localhost:8080)."
        );
      } else {
        setQuizErrorMessage(
          err?.response?.data?.message ||
            err?.message ||
            "Đã có lỗi không xác định xảy ra khi Backend tạo đề thi."
        );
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

  return (
    <div className="min-h-screen bg-[#FDFBF7] p-4 sm:p-8 text-[#2D3436]">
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
                Thử nghiệm API Bước 2: Tạo Quiz (<code>POST /api/srs/quiz-attempts</code>)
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

          {/* Controls */}
          <div className="mt-6 pt-4 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex p-1 bg-stone-100 rounded-xl">
              <button
                onClick={() => setMode("due")}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition ${
                  mode === "due"
                    ? "bg-white text-[#5B8267] shadow-sm"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                <BookOpen className="w-4 h-4" />
                GET /api/srs/cards/due (Đến hạn)
              </button>
              <button
                onClick={() => setMode("active")}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition ${
                  mode === "active"
                    ? "bg-white text-[#5B8267] shadow-sm"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                <Layers className="w-4 h-4" />
                GET /api/srs/cards/active (Tất cả)
              </button>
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
                onClick={() => executeApiCall(mode)}
                disabled={isLoading || isCreatingQuiz}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#5B8267] hover:bg-[#4A6B54] text-white rounded-lg text-xs font-semibold transition disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
                Lấy lại thẻ
              </button>
            </div>
          </div>
        </div>

        {/* Status Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-white p-3 rounded-xl border border-stone-200/80 shadow-sm">
            <span className="text-stone-400 block font-medium">HTTP Status</span>
            <span
              className={`text-base font-bold mt-0.5 inline-block ${
                statusCode === 200
                  ? "text-emerald-600"
                  : statusCode === null
                  ? "text-stone-400"
                  : "text-red-600"
              }`}
            >
              {statusCode ? `${statusCode} ${statusCode === 200 ? "OK" : "Error"}` : "Chưa gọi"}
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

              {/* Nút 2: Test Practice Mode */}
              <button
                onClick={() => handleCreateQuiz("practice")}
                disabled={isCreatingQuiz || cards.length === 0}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg shadow-sm transition disabled:opacity-50"
                title="Tạo Quiz với attemptMode = Practice"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>2. Test Practice Mode</span>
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
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 space-y-2">
              <div className="flex items-center gap-2 font-bold text-xs text-red-800">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>Không thể tạo đề thi (HTTP {statusCode})</span>
              </div>
              <p className="text-xs text-red-600 font-medium leading-relaxed">
                {quizErrorMessage}
              </p>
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
                  key={card.cardId}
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
                  Mã bài thi (attemptId): {quizAttempt.attemptId}
                </p>
              </div>

              <span className="px-3 py-1 rounded-lg text-xs font-bold bg-stone-100 text-stone-700">
                Chế độ: {quizAttempt.attemptMode}
              </span>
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
                {quizAttempt.questions.map((q, idx) => (
                  <div
                    key={q.itemId}
                    className="p-5 rounded-xl border border-stone-200/80 bg-stone-50/40 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold text-[#5B8267] uppercase tracking-wider">
                        Câu {q.position || idx + 1} ({q.questionType})
                      </span>
                      <span className="text-[10px] font-mono text-stone-400">
                        itemId: {q.itemId.slice(0, 8)}...
                      </span>
                    </div>

                    {/* Đề bài Prompt */}
                    <h4 className="text-base font-bold text-stone-900 leading-relaxed">
                      {q.prompt}
                    </h4>
                    {q.reading && (
                      <p className="text-xs text-stone-500 font-medium">
                        Cách đọc: 「{q.reading}」
                      </p>
                    )}

                    {/* 4 Lựa chọn A, B, C, D */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                      {q.choices.map((choice) => {
                        const isSelected = selectedAnswers[q.itemId] === choice.id;
                        return (
                          <button
                            key={choice.id}
                            onClick={() => handleSelectChoice(q.itemId, choice.id)}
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
                ))}
              </div>
            )}

            {/* Thông báo sẵn sàng cho bước tiếp theo: NỘP BÀI (SUBMIT) */}
            <div className="p-4 rounded-xl bg-[#5B8267]/10 border border-[#5B8267]/20 flex items-center justify-between gap-3 text-xs text-[#5B8267]">
              <div>
                <p className="font-bold">Đã chọn xong đáp án?</p>
                <p className="text-stone-600 mt-0.5">
                  Bước tiếp theo sẽ là thu thập các đáp án này và gửi lên API Số 3: <code>POST /api/srs/quiz-attempts/{`{attemptId}`}/submit</code>.
                </p>
              </div>
            </div>
          </div>
        )}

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
