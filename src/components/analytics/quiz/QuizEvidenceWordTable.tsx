"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Layers,
  HelpCircle,
  Check,
  X,
  RotateCw,
  Clock,
  Search,
  SlidersHorizontal,
  ChevronDown,
  SearchX,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { QuestionTypeWordEvidence } from "@/types/quiz-evidence";
import { cn } from "@/lib/utils";

export type WordFilterMode =
  | "ALL"
  | "MOST_WRONG"
  | "MOST_CORRECT"
  | "ONLY_WRONG"
  | "ONLY_CORRECT"
  | "SLOWEST"
  | "FASTEST";

interface FilterOptionConfig {
  id: WordFilterMode;
  label: string;
  shortLabel: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  group: "accuracy" | "speed" | "all";
}

const FILTER_OPTIONS: FilterOptionConfig[] = [
  {
    id: "MOST_WRONG",
    label: "Sai nhiều nhất (Mặc định)",
    shortLabel: "Sai nhiều",
    description: "Ưu tiên từ hay làm sai cần ôn tập",
    icon: AlertTriangle,
    group: "accuracy",
  },
  {
    id: "MOST_CORRECT",
    label: "Đúng nhiều nhất",
    shortLabel: "Đúng nhiều",
    description: "Từ đã nắm vững, trả lời chính xác",
    icon: CheckCircle2,
    group: "accuracy",
  },
  {
    id: "ONLY_WRONG",
    label: "Chỉ từ có câu sai",
    shortLabel: "Chỉ từ sai",
    description: "Lọc các từ có ít nhất 1 lần làm sai",
    icon: AlertTriangle,
    group: "accuracy",
  },
  {
    id: "ONLY_CORRECT",
    label: "Chưa từng làm sai (100% đúng)",
    shortLabel: "Đúng 100%",
    description: "Các từ đạt kết quả tuyệt đối",
    icon: ShieldCheck,
    group: "accuracy",
  },
  {
    id: "SLOWEST",
    label: "Phản xạ chậm nhất",
    shortLabel: "Phản xạ chậm",
    description: "Mất nhiều thời gian suy nghĩ nhất",
    icon: Clock,
    group: "speed",
  },
  {
    id: "FASTEST",
    label: "Phản xạ nhanh nhất",
    shortLabel: "Phản xạ nhanh",
    description: "Tốc độ trả lời tối ưu, phản xạ tốt",
    icon: Zap,
    group: "speed",
  },
  {
    id: "ALL",
    label: "Tất cả từ vựng",
    shortLabel: "Tất cả",
    description: "Toàn bộ danh sách từ đã kiểm tra",
    icon: Layers,
    group: "all",
  },
];

interface QuizEvidenceWordTableProps {
  selectedTypeIndex?: number;
  selectedTypeName: string;
  selectedTypeCode: string;
  words: QuestionTypeWordEvidence[];
  isLoading?: boolean;
}

