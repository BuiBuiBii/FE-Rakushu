"use client";

import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { X, Search, Table2, Check, ArrowRight } from "lucide-react";
import { SubtitleReportCategory } from "@/types/curator";
import { cn } from "@/lib/utils";

interface ReportCategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCategory: "all" | SubtitleReportCategory;
  categoryCounts: Record<string, number>;
  onSelectCategory: (category: "all" | SubtitleReportCategory) => void;
  totalReports: number;
}

interface CategoryInfo {
  key: SubtitleReportCategory;
  icon: string;
  label: string;
  description: string;
  example: string;
  count: number;
  percentage: number;
}

const CATEGORY_PRESETS: Record<
  SubtitleReportCategory,
  { icon: string; label: string; description: string; example: string }
> = {
  mistranslation: {
    icon: "🔄",
    label: "Dịch sai nghĩa / Sắc thái",
    description: "Bản dịch nghĩa đen máy móc, sai nghĩa bóng hoặc sai sắc thái tiếng lóng",
    example: "Ví dụ: '草生える' dịch thành 'cỏ mọc' thay vì 'buồn cười quá'",
  },
  timing_mismatch: {
    icon: "⏱️",
    label: "Lệch thời gian / Audio sync",
    description: "Phụ đề xuất hiện sớm hoặc trễ so với giọng nói nhân vật trong video",
    example: "Ví dụ: Phụ đề chạy trước 2-3 giây khiến người học lệch nhịp Shadowing",
  },
  wrong_spelling: {
    icon: "✍️",
    label: "Sai chính tả / Kanji",
    description: "Lỗi gõ nhầm chữ Hán Kanji, sai Furigana hoặc lỗi chính tả",
    example: "Ví dụ: Viết nhầm '気割り' thay vì chữ đúng '気配り'",
  },
  grammar_error: {
    icon: "📚",
    label: "Lỗi ngữ pháp / Kính ngữ",
    description: "Lỗi cấu trúc ngữ pháp, thừa tiền tố kính ngữ (二重敬語) hoặc trợ từ",
    example: "Ví dụ: Lỗi lặp tiền tố 'ごお伺い' vi phạm quy tắc khiêm nhường ngữ",
  },
  inappropriate_context: {
    icon: "⚠️",
    label: "Không hợp ngữ cảnh / Thô tục",
    description: "Từ ngữ dịch mang tính xúc phạm, thô tục không phù hợp độ tuổi học viên",
    example: "Ví dụ: Dịch từ 'ヤバい' khen đồ ăn ngon thành từ chửi bậy",
  },
  other: {
    icon: "💬",
    label: "Góp ý khác",
    description: "Ý kiến đóng góp chung về chất lượng video và kiến thức bổ trợ",
    example: "Ví dụ: Đề xuất bổ sung ghi chú văn hóa hoặc sắc thái vùng miền",
  },
};

