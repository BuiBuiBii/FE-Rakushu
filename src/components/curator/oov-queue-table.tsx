"use client";

import React, { useState } from "react";
import {
  Check,
  X,
  SearchCode,
  Sparkles,
  Inbox,
  AlertCircle,
  RefreshCw,
  Video,
  LayoutGrid,
  Table2,
} from "lucide-react";
import { OovCandidate, JapanesePartOfSpeech } from "@/types/curator";
import { cn } from "@/lib/utils";

interface OovQueueTableProps {
  candidates: OovCandidate[];
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  onInspect: (candidate: OovCandidate) => void;
  onQuickApprove: (id: string) => void;
  onQuickReject: (id: string) => void;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

const POS_LABELS: Record<JapanesePartOfSpeech, { label: string; short: string }> = {
  i_adjective: { label: "Tính từ đuôi い", short: "Tính từ -い" },
  na_adjective: { label: "Tính từ đuôi な", short: "Tính từ -な" },
  noun: { label: "Danh từ", short: "Danh từ" },
  godan_verb: { label: "Động từ ngũ đoạn (Nhóm 1)", short: "Động từ N1" },
  ichidan_verb: { label: "Động từ nhất đoạn (Nhóm 2)", short: "Động từ N2" },
  suru_verb: { label: "Động từ nhóm 3", short: "Động từ N3" },
  adverb: { label: "Phó từ", short: "Phó từ" },
  interjection: { label: "Thán từ / Cảm thán", short: "Thán từ" },
  slang_phrase: { label: "Cụm tiếng lóng", short: "Slang" },
  other: { label: "Khác", short: "Khác" },
};

export function OovQueueTable({
  candidates,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onInspect,
  onQuickApprove,
  onQuickReject,
  isLoading = false,
  error = null,
  onRetry,
}: OovQueueTableProps) {
  // View mode switcher: "card" (Thẻ) là mặc định theo yêu cầu của bạn, "table" (Bảng) để so sánh
  const [viewMode, setViewMode] = useState<"card" | "table">("card");

  const allSelected =
    candidates.length > 0 && selectedIds.length === candidates.length;
  const someSelected =
    selectedIds.length > 0 && selectedIds.length < candidates.length;

  // Helper render status badge
  const renderStatusBadge = (status: OovCandidate["status"]) => {
    switch (status) {
      case "pending":
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/10 text-[#E8A33D] border border-[#E8A33D]/25 whitespace-nowrap">
            Chờ thẩm định
          </span>
        );
      case "in_review":
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#2E90D9]/10 text-[#2E90D9] border border-[#2E90D9]/25 whitespace-nowrap">
            Đang xem xét
          </span>
        );
      case "approved":
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7da78c] border border-[#5B8267]/20 whitespace-nowrap">
            ✓ Đã nạp từ điển
          </span>
        );
      case "rejected":
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-200/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400 whitespace-nowrap">
            ✕ Đã loại (Lỗi ASR)
          </span>
        );
    }
  };

  // Helper render confidence badge
  const renderConfidenceBadge = (score: number) => {
    const percent = Math.round(score * 100);
    if (score >= 0.85) {
      return (
        <span
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7da78c] border border-[#5B8267]/25 whitespace-nowrap"
          title={`Độ tin cậy cao: ${percent}%`}
        >
          <Sparkles className="w-2.5 h-2.5" />
          AI: {percent}%
        </span>
      );
    }
    if (score >= 0.6) {
      return (
        <span
          className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-[#E8A33D] border border-amber-500/25 whitespace-nowrap"
          title={`Độ tin cậy trung bình: ${percent}%`}
        >
          AI: {percent}%
        </span>
      );
    }
    return (
      <span
        className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-500 border border-rose-500/25 whitespace-nowrap"
        title={`Rủi ro cao lỗi ASR: ${percent}%`}
      >
        AI: {percent}%
      </span>
    );
  };

  const renderDetectionBadge = (method?: string) => {
    if (method === "MANUAL_INPUT") {
      return (
        <span
          className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#a3c4ad] border border-[#5B8267]/30 whitespace-nowrap"
          title="Nguồn: Nhập thủ công từ Curator"
        >
          Thủ công
        </span>
      );
    }
    if (method === "GINZA_NLP") {
      return (
        <span
          className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/25 whitespace-nowrap"
          title="Nguồn bóc tách: GiNZA NLP"
        >
          GiNZA NLP
        </span>
      );
    }
    return (
      <span
        className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/25 whitespace-nowrap"
        title="Nguồn bóc tách: Whisper ASR"
      >
        Whisper ASR
      </span>
    );
  };

  // 1. Error State (Theo DESIGN.md)
  if (error) {
    return (
      <div className="bg-white dark:bg-[#131c24] border border-rose-200 dark:border-rose-900/60 rounded-2xl p-10 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-500 mx-auto flex items-center justify-center">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Không thể tải hàng đợi từ vựng
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            {error || "Đã xảy ra lỗi kết nối với máy chủ AI. Vui lòng thử lại hoặc liên hệ quản trị viên."}
          </p>
        </div>
        {onRetry && (
          <button
            onClick={onRetry}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-semibold shadow-sm transition-colors min-h-[44px]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Thử tải lại</span>
          </button>
        )}
      </div>
    );
  }

  // 2. Loading Skeleton State (Theo DESIGN.md)
  if (isLoading) {
    if (viewMode === "card") {
      return (
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-2">
            <div className="w-32 h-4 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
            <div className="w-24 h-8 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-4 animate-pulse"
              >
                <div className="flex items-center justify-between">
                  <div className="w-28 h-6 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="w-16 h-5 bg-slate-200 dark:bg-slate-800 rounded-full" />
                </div>
                <div className="w-full h-4 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="w-3/4 h-3 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-16 bg-slate-100 dark:bg-slate-900 rounded-xl" />
                <div className="flex items-center justify-between pt-2">
                  <div className="w-24 h-8 bg-slate-200 dark:bg-slate-800 rounded-xl" />
                  <div className="w-16 h-8 bg-slate-200 dark:bg-slate-800 rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="w-36 h-4 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
          <div className="w-24 h-4 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {[1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className="p-4 flex items-center gap-4 animate-pulse">
              <div className="w-4 h-4 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="w-28 h-6 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="flex-1 space-y-2">
                <div className="w-1/3 h-4 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="w-2/3 h-3 bg-slate-200 dark:bg-slate-800 rounded" />
              </div>
              <div className="w-16 h-6 bg-slate-200 dark:bg-slate-800 rounded-full" />
              <div className="w-20 h-8 bg-slate-200 dark:bg-slate-800 rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 3. Empty State (Theo DESIGN.md: Icon tinh gọn + Thông báo lịch sự + Nút hành động)
  if (candidates.length === 0) {
    return (
      <div className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-12 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-[#5B8267]/10 text-[#5B8267] dark:bg-[#5B8267]/20 dark:text-[#a3c4ad] mx-auto flex items-center justify-center">
          <Inbox className="w-7 h-7" />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Hàng đợi hiện đang sạch sẽ!
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Không có từ vựng nào khớp với bộ lọc hoặc toàn bộ ứng viên OOV từ video đã được thẩm định.
          </p>
        </div>
        {onRetry && (
          <button
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 hover:bg-slate-100 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors min-h-[44px]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Làm mới danh sách</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Toolbar: Selection helper & View Mode Switcher (Thẻ vs Bảng) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              aria-label="Chọn tất cả từ vựng"
              checked={allSelected}
              ref={(input) => {
                if (input) input.indeterminate = someSelected;
              }}
              onChange={onToggleSelectAll}
              className="w-4 h-4 rounded text-[#5B8267] focus:ring-[#5B8267] cursor-pointer"
            />
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Chọn tất cả
            </span>
          </label>

          <span className="text-slate-300 dark:text-slate-700">•</span>

          <span className="text-xs text-slate-500 dark:text-slate-400">
            Hiển thị <strong>{candidates.length}</strong> ứng viên từ vựng
          </span>
        </div>

        {/* View Switcher: Thẻ (Card) vs Bảng (Table) */}
        <div className="flex items-center self-end sm:self-auto gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200/60 dark:border-slate-700/60">
          <button
            onClick={() => setViewMode("card")}
            className={cn(
              "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 min-h-[32px]",
              viewMode === "card"
                ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-[#a3c4ad] shadow-sm font-bold"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            )}
            title="Chuyển sang Chế độ Thẻ (Gọn gàng & Hiện đại)"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Dạng Thẻ</span>
          </button>

          <button
            onClick={() => setViewMode("table")}
            className={cn(
              "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 min-h-[32px]",
              viewMode === "table"
                ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-[#a3c4ad] shadow-sm font-bold"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            )}
            title="Chuyển sang Chế độ Bảng truyền thống"
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>Dạng Bảng</span>
          </button>
        </div>
      </div>

      {/* 4A. CHẾ ĐỘ THẺ (CARD VIEW) - HIỆN ĐẠI, GỌN GÀNG, ĐẸP MẮT */}
      {viewMode === "card" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {candidates.map((item) => {
            const isSelected = selectedIds.includes(item.id);
            const posInfo = POS_LABELS[item.partOfSpeech] || {
              label: "Khác",
              short: "Khác",
            };

            return (
              <div
                key={item.id}
                className={cn(
                  "flex flex-col justify-between bg-white dark:bg-[#131c24] border rounded-2xl p-5 transition-all duration-200 relative group",
                  isSelected
                    ? "border-[#5B8267] ring-2 ring-[#5B8267]/30 bg-[#5B8267]/[0.02]"
                    : "border-slate-200/80 dark:border-slate-800/80 hover:border-[#5B8267]/40 hover:shadow-md hover:shadow-slate-200/50 dark:hover:shadow-black/20"
                )}
              >
                {/* Top Section: Checkbox + Token Kanji + Badges */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <input
                        type="checkbox"
                        aria-label={`Chọn từ ${item.token}`}
                        checked={isSelected}
                        onChange={() => onToggleSelect(item.id)}
                        className="w-4 h-4 rounded text-[#5B8267] focus:ring-[#5B8267] cursor-pointer mt-1.5 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                          <h3 className="font-japanese font-black text-2xl text-slate-900 dark:text-white tracking-normal leading-tight">
                            {item.token}
                          </h3>
                          {item.reading && item.reading !== item.token && (
                            <span className="font-japanese text-xs font-semibold text-slate-500 dark:text-slate-400">
                              【{item.reading}】
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400 font-mono block mt-0.5">
                          {item.romaji}
                        </span>
                      </div>
                    </div>

                    {/* Top right badges: Confidence, Detection & Status */}
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <div className="flex items-center gap-1">
                        {renderDetectionBadge(item.detectionMethod)}
                        {renderConfidenceBadge(item.confidenceScore)}
                      </div>
                      {renderStatusBadge(item.status)}
                    </div>
                  </div>

                  {/* Vietnamese Meaning */}
                  <div>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 leading-snug line-clamp-2">
                      {item.vietnameseMeaning}
                    </p>
                  </div>

                  {/* Tags and Metadata Row */}
                  <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                    <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {posInfo.short}
                    </span>
                    {item.tags.map((t) => (
                      <span
                        key={t}
                        className="inline-block px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 border border-slate-200/60 dark:border-slate-800"
                      >
                        {t}
                      </span>
                    ))}
                    <span className="ml-auto text-[10px] text-slate-400 font-medium">
                      Gặp {item.occurrences} lần
                    </span>
                  </div>

                  {/* Context sentence box (Ngữ cảnh video thực tế) */}
                  <div className="bg-slate-50/80 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800/80 space-y-1.5">
                    <p className="font-japanese text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      {item.context.sentenceJa.split(item.token).map((part, i, arr) => (
                        <React.Fragment key={i}>
                          {part}
                          {i < arr.length - 1 && (
                            <mark className="bg-[#5B8267]/20 text-[#5B8267] dark:text-[#a3c4ad] font-bold px-1 rounded mx-0.5">
                              {item.token}
                            </mark>
                          )}
                        </React.Fragment>
                      ))}
                    </p>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-200/40 dark:border-slate-800">
                      <div className="flex items-center gap-1.5 truncate max-w-[200px]" title={item.videoTitle}>
                        <Video className="w-3 h-3 text-[#5B8267] shrink-0" />
                        <span className="truncate">{item.videoTitle}</span>
                      </div>
                      <span className="font-mono text-[#5B8267] dark:text-[#7da78c] font-bold shrink-0">
                        {item.context.timestamp}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Action Toolbar */}
                <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                  {/* Inspect context button */}
                  <button
                    onClick={() => onInspect(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 hover:text-[#5B8267] hover:border-[#5B8267] dark:hover:border-[#5B8267] text-xs font-semibold transition-colors min-h-[38px]"
                    title="Mở bảng thẩm định chi tiết & nghe phát âm"
                  >
                    <SearchCode className="w-3.5 h-3.5" />
                    <span>Thẩm định</span>
                  </button>

                  {/* Decision Actions */}
                  <div className="flex items-center gap-1.5">
                    {item.status !== "rejected" && (
                      <button
                        onClick={() => onQuickReject(item.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white text-xs font-bold transition-colors min-h-[38px]"
                        title="Từ chối (Lỗi Whisper ASR)"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Loại bỏ</span>
                      </button>
                    )}

                    {item.status !== "approved" && (
                      <button
                        onClick={() => onQuickApprove(item.id)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#5B8267]/15 hover:bg-[#5B8267] text-[#5B8267] hover:text-white text-xs font-bold transition-colors min-h-[38px]"
                        title="Duyệt nhanh vào từ điển"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Duyệt</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4B. CHẾ ĐỘ BẢNG TRUYỀN THỐNG (TABLE VIEW) */}
      {viewMode === "table" && (
        <div className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl overflow-hidden shadow-sm transition-colors">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1200px] text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-slate-800/80 bg-slate-50/80 dark:bg-slate-900/50 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider select-none">
                  <th scope="col" className="w-12 px-4 py-3.5 whitespace-nowrap">
                    <input
                      type="checkbox"
                      aria-label="Chọn tất cả từ vựng"
                      checked={allSelected}
                      ref={(input) => {
                        if (input) input.indeterminate = someSelected;
                      }}
                      onChange={onToggleSelectAll}
                      className="w-4 h-4 rounded text-[#5B8267] focus:ring-[#5B8267] cursor-pointer"
                    />
                  </th>
                  <th scope="col" className="px-4 py-3.5 min-w-[170px] whitespace-nowrap">
                    Ứng viên từ mới (Token)
                  </th>
                  <th scope="col" className="px-4 py-3.5 min-w-[280px] whitespace-nowrap">
                    Nghĩa AI đề xuất &amp; Từ loại
                  </th>
                  <th scope="col" className="px-4 py-3.5 min-w-[340px] whitespace-nowrap">
                    Ngữ cảnh phụ đề &amp; Video nguồn
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-center min-w-[120px] whitespace-nowrap">
                    Độ tin cậy
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-center min-w-[90px] whitespace-nowrap">
                    Tần suất
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-center min-w-[140px] whitespace-nowrap">
                    Trạng thái
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-right min-w-[190px] whitespace-nowrap">
                    Thao tác
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {candidates.map((item) => {
                  const isSelected = selectedIds.includes(item.id);
                  const posInfo = POS_LABELS[item.partOfSpeech] || {
                    label: "Khác",
                    short: "Khác",
                  };

                  return (
                    <tr
                      key={item.id}
                      className={cn(
                        "group transition-colors duration-150 hover:bg-slate-50/80 dark:hover:bg-slate-800/40",
                        isSelected && "bg-[#5B8267]/5 dark:bg-[#5B8267]/10"
                      )}
                    >
                      <td className="w-12 px-4 py-3.5 align-middle whitespace-nowrap">
                        <input
                          type="checkbox"
                          aria-label={`Chọn từ ${item.token}`}
                          checked={isSelected}
                          onChange={() => onToggleSelect(item.id)}
                          className="w-4 h-4 rounded text-[#5B8267] focus:ring-[#5B8267] cursor-pointer"
                        />
                      </td>

                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onInspect(item)}
                          className="flex flex-col whitespace-nowrap text-left group/token cursor-pointer"
                          title="Bấm để xem chi tiết & thẩm định từ này"
                        >
                          <div className="flex items-baseline gap-2">
                            <span className="font-japanese font-extrabold text-base text-slate-900 dark:text-white group-hover/token:text-[#5B8267] dark:group-hover/token:text-[#7da78c] transition-colors leading-snug group-hover/token:underline underline-offset-4">
                              {item.token}
                            </span>
                            {item.reading && item.reading !== item.token && (
                              <span className="font-japanese text-[11px] text-slate-500 dark:text-slate-400">
                                【{item.reading}】
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400 font-mono">
                            {item.romaji}
                          </span>
                        </button>
                      </td>

                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <div className="flex flex-col gap-1 whitespace-nowrap">
                          <span className="font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                            {item.vietnameseMeaning}
                          </span>
                          <div className="flex items-center gap-1.5 whitespace-nowrap">
                            <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              {posInfo.short}
                            </span>
                            {item.tags.slice(0, 2).map((t) => (
                              <span
                                key={t}
                                className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 border border-slate-200/60 dark:border-slate-800"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <div className="flex flex-col gap-1 whitespace-nowrap">
                          <p className="font-japanese text-[12px] text-slate-700 dark:text-slate-300 leading-relaxed whitespace-nowrap">
                            {item.context.sentenceJa.split(item.token).map((part, i, arr) => (
                              <React.Fragment key={i}>
                                {part}
                                {i < arr.length - 1 && (
                                  <mark className="bg-[#5B8267]/20 text-[#5B8267] dark:text-[#a3c4ad] font-bold px-1 rounded mx-0.5">
                                    {item.token}
                                  </mark>
                                )}
                              </React.Fragment>
                            ))}
                          </p>
                          <div className="flex items-center gap-2 text-[11px] text-slate-400 whitespace-nowrap">
                            <Video className="w-3.5 h-3.5 shrink-0 text-[#5B8267]" />
                            <span className="font-medium text-slate-500 dark:text-slate-400" title={item.videoTitle}>
                              {item.videoTitle}
                            </span>
                            <span className="font-mono text-[#5B8267] dark:text-[#7da78c] font-semibold">
                              [{item.context.timestamp}]
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-middle text-center whitespace-nowrap">
                        <div className="flex flex-col items-center justify-center gap-1 whitespace-nowrap">
                          {renderConfidenceBadge(item.confidenceScore)}
                          {renderDetectionBadge(item.detectionMethod)}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-middle text-center whitespace-nowrap">
                        <span className="font-bold text-slate-700 dark:text-slate-300 text-sm">
                          {item.occurrences}
                        </span>
                        <span className="text-[11px] text-slate-400 ml-1 font-medium">lần</span>
                      </td>

                      <td className="px-4 py-3.5 align-middle text-center whitespace-nowrap">
                        {renderStatusBadge(item.status)}
                      </td>

                      <td className="px-4 py-3.5 align-middle text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onInspect(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-[#5B8267] hover:border-[#5B8267] dark:hover:border-[#5B8267] text-xs font-semibold transition-all shadow-sm hover:shadow cursor-pointer min-h-[34px]"
                            title="Mở bảng thẩm định chi tiết & nghe phát âm"
                          >
                            <SearchCode className="w-3.5 h-3.5 text-[#5B8267]" />
                            <span>Thẩm định</span>
                          </button>

                          {item.status !== "approved" && (
                            <button
                              type="button"
                              onClick={() => onQuickApprove(item.id)}
                              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#5B8267]/15 hover:bg-[#5B8267] text-[#5B8267] hover:text-white transition-colors cursor-pointer"
                              title="Duyệt nhanh vào từ điển"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          )}

                          {item.status !== "rejected" && (
                            <button
                              type="button"
                              onClick={() => onQuickReject(item.id)}
                              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white transition-colors cursor-pointer"
                              title="Từ chối (Lỗi Whisper ASR)"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