export function QuizEvidenceWordTable({
  selectedTypeIndex,
  selectedTypeName,
  selectedTypeCode,
  words,
  isLoading = false,
}: QuizEvidenceWordTableProps) {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [filterMode, setFilterMode] = React.useState<WordFilterMode>("MOST_WRONG");
  const [isDropdownOpen, setIsDropdownOpen] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  // Khi người dùng chuyển dạng câu hỏi khác, reset ô tìm kiếm về rỗng để xem toàn bộ từ của dạng mới
  React.useEffect(() => {
    setSearchQuery("");
  }, [selectedTypeCode]);

  // Đóng dropdown khi click ra ngoài
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Xử lý Tìm kiếm + Lọc trường hợp + Sắp xếp dữ liệu
  const processedWords = React.useMemo(() => {
    let result = [...words];

    // 1. Lọc theo từ khóa tìm kiếm (Chữ Hán, Hiragana, hoặc Nghĩa tiếng Việt)
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      result = result.filter(
        (item) =>
          item.expression.toLowerCase().includes(q) ||
          (item.reading && item.reading.toLowerCase().includes(q)) ||
          item.meaning.toLowerCase().includes(q)
      );
    }

    // 2. Lọc theo trường hợp Đúng / Sai
    if (filterMode === "ONLY_WRONG") {
      result = result.filter((item) => item.wrongCount > 0);
    } else if (filterMode === "ONLY_CORRECT") {
      result = result.filter((item) => item.wrongCount === 0);
    }

    // 3. Sắp xếp danh sách
    switch (filterMode) {
      case "MOST_WRONG":
      case "ONLY_WRONG":
        result.sort(
          (a, b) => b.wrongCount - a.wrongCount || b.avgTimeSeconds - a.avgTimeSeconds
        );
        break;
      case "MOST_CORRECT":
      case "ONLY_CORRECT":
        result.sort(
          (a, b) => b.correctCount - a.correctCount || a.wrongCount - b.wrongCount
        );
        break;
      case "SLOWEST":
      case "FASTEST":
        result = result.filter((word) => word.avgTimeSeconds > 0);
        result.sort((a, b) => filterMode === "FASTEST"
          ? a.avgTimeSeconds - b.avgTimeSeconds
          : b.avgTimeSeconds - a.avgTimeSeconds);
        break;
      case "ALL":
      default:
        result.sort(
          (a, b) => b.wrongCount - a.wrongCount || b.avgTimeSeconds - a.avgTimeSeconds
        );
        break;
    }

    return result;
  }, [words, searchQuery, filterMode]);

  const currentOption =
    FILTER_OPTIONS.find((opt) => opt.id === filterMode) || FILTER_OPTIONS[0];
  const isFiltered = searchQuery.trim().length > 0 || filterMode !== "MOST_WRONG";
  const displayTitle = selectedTypeName;

  const accuracyOptions = FILTER_OPTIONS.filter((opt) => opt.group === "accuracy");
  const speedOptions = FILTER_OPTIONS.filter((opt) => opt.group === "speed");
  const allOption = FILTER_OPTIONS.find((opt) => opt.group === "all");

  return (
    <section className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col h-full min-h-0 max-h-full overflow-hidden space-y-3">
      {/* Header Khối: Danh sách từ vựng + Toolbar Tìm kiếm & Lọc */}
      <div className="shrink-0 pb-2.5 border-b border-slate-100 dark:border-slate-800 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#5B8267] dark:text-emerald-400 shrink-0" />
            <h3 className="text-sm sm:text-base font-bold text-[#2D3436] dark:text-slate-100 tracking-tight">
              BẢNG CÁC TỪ VỰNG
            </h3>
          </div>
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full tabular-nums">
            {isFiltered ? `${processedWords.length}/${words.length} từ` : `${words.length} từ`}
          </span>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
          Dạng:{" "}
          <span className="font-bold text-[#5B8267] dark:text-emerald-400">
            {displayTitle}
          </span>
        </p>

        {/* Toolbar: Tìm kiếm (Search) + Dropdown Lọc theo mức độ Đúng/Sai, Tốc độ */}
        <div className="flex items-center gap-2 pt-0.5">
          {/* Ô tìm kiếm */}
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm từ, cách đọc, nghĩa..."
              className="w-full pl-8 pr-7 py-1.5 rounded-xl text-xs bg-slate-50/90 dark:bg-[#0e161e]/60 border border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-1.5 focus:ring-[#5B8267] focus:border-[#5B8267] transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 rounded-full cursor-pointer transition-colors"
                title="Xóa tìm kiếm"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Dropdown Bộ lọc / Sắp xếp */}
          <div className="relative shrink-0" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap shadow-2xs select-none",
                isFiltered || isDropdownOpen
                  ? "bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 border-[#5B8267]/40 dark:border-emerald-500/30"
                  : "bg-slate-50 dark:bg-[#0e161e] border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              )}
              title="Lọc và sắp xếp theo mức độ đúng/sai, tốc độ phản xạ"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400" />
              <span className="max-w-[95px] sm:max-w-[110px] truncate">
                {currentOption.shortLabel}
              </span>
              <ChevronDown
                className={cn(
                  "w-3 h-3 text-slate-400 transition-transform duration-200",
                  isDropdownOpen && "rotate-180"
                )}
              />
            </button>

            {/* Menu Dropdown mở ra mượt mà */}
            {isDropdownOpen && (
              <div className="absolute right-0 mt-1.5 w-64 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/90 dark:border-slate-800 shadow-xl py-1.5 z-40 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3 py-1 text-[10px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase">
                  Mức độ Đúng / Sai
                </div>
                {accuracyOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setFilterMode(opt.id);
                      setIsDropdownOpen(false);
                    }}
                    className={cn(
                      "w-full text-left px-3 py-1.5 text-xs flex items-center justify-between transition-colors cursor-pointer",
                      filterMode === opt.id
                        ? "font-semibold text-[#5B8267] dark:text-emerald-400 bg-[#5B8267]/10"
                        : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <opt.icon className="w-3.5 h-3.5 shrink-0 opacity-75" />
                      <div className="min-w-0">
                        <div className="truncate text-xs">{opt.label}</div>
                        <div className="text-[10px] text-slate-400 font-normal truncate">
                          {opt.description}
                        </div>
                      </div>
                    </div>
                    {filterMode === opt.id && (
                      <Check className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400 shrink-0 ml-1.5" />
                    )}
                  </button>
                ))}

                <div className="my-1 border-t border-slate-100 dark:border-slate-800/80" />

                <div className="px-3 py-1 text-[10px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase">
                  Tốc độ phản xạ
                </div>
                {speedOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setFilterMode(opt.id);
                      setIsDropdownOpen(false);
                    }}
                    className={cn(
                      "w-full text-left px-3 py-1.5 text-xs flex items-center justify-between transition-colors cursor-pointer",
                      filterMode === opt.id
                        ? "font-semibold text-[#5B8267] dark:text-emerald-400 bg-[#5B8267]/10"
                        : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <opt.icon className="w-3.5 h-3.5 shrink-0 opacity-75" />
                      <div className="min-w-0">
                        <div className="truncate text-xs">{opt.label}</div>
                        <div className="text-[10px] text-slate-400 font-normal truncate">
                          {opt.description}
                        </div>
                      </div>
                    </div>
                    {filterMode === opt.id && (
                      <Check className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400 shrink-0 ml-1.5" />
                    )}
                  </button>
                ))}

                <div className="my-1 border-t border-slate-100 dark:border-slate-800/80" />

                {allOption && (
                  <button
                    type="button"
                    onClick={() => {
                      setFilterMode(allOption.id);
                      setIsDropdownOpen(false);
                    }}
                    className={cn(
                      "w-full text-left px-3 py-1.5 text-xs flex items-center justify-between transition-colors cursor-pointer",
                      filterMode === allOption.id
                        ? "font-semibold text-[#5B8267] dark:text-emerald-400 bg-[#5B8267]/10"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <allOption.icon className="w-3.5 h-3.5 shrink-0 opacity-75" />
                      <span className="text-xs">{allOption.label}</span>
                    </div>
                    {filterMode === allOption.id && (
                      <Check className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400 shrink-0 ml-1.5" />
                    )}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Loading Skeleton */}
      {isLoading ? (
        <div className="space-y-2.5 pt-1 flex-1 min-h-0 overflow-hidden">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-[98px] bg-slate-100 dark:bg-slate-800/60 rounded-xl animate-pulse"
            />
          ))}
        </div>
      ) : words.length === 0 ? (
        /* Empty State: Khi chưa có dữ liệu nào cho dạng này */
        <div className="py-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2 flex-1 min-h-0">
          <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
            <HelpCircle className="w-4 h-4" />
          </div>
          <p className="font-semibold text-slate-600 dark:text-slate-300">
            Chưa có từ vựng nào được kiểm tra
          </p>
          <p className="text-[11px] text-slate-400">
            Làm bài Quiz để hệ thống tổng hợp từ vựng của dạng này.
          </p>
        </div>
      ) : processedWords.length === 0 ? (
        /* Empty State: Khi tìm kiếm hoặc lọc không có kết quả phù hợp */
        <div className="py-10 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2 flex-1 min-h-0">
          <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
            <SearchX className="w-4 h-4" />
          </div>
          <p className="font-semibold text-slate-700 dark:text-slate-300">
            Không tìm thấy từ vựng phù hợp
          </p>
          <p className="text-[11px] text-slate-400 max-w-[220px]">
            {searchQuery
              ? `Không có từ nào khớp với từ khóa "${searchQuery}"`
              : "Không có từ nào thỏa mãn điều kiện lọc hiện tại."}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setFilterMode("MOST_WRONG");
            }}
            className="mt-1 px-3 py-1 rounded-lg text-[11px] font-bold bg-[#5B8267]/10 hover:bg-[#5B8267] text-[#5B8267] dark:text-emerald-400 hover:text-white transition-all cursor-pointer shadow-2xs"
          >
            Đặt lại bộ lọc & tìm kiếm
          </button>
        </div>
      ) : (
        /* Danh sách mỗi từ vựng là 1 thẻ con CÙNG 1 KÍCH THƯỚC (Cuộn chuột khi nhiều từ) */
        <div className="space-y-2.5 pt-0.5 flex-1 min-h-0 overflow-y-auto pr-1.5 scrollbar-thin">
          {processedWords.map((item, idx) => {
            const hasWrong = item.wrongCount > 0;
            return (
              <div
                key={item.savedItemId || `${item.expression}-${idx}`}
                className={cn(
                  "shrink-0 h-[98px] rounded-xl border p-3 transition-all text-xs flex flex-col justify-between",
                  hasWrong
                    ? "bg-rose-50/25 dark:bg-rose-950/20 border-rose-200/70 dark:border-rose-900/50 hover:border-rose-300"
                    : "bg-slate-50/60 dark:bg-[#0e161e]/40 border-slate-200/70 dark:border-slate-800 hover:border-[#5B8267]/40"
                )}
              >
                {/* Dòng trên: Từ vựng + Cách đọc + Nghĩa + Nút xem chi tiết từ */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-1.5 truncate">
                      <span className="font-japanese text-sm font-bold text-slate-900 dark:text-white leading-tight">
                        {item.expression}
                      </span>
                      {item.reading && (
                        <span className="font-japanese text-xs text-slate-500 dark:text-slate-400 truncate">
                          ({item.reading})
                        </span>
                      )}
                    </div>
                    <p
                      className="text-xs text-slate-600 dark:text-slate-300 font-medium mt-0.5 truncate"
                      title={item.meaning}
                    >
                      {item.meaning}
                    </p>
                  </div>

                  <Link
                    href={`/srs/detail/${item.savedItemId}`}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#5B8267]/10 dark:bg-[#5B8267]/20 hover:bg-[#5B8267] text-[#5B8267] dark:text-emerald-400 hover:text-white transition-all shadow-2xs cursor-pointer group"
                    title="Xem chi tiết thẻ từ vựng trong sổ học SRS"
                  >
                    <span>Chi tiết</span>
                    <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                </div>

                {/* Dòng dưới: Kết quả làm bài + Thống kê số lần gặp & tốc độ */}
                <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 gap-1.5">
                  <div className="shrink-0">
                    {hasWrong ? (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded font-bold bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-900/60 text-[10px]">
                        ❌ Sai {item.wrongCount} / ✔ Đúng {item.correctCount}
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded font-bold bg-emerald-100 dark:bg-emerald-950/70 text-[#476852] dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-900/60 text-[10px]">
                        ✔ Đúng {item.correctCount} / ❌ Sai 0
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 text-[10px] tabular-nums font-medium shrink-0 ml-auto text-slate-500 dark:text-slate-400">
                    <span
                      className="inline-flex items-center gap-1"
                      title="Tổng số lần từ này xuất hiện trong các câu hỏi Quiz"
                    >
                      <RotateCw className="w-2.5 h-2.5 text-slate-400" />
                      <span>Đã làm: <strong className="font-bold text-slate-700 dark:text-slate-200">{item.totalTimesTested}</strong> lần</span>
                    </span>
                    <span className="text-slate-300 dark:text-slate-700">•</span>
                    <span
                      className="inline-flex items-center gap-1"
                      title="Thời gian phản xạ trung bình cho mỗi câu hỏi chứa từ này"
                    >
                      <Clock className="w-2.5 h-2.5 text-slate-400" />
                      <span>TB: <strong className="font-bold text-slate-700 dark:text-slate-200">{item.avgTimeSeconds > 0 ? `${item.avgTimeSeconds.toFixed(1)}s` : "—"}</strong></span>
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
