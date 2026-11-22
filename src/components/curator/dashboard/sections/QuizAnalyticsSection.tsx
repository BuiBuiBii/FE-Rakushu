"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  HelpCircle,
  Search,
  ArrowUpRight,
  Inbox,
  BarChart3,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { CuratorQuestionsQualityAnalytics } from "@/types/curator-dashboard";
import { BankQuestionDto } from "@/types/srs-api";
import { cn } from "@/lib/utils";

interface QuizAnalyticsSectionProps {
  analytics: CuratorQuestionsQualityAnalytics;
  questions: BankQuestionDto[];
}

const QUESTION_TYPE_LABELS: Record<string, string> = {
  WORD_TO_MEANING: "Từ vựng → Nghĩa",
  KANJI_TO_READING: "Hán tự → Cách đọc",
  READING_TO_KANJI: "Cách đọc → Hán tự",
  TYPE_READING: "Gõ cách phát âm",
  TEXT_CLOZE: "Điền từ vào câu",
  VIDEO_CLOZE: "Điền từ qua video",
  AUDIO_DICTATION: "Nghe chính tả",
};

function getQuestionTypeLabel(code?: string | null): string {
  if (!code) return "Trắc nghiệm";
  const upper = code.toUpperCase();
  return QUESTION_TYPE_LABELS[upper] || code;
}

export function QuizAnalyticsSection({
  analytics,
  questions,
}: QuizAnalyticsSectionProps) {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const pageSize = 5;

  const filteredQuestions = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return questions;
    return questions.filter((question) => {
      const typeCode = question.questionTypeCode || (question as any).questionType || "";
      const typeLabel = getQuestionTypeLabel(typeCode);
      return (
        (question.question || question.expression || (question as any).title)?.toLowerCase().includes(q) ||
        typeCode.toLowerCase().includes(q) ||
        typeLabel.toLowerCase().includes(q)
      );
    });
  }, [questions, searchQuery]);

  const totalPages = Math.ceil(filteredQuestions.length / pageSize) || 1;
  const paginatedQuestions = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredQuestions.slice(start, start + pageSize);
  }, [filteredQuestions, page, pageSize]);

  return (
    <div className="space-y-2.5">
      {/* ── Tiêu đề Phần 3: Ngân hàng Câu hỏi SRS & Thẩm định AI sinh đề ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-0.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold shrink-0">
            <HelpCircle className="w-4.5 h-4.5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              Ngân hàng Câu hỏi SRS & Thẩm định AI sinh đề
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Kiểm định các câu hỏi trắc nghiệm do AI trích xuất tự động trước khi đưa vào ôn tập SRS
            </p>
          </div>
        </div>

        <Link
          href="/curator/question-bank"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold transition-all shadow-2xs self-start sm:self-auto cursor-pointer"
        >
          <span>Mở Ngân hàng câu hỏi</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* ── 2 THẺ TÁCH RỜI: TRÁI 60% (lg:col-span-6) + PHẢI 40% (lg:col-span-4) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-3.5 sm:gap-4 items-stretch">
        {/* ========================================================================= */}
        {/* THẺ TRÁI (TỶ LỆ 6/10 = 60%): BẢNG TỔNG QUAN NGÂN HÀNG CÂU HỎI (GỌN GÀNG) */}
        {/* ========================================================================= */}
        <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            {/* Header Thẻ Trái */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#5B8267] dark:text-emerald-400 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Tổng quan ngân hàng câu hỏi
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {analytics.isMockData && (
                  <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/80 px-2 py-0.5 rounded-full">
                    Dữ liệu mẫu test
                  </span>
                )}
                <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full">
                  Tổng: {analytics.totalQuestions} câu hỏi
                </span>
              </div>
            </div>

            {/* 1. Hai trạng thái câu hỏi trực quan gọn gàng */}
            <div className="grid grid-cols-2 gap-2.5 text-center">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Đã xuất bản</span>
                <span className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400 block my-1">
                  {analytics.publishedCount}
                </span>
                <span className="text-[11px] text-slate-400">sẵn sàng ôn tập</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Chờ thẩm định</span>
                <span className="text-2xl font-black font-mono text-amber-600 dark:text-amber-400 block my-1">
                  {analytics.draftCount}
                </span>
                <span className="text-[11px] text-slate-400">AI sinh cần duyệt</span>
              </div>
            </div>

            {/* 2. Tỷ lệ câu hỏi đã phát hành */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Tỷ lệ câu hỏi đã phát hành
                </span>
              </div>
              <span className="text-base font-black font-mono text-emerald-600 dark:text-emerald-400">
                {analytics.publishedPercentage}%
              </span>
            </div>

            {/* 3. Chú thích quy trình thẩm định */}
            <div className="p-3 rounded-xl bg-slate-50/60 dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-800/50 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Các câu hỏi do mô hình AI trích xuất tự động từ video cần Curator xác nhận tính chính xác của đáp án, ngữ cảnh và giải nghĩa trước khi học viên làm bài ôn tập SRS.
            </div>
          </div>

          {/* Footer Thẻ Trái */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500">
            <span>Tồn đọng cần thẩm định hôm nay:</span>
            <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
              {analytics.draftCount} câu hỏi nháp
            </span>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* THẺ PHẢI (TỶ LỆ 4/10 = 40%): DỮ LIỆU THỰC TẾ CHỨNG MINH                  */}
        {/* ========================================================================= */}
        <section className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            {/* Header Thẻ Phải */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#5B8267] dark:text-emerald-400 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Dữ liệu thực tế chứng minh
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                {filteredQuestions.length} bản ghi
              </span>
            </div>

            {/* Ô tìm kiếm */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Tìm kiếm nội dung câu hỏi, dạng bài..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] transition-colors"
              />
            </div>

            {/* Danh sách câu hỏi dạng thẻ con compact */}
            {filteredQuestions.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-center p-3">
                <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-2">
                  <Inbox className="w-4.5 h-4.5" />
                </div>
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                  Không có câu hỏi nháp nào
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {searchQuery
                    ? `Không tìm thấy câu hỏi nào khớp với "${searchQuery}".`
                    : "Tất cả câu hỏi trong ngân hàng đã được kiểm duyệt hoàn tất."}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {paginatedQuestions.map((q) => (
                  <div
                    key={q.id}
                    className="rounded-xl border p-2.5 transition-all text-xs flex flex-col justify-between gap-1.5 bg-amber-50/20 dark:bg-amber-950/15 border-amber-200/70 dark:border-amber-900/40"
                  >
                    {/* Dòng 1: Nội dung câu hỏi + Nút thẩm định */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400 border border-amber-200/70 shrink-0">
                          Nháp
                        </span>
                        <span className="font-bold text-slate-800 dark:text-slate-200 text-xs truncate">
                          {q.question || q.expression || "Câu hỏi không có tiêu đề"}
                        </span>
                      </div>

                      <Link
                        href={q.id ? `/curator/question-bank/${q.id}` : "/curator/question-bank"}
                        className="inline-flex items-center gap-1 text-[#5B8267] dark:text-[#7da78c] hover:underline font-bold text-[11px] shrink-0"
                      >
                        <span>Thẩm định</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </Link>
                    </div>

                    {/* Dòng 2: Dạng câu hỏi */}
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="px-1.5 py-0.2 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        Dạng bài: {getQuestionTypeLabel(q.questionTypeCode || (q as any).questionType)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Phân trang Thẻ Phải */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80">
              <span className="text-[11px] text-slate-400">
                Trang {page} / {totalPages}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  Trước
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  Sau
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
