"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { srsApi } from "@/api/srs.api";
import { SrsCardDto } from "@/types/srs-api";
import { getAccessToken } from "@/api/axios-client";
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
} from "lucide-react";

type EndpointMode = "due" | "active";

export default function SrsApiStep1DemoPage() {
  const [mode, setMode] = useState<EndpointMode>("due");
  const [cards, setCards] = useState<SrsCardDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusCode, setStatusCode] = useState<number | null>(null);
  const [responseTimeMs, setResponseTimeMs] = useState<number | null>(null);
  const [rawResponse, setRawResponse] = useState<any>(null);
  const [hasToken, setHasToken] = useState<boolean>(true);

  // 1. Kiểm tra xem trong máy đã có Token đăng nhập hay chưa
  useEffect(() => {
    const token = getAccessToken();
    setHasToken(Boolean(token));
  }, []);

  // 2. Hàm thực thi gọi API và bắt trọn mọi tình huống lỗi (Handle Error)
  const executeApiCall = useCallback(async (selectedMode: EndpointMode) => {
    setIsLoading(true);
    setErrorMessage(null);
    setStatusCode(null);
    setResponseTimeMs(null);
    setRawResponse(null);

    const startTime = performance.now();

    try {
      let data: SrsCardDto[];
      if (selectedMode === "due") {
        // Gọi API 1: Thẻ đến hạn
        data = await srsApi.getDueCards();
      } else {
        // Gọi API 2: Toàn bộ thẻ active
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

      // ========================================================
      // XỬ LÝ TỪNG LOẠI LỖI CỤ THỂ (HANDLE ERROR)
      // ========================================================
      if (status === 401) {
        setErrorMessage(
          "Lỗi 401 (Chưa xác thực): Bạn chưa đăng nhập hoặc Token đã hết hạn. Hãy đăng nhập để lấy Token mới."
        );
      } else if (status === 404) {
        setErrorMessage(
          "Lỗi 404 (Không tìm thấy): Đường dẫn API hoặc tài nguyên thẻ SRS không tồn tại."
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

  // Tự động gọi API khi vừa tải trang hoặc khi đổi chế độ
  useEffect(() => {
    executeApiCall(mode);
  }, [mode, executeApiCall]);

  return (
    <div className="min-h-screen bg-[#FDFBF7] p-4 sm:p-8 text-[#2D3436]">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Tiêu đề & Giới thiệu */}
        <div className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-[#5B8267]/10 text-[#5B8267] mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                Kiểm thử thực tế API Bước 1
              </div>
              <h1 className="text-2xl font-bold text-stone-900">
                Thử nghiệm API Thẻ SRS ({mode === "due" ? "Cards Due" : "Cards Active"})
              </h1>
              <p className="text-sm text-stone-500 mt-1">
                Xem trực tiếp cách Frontend gọi Backend Docker, bắt lỗi và hiển thị 4 trạng thái giao diện.
              </p>
            </div>

            <Link
              href="/srs"
              className="text-xs text-[#5B8267] hover:underline flex items-center gap-1 font-medium"
            >
              Về trang SRS Hub <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Thanh công cụ chọn API & Trạng thái Token */}
          <div className="mt-6 pt-4 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
            {/* 2 Nút chuyển đổi qua lại giữa /due và /active */}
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

            {/* Trạng thái Token và nút Refresh */}
            <div className="flex items-center gap-3">
              <div
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${
                  hasToken
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-amber-50 text-amber-700 border-amber-200"
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                {hasToken ? "Đã có Bearer Token" : "Chưa có Token (Sẽ bị 401)"}
              </div>

              <button
                onClick={() => executeApiCall(mode)}
                disabled={isLoading}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#5B8267] hover:bg-[#4A6B54] text-white rounded-lg text-xs font-semibold transition disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
                Gửi lại Request
              </button>
            </div>
          </div>
        </div>

        {/* Thanh trạng thái HTTP nhận được từ Server */}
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
            <span className="text-stone-400 block font-medium">Số thẻ trả về</span>
            <span className="text-base font-bold text-[#5B8267] mt-0.5 inline-block">
              {cards.length} thẻ
            </span>
          </div>

          <div className="bg-white p-3 rounded-xl border border-stone-200/80 shadow-sm">
            <span className="text-stone-400 block font-medium">Trạng thái giao diện</span>
            <span className="text-base font-bold text-stone-700 mt-0.5 inline-block">
              {isLoading
                ? "Đang tải (Loading)"
                : errorMessage
                ? "Báo lỗi (Error)"
                : cards.length === 0
                ? "Trống (Empty)"
                : "Thành công (Success)"}
            </span>
          </div>
        </div>

        {/* ======================================================== */}
        {/* KHU VỰC HIỂN THỊ 4 TRẠNG THÁI GIAO DIỆN (UI STATES) */}
        {/* ======================================================== */}
        <div className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm min-h-[260px] flex flex-col justify-center">

          {/* 1. TRẠNG THÁI LOADING */}
          {isLoading && (
            <div className="py-12 flex flex-col items-center justify-center text-stone-500 space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-[#5B8267]" />
              <p className="text-sm font-medium">Đang gửi request tới {mode === "due" ? "/cards/due" : "/cards/active"}...</p>
              <p className="text-xs text-stone-400">Đợi máy chủ Docker phản hồi dữ liệu...</p>
            </div>
          )}

          {/* 2. TRẠNG THÁI ERROR */}
          {!isLoading && errorMessage && (
            <div className="p-6 bg-red-50 border border-red-200 rounded-xl text-red-700 space-y-3 max-w-lg mx-auto w-full">
              <div className="flex items-center gap-2 font-bold text-red-800">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                <span>Gọi API thất bại (HTTP {statusCode})</span>
              </div>
              <p className="text-xs text-red-600 leading-relaxed font-medium">{errorMessage}</p>
              <div className="pt-2 flex items-center gap-3">
                <button
                  onClick={() => executeApiCall(mode)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold transition"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Thử lại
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

          {/* 3. TRẠNG THÁI EMPTY (200 OK nhưng không có thẻ nào) */}
          {!isLoading && !errorMessage && cards.length === 0 && (
            <div className="py-10 text-center space-y-3 max-w-md mx-auto">
              <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-stone-800 text-base">
                {mode === "due"
                  ? "Tuyệt vời! Không có từ nào đến hạn ôn hôm nay"
                  : "Chưa có thẻ nào trong kho từ vựng"}
              </h3>
              <p className="text-xs text-stone-500 leading-relaxed">
                {mode === "due"
                  ? "Bạn đã hoàn thành hết mục tiêu ôn tập của ngày hôm nay rồi. Hãy chọn tab 'GET /api/srs/cards/active' để xem toàn bộ từ đã lưu."
                  : "Tài khoản của bạn chưa lưu từ vựng nào từ video vào hệ thống SRS."}
              </p>
            </div>
          )}

          {/* 4. TRẠNG THÁI SUCCESS (Có danh sách thẻ từ vựng) */}
          {!isLoading && !errorMessage && cards.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-stone-100 text-xs text-stone-500">
                <span>Hiển thị danh sách {cards.length} thẻ từ Backend:</span>
                <span className="font-mono text-[11px]">Định dạng: SrsCardDto[]</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-1">
                {cards.map((card) => (
                  <div
                    key={card.cardId}
                    className="p-4 rounded-xl border border-stone-200/80 bg-stone-50/50 hover:bg-stone-50 hover:border-stone-300 transition space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        {/* Từ tiếng Nhật với font chuẩn */}
                        <div className="text-xl font-bold text-stone-900 leading-relaxed">
                          {card.expression}
                        </div>
                        {card.reading && (
                          <div className="text-xs text-stone-500 font-medium">
                            「{card.reading}」
                          </div>
                        )}
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/10 text-[#5B8267] border border-[#5B8267]/20 shrink-0">
                        Lặp {card.repetitions} lần
                      </span>
                    </div>

                    <p className="text-xs text-stone-700">
                      <span className="font-semibold text-stone-400">Nghĩa: </span>
                      {card.meaning}
                    </p>

                    <div className="pt-2 border-t border-stone-200/60 flex items-center justify-between text-[11px] text-stone-400">
                      <span>Cách {card.intervalDays} ngày</span>
                      <span>Hạn: {new Date(card.dueAt).toLocaleDateString("vi-VN")}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Nút sẵn sàng cho Bước tạo Quiz tiếp theo */}
              <div className="p-4 rounded-xl bg-[#5B8267]/10 border border-[#5B8267]/20 flex flex-wrap items-center justify-between gap-3 mt-4">
                <div className="text-xs text-[#5B8267]">
                  <p className="font-bold">Đã có đủ {cards.length} cardId!</p>
                  <p className="text-stone-600 mt-0.5">
                    Đây chính là dữ liệu đầu vào để gọi API tiếp theo: <code>POST /api/srs/quiz-attempts</code>.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Khung soi dữ liệu JSON thô nhận từ Backend (Raw JSON Inspector) */}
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
