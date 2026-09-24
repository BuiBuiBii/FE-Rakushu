"use client";

import React from "react";
import {
  Check,
  X,
  ExternalLink,
  SearchCode,
  Sparkles,
  Inbox,
  AlertCircle,
  RefreshCw,
  Video,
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
  const allSelected =
    candidates.length > 0 && selectedIds.length === candidates.length;
  const someSelected =
    selectedIds.length > 0 && selectedIds.length < candidates.length;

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

  // Helper render status badge
  const renderStatusBadge = (status: OovCandidate["status"]) => {
    switch (status) {
      case "pending":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-[#E8A33D] border border-[#E8A33D]/25">
            Chờ thẩm định
          </span>
        );
      case "in_review":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#2E90D9]/10 text-[#2E90D9] border border-[#2E90D9]/25">
            Đang xem xét
          </span>
        );
      case "approved":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7da78c] border border-[#5B8267]/20">
            ✓ Đã nạp từ điển
          </span>
        );
      case "rejected":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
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
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7da78c] border border-[#5B8267]/25"
          title={`Độ tin cậy cao: ${percent}%`}
        >
          <Sparkles className="w-2.5 h-2.5" />
          {percent}%
        </span>
      );
    }
    if (score >= 0.6) {
      return (
        <span
          className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-[#E8A33D] border border-amber-500/25"
          title={`Độ tin cậy trung bình: ${percent}%`}
        >
          {percent}%
        </span>
      );
    }
    return (
      <span
        className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-500 border border-rose-500/25"
        title={`Rủi ro cao lỗi ASR: ${percent}%`}
      >
        {percent}%
      </span>
    );
  };

  return (
    <div className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl overflow-hidden shadow-sm transition-colors">
      <div className="overflow-x-auto no-scrollbar">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200/80 dark:border-slate-800/80 bg-slate-50/80 dark:bg-slate-900/50 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider select-none">
              {/* Checkbox column */}
              <th scope="col" className="w-10 px-4 py-3.5">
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

              {/* Token column */}
              <th scope="col" className="px-4 py-3.5 min-w-[160px]">
                Ứng viên từ mới (Token)
              </th>

              {/* AI Meaning & POS */}
              <th scope="col" className="px-4 py-3.5 min-w-[200px]">
                Nghĩa AI đề xuất &amp; Từ loại
              </th>

              {/* Context & Video source */}
              <th scope="col" className="px-4 py-3.5 min-w-[240px]">
                Ngữ cảnh phụ đề &amp; Video nguồn
              </th>

              {/* Confidence & Freq */}
              <th scope="col" className="px-4 py-3.5 text-center w-24">
                Độ tin cậy
              </th>

              <th scope="col" className="px-4 py-3.5 text-center w-20">
                Tần suất
              </th>

              {/* Status */}
              <th scope="col" className="px-4 py-3.5 text-center w-28">
                Trạng thái
              </th>

              {/* Actions */}
              <th scope="col" className="px-4 py-3.5 text-right min-w-[130px]">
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
                  {/* Row Checkbox */}
                  <td className="px-4 py-3.5 align-middle">
                    <input
                      type="checkbox"
                      aria-label={`Chọn từ ${item.token}`}
                      checked={isSelected}
                      onChange={() => onToggleSelect(item.id)}
                      className="w-4 h-4 rounded text-[#5B8267] focus:ring-[#5B8267] cursor-pointer"
                    />
                  </td>

                  {/* Token & Reading (Japanese typography: Noto Sans JP, NO tracking-tight) */}
                  <td className="px-4 py-3.5 align-middle">
                    <div className="flex flex-col">
                      <div className="flex items-baseline gap-2">
                        <span className="font-japanese font-extrabold text-base text-slate-900 dark:text-white leading-snug">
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
                    </div>
                  </td>

                  {/* AI Proposed Meaning & POS */}
                  <td className="px-4 py-3.5 align-middle">
                    <div className="flex flex-col gap-1 max-w-xs">
                      <span className="font-medium text-slate-800 dark:text-slate-200 line-clamp-2">
                        {item.vietnameseMeaning}
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap">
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

                  {/* Context sentence & Video */}
                  <td className="px-4 py-3.5 align-middle">
                    <div className="flex flex-col gap-1 max-w-sm">
                      <p className="font-japanese text-[12px] text-slate-700 dark:text-slate-300 leading-relaxed">
                        {/* Highlight token in sentence */}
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
                      <div className="flex items-center gap-2 text-[11px] text-slate-400">
                        <Video className="w-3 h-3 shrink-0" />
                        <span className="truncate max-w-[180px] font-medium" title={item.videoTitle}>
                          {item.videoTitle}
                        </span>
                        <span className="font-mono text-[#5B8267] dark:text-[#7da78c]">
                          [{item.context.timestamp}]
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Confidence Score */}
                  <td className="px-4 py-3.5 align-middle text-center">
                    {renderConfidenceBadge(item.confidenceScore)}
                  </td>

                  {/* Frequency / Occurrences */}
                  <td className="px-4 py-3.5 align-middle text-center">
                    <span className="font-bold text-slate-700 dark:text-slate-300">
                      {item.occurrences}
                    </span>
                    <span className="text-[10px] text-slate-400 block">lần</span>
                  </td>

                  {/* Status Badge */}
                  <td className="px-4 py-3.5 align-middle text-center">
                    {renderStatusBadge(item.status)}
                  </td>

                  {/* Quick Action buttons */}
                  <td className="px-4 py-3.5 align-middle text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {/* Inspect context button */}
                      <button
                        onClick={() => onInspect(item)}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-[#5B8267] hover:border-[#5B8267] dark:hover:border-[#5B8267] transition-colors"
                        title="Thẩm định ngữ cảnh & Chỉnh sửa chi tiết"
                        aria-label={`Thẩm định từ ${item.token}`}
                      >
                        <SearchCode className="w-4 h-4" />
                      </button>

                      {/* Quick Approve (if not already approved) */}
                      {item.status !== "approved" && (
                        <button
                          onClick={() => onQuickApprove(item.id)}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#5B8267]/15 hover:bg-[#5B8267] text-[#5B8267] hover:text-white transition-colors"
                          title="Duyệt nhanh vào từ điển"
                          aria-label={`Duyệt nhanh từ ${item.token}`}
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      )}

                      {/* Quick Reject (if not already rejected) */}
                      {item.status !== "rejected" && (
                        <button
                          onClick={() => onQuickReject(item.id)}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white transition-colors"
                          title="Từ chối (Lỗi Whisper ASR)"
                          aria-label={`Từ chối từ ${item.token}`}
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

      {/* Table Footer info */}
      <div className="px-4 py-3 bg-slate-50/60 dark:bg-slate-900/40 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>
          Hiển thị <strong>{candidates.length}</strong> ứng viên từ mới
        </span>
        <span className="text-[11px]">
          Nhấp vào icon kính lúp 🔍 để thẩm định phân cảnh video &amp; câu thoại gốc
        </span>
      </div>
    </div>
  );
}