export function ReportCategoryModal({
  isOpen,
  onClose,
  selectedCategory,
  categoryCounts,
  onSelectCategory,
  totalReports,
}: ReportCategoryModalProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const categories: CategoryInfo[] = useMemo(() => {
    const keys = Object.keys(CATEGORY_PRESETS) as SubtitleReportCategory[];
    return keys.map((key) => {
      const preset = CATEGORY_PRESETS[key];
      const count = categoryCounts[key] || 0;
      const percentage = totalReports > 0 ? Math.round((count / totalReports) * 100) : 0;
      return {
        key,
        icon: preset.icon,
        label: preset.label,
        description: preset.description,
        example: preset.example,
        count,
        percentage,
      };
    });
  }, [categoryCounts, totalReports]);

  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return categories;
    const q = searchQuery.toLowerCase();
    return categories.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.example.toLowerCase().includes(q)
    );
  }, [categories, searchQuery]);

  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isOpen || !isMounted) return null;

  const handleSelect = (category: "all" | SubtitleReportCategory) => {
    onSelectCategory(category);
    onClose();
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-category-taxonomy-title"
      className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
    >
      {/* Click outside to close */}
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" onClick={onClose} />

      {/* Modal Card */}
      <div className="relative w-full max-w-3xl bg-white dark:bg-[#131c24] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col max-h-[88vh] overflow-hidden z-10 animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-[#a3c4ad] flex items-center justify-center font-bold">
              <Table2 className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="report-category-taxonomy-title"
                className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2"
              >
                Bảng phân loại lỗi báo cáo phụ đề
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:text-[#a3c4ad]">
                  {categories.length} phân loại
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Chọn một loại lỗi trong bảng để lọc nhanh các phản ánh liên quan
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Đóng bảng phân loại lỗi"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search inside table */}
        <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800/60 bg-white dark:bg-[#131c24]">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm nhanh theo loại lỗi (dịch sai, chính tả, timing, ngữ pháp)..."
              className="w-full h-10 pl-10 pr-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                aria-label="Xóa tìm kiếm"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Table Body Container */}
        <div className="flex-1 overflow-y-auto p-5">
          <div className="border border-slate-200/80 dark:border-slate-800/80 rounded-xl overflow-hidden shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100/70 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 text-[11px] font-bold uppercase tracking-wider border-b border-slate-200/80 dark:border-slate-800/80">
                  <th className="py-3 px-4">Loại lỗi phụ đề</th>
                  <th className="py-3 px-4 hidden sm:table-cell">Mô tả đặc điểm</th>
                  <th className="py-3 px-4 hidden md:table-cell">Ví dụ điển hình</th>
                  <th className="py-3 px-4 text-center">Số lượng</th>
                  <th className="py-3 px-4 text-right">Lựa chọn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs sm:text-sm">
                {/* Special Row: Tất cả loại lỗi */}
                {(!searchQuery || "tất cả loại lỗi".includes(searchQuery.toLowerCase())) && (
                  <tr
                    onClick={() => handleSelect("all")}
                    className={cn(
                      "cursor-pointer transition-colors duration-150 group",
                      selectedCategory === "all"
                        ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/15 font-semibold text-[#5B8267] dark:text-[#a3c4ad]"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-200"
                    )}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <span className="text-base">🌐</span>
                        <div>
                          <span className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-[#5B8267] transition-colors">
                            Tất cả loại lỗi
                          </span>
                          <span className="block text-[11px] text-slate-400 font-normal">
                            Toàn bộ báo cáo từ học viên
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 hidden sm:table-cell text-xs text-slate-500 dark:text-slate-400">
                      Hiển thị toàn bộ báo cáo không lọc theo danh mục
                    </td>
                    <td className="py-3 px-4 hidden md:table-cell text-xs text-slate-400">
                      Mọi vấn đề phụ đề trong hệ thống
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {totalReports}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {selectedCategory === "all" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#5B8267] text-white text-xs font-bold shadow-sm">
                          <Check className="w-3.5 h-3.5" />
                          Đang chọn
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 group-hover:bg-[#5B8267] group-hover:text-white group-hover:border-transparent transition-all"
                        >
                          Chọn
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </td>
                  </tr>
                )}

                {/* Category Rows */}
                {filteredCategories.map((item) => {
                  const isSelected = selectedCategory === item.key;

                  return (
                    <tr
                      key={item.key}
                      onClick={() => handleSelect(item.key)}
                      className={cn(
                        "cursor-pointer transition-colors duration-150 group",
                        isSelected
                          ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/15 font-semibold text-[#5B8267] dark:text-[#a3c4ad]"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-200"
                      )}
                    >
                      {/* Name */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <span className="text-base shrink-0">{item.icon}</span>
                          <div>
                            <span className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-[#5B8267] transition-colors">
                              {item.label}
                            </span>
                            <span className="block sm:hidden text-[11px] text-slate-400 font-normal">
                              {item.count} báo cáo
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Description */}
                      <td className="py-3 px-4 hidden sm:table-cell text-xs text-slate-500 dark:text-slate-400">
                        {item.description}
                      </td>

                      {/* Example */}
                      <td className="py-3 px-4 hidden md:table-cell text-xs text-slate-400 italic">
                        {item.example}
                      </td>

                      {/* Count & Percentage */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex flex-col items-center">
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {item.count}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {item.percentage}%
                          </span>
                        </div>
                      </td>

                      {/* Action */}
                      <td className="py-3 px-4 text-right">
                        {isSelected ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#5B8267] text-white text-xs font-bold shadow-sm">
                            <Check className="w-3.5 h-3.5" />
                            Đang chọn
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 group-hover:bg-[#5B8267] group-hover:text-white group-hover:border-transparent transition-all"
                          >
                            Chọn
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}

                {/* Empty State */}
                {filteredCategories.length === 0 && searchQuery && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Không tìm thấy loại lỗi nào khớp với từ khóa &ldquo;{searchQuery}&rdquo;.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200/80 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40 flex items-center justify-between gap-3 text-xs">
          <div className="text-slate-500 dark:text-slate-400">
            Tổng cộng: <strong className="text-slate-700 dark:text-slate-200">{categories.length}</strong> danh mục lỗi phụ đề
          </div>

          <div className="flex items-center gap-2">
            {selectedCategory !== "all" && (
              <button
                type="button"
                onClick={() => handleSelect("all")}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold transition-colors"
              >
                Bỏ lọc loại lỗi (Xem tất cả)
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 font-bold hover:bg-slate-900 dark:hover:bg-white transition-colors"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
