"use client";

import React from "react";
import {
  Edit3,
  Archive,
  ArchiveRestore,
  Flame,
  Video,
  BookOpen,
  AlertCircle,
  RefreshCw,
  Sparkles,
  Info,
  Trash2,
} from "lucide-react";
import { CustomDictionaryEntry, JapanesePartOfSpeech } from "@/types/curator";
import { cn } from "@/lib/utils";

interface DictionaryEntriesListProps {
  entries: CustomDictionaryEntry[];
  viewMode: "card" | "table";
  onEdit: (entry: CustomDictionaryEntry) => void;
  onToggleArchive: (id: string) => void;
  onDelete?: (id: string) => void;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onResetFilter?: () => void;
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

export function DictionaryEntriesList({
  entries,
  viewMode,
  onEdit,
  onToggleArchive,
  onDelete,
  isLoading = false,
  error = null,
  onRetry,
  onResetFilter,
}: DictionaryEntriesListProps) {
  // 1. Error State (Theo DESIGN.md)
  if (error) {
    return (
      <div className="bg-white dark:bg-[#131c24] border border-rose-200 dark:border-rose-900/60 rounded-2xl p-10 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-500 mx-auto flex items-center justify-center">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Không thể tải kho từ điển
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            {error || "Đã xảy ra sự cố khi truy vấn cơ sở tri thức SQLite FTS5. Vui lòng thử lại."}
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
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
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
              <div className="w-24 h-6 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="flex-1 space-y-2">
                <div className="w-1/3 h-4 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="w-2/3 h-3 bg-slate-200 dark:bg-slate-800 rounded" />
              </div>
              <div className="w-20 h-6 bg-slate-200 dark:bg-slate-800 rounded-full" />
              <div className="w-16 h-8 bg-slate-200 dark:bg-slate-800 rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 3. Empty State (Theo DESIGN.md: Icon minh họa tinh gọn + Câu thông báo lịch sự + Nút hành động)
  if (entries.length === 0) {
    return (
      <div className="bg-white dark:bg-[#131c24] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-12 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-[#5B8267]/10 text-[#5B8267] dark:bg-[#5B8267]/20 dark:text-[#a3c4ad] mx-auto flex items-center justify-center">
          <BookOpen className="w-7 h-7" />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Không tìm thấy mục từ nào
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Không có từ vựng nào khớp với từ khóa tìm kiếm hoặc thẻ chủ đề hiện tại.
          </p>
        </div>
        {onResetFilter && (
          <button
            onClick={onResetFilter}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 hover:bg-slate-100 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors min-h-[44px]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Đặt lại bộ lọc tra cứu</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* 4A. CHẾ ĐỘ THẺ (CARD VIEW) - MẶC ĐỊNH, HIỆN ĐẠI, THOÁNG MẮT */}
      {viewMode === "card" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
          {entries.map((item) => {
            const posInfo = POS_LABELS[item.partOfSpeech] || {
              label: "Khác",
              short: "Khác",
            };
            const isArchived = item.status === "archived";

            return (
              <div
                key={item.id}
                className={cn(
                  "flex flex-col justify-between bg-white dark:bg-[#131c24] border rounded-2xl p-5 transition-all duration-200 group",
                  isArchived
                    ? "opacity-60 border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30"
                    : "border-slate-200/80 dark:border-slate-800/80 hover:border-[#5B8267]/50 hover:shadow-md hover:shadow-slate-200/50 dark:hover:shadow-black/20"
                )}
              >
                {/* Top Section */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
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

                    {/* Top right badges: Lookups count & Status */}
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/15 text-[#E8A33D] border border-amber-500/25"
                        title={`${item.lookupCount} lượt tra cứu từ học viên`}
                      >
                        <Flame className="w-3 h-3 fill-current" />
                        {item.lookupCount} lượt tra
                      </span>

                      {isArchived ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 dark:bg-slate-800 text-slate-500">
                          Đã lưu trữ
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7da78c] border border-[#5B8267]/20">
                          ● Hoạt động
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Vietnamese Meaning & Additional Meanings */}
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 leading-snug line-clamp-2">
                      {item.additionalMeanings && item.additionalMeanings.length > 0 ? `1. ${item.vietnameseMeaning}` : item.vietnameseMeaning}
                    </p>
                    {item.additionalMeanings && item.additionalMeanings.length > 0 && (
                      <div className="space-y-0.5 pl-2 border-l-2 border-[#5B8267]/30 text-xs text-slate-600 dark:text-slate-300">
                        {item.additionalMeanings.map((m, idx) => (
                          <p key={idx} className="line-clamp-1">
                            {idx + 2}. {m}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Tags and Metadata Row */}
                  <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {item.knowledgeType === "grammar_pattern" ? (
                        <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#E8A33D]/15 text-[#E8A33D] border border-[#E8A33D]/30">
                          Mẫu ngữ pháp
                        </span>
                      ) : item.knowledgeType === "idiom" ? (
                        <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/25">
                          Thành ngữ
                        </span>
                      ) : (
                        <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {posInfo.short}
                        </span>
                      )}
                      {item.tags.map((t) => (
                        <span
                          key={t}
                          className="inline-block px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 border border-slate-200/60 dark:border-slate-800"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                    <span className="text-[10px] text-slate-400 font-medium shrink-0 ml-auto">
                      {item.occurrences} video có từ này
                    </span>
                  </div>

                  {/* Example Sentence Box */}
                  {item.examples && item.examples.length > 0 && (
                    <div className="bg-slate-50/80 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800/80 space-y-1.5">
                      <p className="font-japanese text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        {item.examples[0].sentenceJa.split(item.token).map((part, i, arr) => (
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
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                        &quot;{item.examples[0].sentenceVi}&quot;
                      </p>
                      {item.examples[0].sourceTitle && (
                        <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-200/40 dark:border-slate-800">
                          <div className="flex items-center gap-1.5 truncate max-w-[200px]" title={item.examples[0].sourceTitle}>
                            <Video className="w-3 h-3 text-[#5B8267] shrink-0" />
                            <span className="truncate">{item.examples[0].sourceTitle}</span>
                          </div>
                          {item.examples[0].timestamp && (
                            <span className="font-mono text-[#5B8267] dark:text-[#7da78c] font-bold shrink-0">
                              {item.examples[0].timestamp}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Nuance Note if exists */}
                  {item.nuanceNotes && (
                    <div className="flex items-start gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 bg-slate-100/50 dark:bg-slate-900/40 p-2 rounded-lg">
                      <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span className="line-clamp-2">{item.nuanceNotes}</span>
                    </div>
                  )}
                </div>

                {/* Bottom Action Toolbar */}
                <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-[10px] text-slate-400">
                    <span>{item.curatedBy}</span>
                    <span className="mx-1">•</span>
                    <span>{item.curatedAt}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onToggleArchive(item.id)}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                      title={isArchived ? "Khôi phục hoạt động" : "Lưu trữ mục từ này"}
                    >
                      {isArchived ? <ArchiveRestore className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                    </button>

                    <button
                      onClick={() => onEdit(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#5B8267]/15 hover:bg-[#5B8267] text-[#5B8267] hover:text-white text-xs font-bold transition-colors min-h-[34px]"
                      title="Chỉnh sửa định nghĩa & thông tin từ vựng"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Sửa từ</span>
                    </button>

                    {onDelete && (
                      <button
                        onClick={() => onDelete(item.id)}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        title="Xóa mục từ này khỏi từ điển"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-slate-800/80 bg-slate-50/80 dark:bg-slate-900/50 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider select-none">
                  <th scope="col" className="px-5 py-3.5 min-w-[160px]">
                    Mục từ vựng (Entry)
                  </th>
                  <th scope="col" className="px-5 py-3.5 min-w-[220px]">
                    Nghĩa chuẩn &amp; Từ loại
                  </th>
                  <th scope="col" className="px-5 py-3.5 min-w-[180px]">
                    Chủ đề (Tags)
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-center w-28">
                    Lượt tra cứu
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-center w-24">
                    Số video
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-center w-28">
                    Trạng thái
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-right min-w-[120px]">
                    Thao tác
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {entries.map((item) => {
                  const posInfo = POS_LABELS[item.partOfSpeech] || {
                    label: "Khác",
                    short: "Khác",
                  };
                  const isArchived = item.status === "archived";

                  return (
                    <tr
                      key={item.id}
                      className={cn(
                        "group transition-colors duration-150 hover:bg-slate-50/80 dark:hover:bg-slate-800/40",
                        isArchived && "opacity-60 bg-slate-50/30"
                      )}
                    >
                      {/* Token & Reading */}
                      <td className="px-5 py-3.5 align-middle">
                        <div className="flex flex-col">
                          <div className="flex items-baseline gap-2">
                            <span className="font-japanese font-black text-base text-slate-900 dark:text-white leading-snug">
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

                      {/* Meaning & POS */}
                      <td className="px-5 py-3.5 align-middle">
                        <div className="flex flex-col gap-1 max-w-xs">
                          <span className="font-medium text-slate-800 dark:text-slate-200 line-clamp-2">
                            {item.additionalMeanings && item.additionalMeanings.length > 0
                              ? `1. ${item.vietnameseMeaning} (${item.additionalMeanings.length + 1} nghĩa)`
                              : item.vietnameseMeaning}
                          </span>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {item.knowledgeType === "grammar_pattern" ? (
                              <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#E8A33D]/15 text-[#E8A33D] border border-[#E8A33D]/30">
                                Ngữ pháp
                              </span>
                            ) : item.knowledgeType === "idiom" ? (
                              <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/25">
                                Thành ngữ
                              </span>
                            ) : null}
                            <span className="inline-block self-start px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              {posInfo.short}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Tags */}
                      <td className="px-5 py-3.5 align-middle">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {item.tags.map((t) => (
                            <span
                              key={t}
                              className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 border border-slate-200/60 dark:border-slate-800"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* Lookups count */}
                      <td className="px-5 py-3.5 align-middle text-center">
                        <span className="inline-flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400">
                          <Flame className="w-3 h-3 fill-current" />
                          {item.lookupCount}
                        </span>
                      </td>

                      {/* Occurrences */}
                      <td className="px-5 py-3.5 align-middle text-center font-bold text-slate-700 dark:text-slate-300">
                        {item.occurrences}
                      </td>

                      {/* Status */}
                      <td className="px-5 py-3.5 align-middle text-center">
                        {isArchived ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 dark:bg-slate-800 text-slate-500">
                            Đã lưu trữ
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7da78c] border border-[#5B8267]/20">
                            ● Hoạt động
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3.5 align-middle text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => onToggleArchive(item.id)}
                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                            title={isArchived ? "Khôi phục" : "Lưu trữ"}
                          >
                            {isArchived ? <ArchiveRestore className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                          </button>

                          <button
                            onClick={() => onEdit(item)}
                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#5B8267]/15 hover:bg-[#5B8267] text-[#5B8267] hover:text-white transition-colors"
                            title="Chỉnh sửa từ này"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          {onDelete && (
                            <button
                              onClick={() => onDelete(item.id)}
                              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                              title="Xóa mục từ này"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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

          <div className="px-5 py-3 bg-slate-50/60 dark:bg-slate-900/40 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              Hiển thị <strong>{entries.length}</strong> mục từ trong kho tri thức
            </span>
            <span className="text-[11px]">
              Đồng bộ tự động với chỉ mục SQLite FTS5 cho học viên
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
