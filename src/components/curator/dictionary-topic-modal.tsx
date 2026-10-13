"use client";

import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { X, Search, Table2, Check, Sparkles, Hash, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface DictionaryTopicModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedTag: string;
  tagCounts: Record<string, number>;
  onSelectTag: (tag: string) => void;
  totalWords: number;
}

interface TopicInfo {
  tag: string;
  icon: string;
  category: string;
  description: string;
  count: number;
  percentage: number;
}

const TOPIC_PRESETS: Record<string, { icon: string; category: string; description: string }> = {
  Slang: {
    icon: "⚡",
    category: "Khẩu ngữ & Giới trẻ",
    description: "Tiếng lóng & khẩu ngữ hiện đại của giới trẻ Nhật Bản",
  },
  "Gen Z": {
    icon: "✨",
    category: "Trào lưu mạng",
    description: "Ngôn ngữ thế hệ mới, trào lưu mạng xã hội (TikTok, X, Instagram)",
  },
  Anime: {
    icon: "🎌",
    category: "Văn hóa đại chúng",
    description: "Thuật ngữ phổ biến trong Anime, Manga, Light Novel",
  },
  "Đời thường": {
    icon: "☕",
    category: "Đời sống hàng ngày",
    description: "Giao tiếp sinh hoạt hàng ngày, khẩu ngữ thông tục",
  },
  "Net-slang": {
    icon: "💬",
    category: "Trào lưu mạng",
    description: "Từ lóng bắt nguồn từ diễn đàn 2ch, 5ch, mạng xã hội",
  },
  Gaming: {
    icon: "🎮",
    category: "Giải trí & Game",
    description: "Thuật ngữ trò chơi điện tử, stream game, esports",
  },
  Otaku: {
    icon: "🌸",
    category: "Văn hóa đại chúng",
    description: "Văn hóa thần tượng (Idol), wibu, cosplay, doujinshi",
  },
  Keigo: {
    icon: "🙇",
    category: "Trang trọng & Công sở",
    description: "Kính ngữ, khiêm nhường ngữ và văn phong công sở trang trọng",
  },
  "Kansai-ben": {
    icon: "🏮",
    category: "Phương ngữ địa phương",
    description: "Phương ngữ vùng Kansai (Osaka, Kyoto, Kobe)",
  },
};

export function DictionaryTopicModal({
  isOpen,
  onClose,
  selectedTag,
  tagCounts,
  onSelectTag,
  totalWords,
}: DictionaryTopicModalProps) {
  const [searchQuery, setSearchQuery] = useState("");

  // Process available tags into structured array
  const topics: TopicInfo[] = useMemo(() => {
    const keys = Object.keys(tagCounts).filter((k) => k !== "all");
    return keys.map((tag) => {
      const preset = TOPIC_PRESETS[tag] || {
        icon: "🏷️",
        category: "Chủ đề phân loại",
        description: `Các từ vựng và ngữ cảnh thuộc nhãn "${tag}"`,
      };
      const count = tagCounts[tag] || 0;
      const percentage = totalWords > 0 ? Math.round((count / totalWords) * 100) : 0;

      return {
        tag,
        icon: preset.icon,
        category: preset.category,
        description: preset.description,
        count,
        percentage,
      };
    });
  }, [tagCounts, totalWords]);

  // Filter topics by search query
  const filteredTopics = useMemo(() => {
    if (!searchQuery.trim()) return topics;
    const q = searchQuery.toLowerCase();
    return topics.filter(
      (item) =>
        item.tag.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
    );
  }, [topics, searchQuery]);

  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isOpen || !isMounted) return null;

  const handleSelect = (tag: string) => {
    onSelectTag(tag);
    onClose();
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="topic-taxonomy-title"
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
                id="topic-taxonomy-title"
                className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2"
              >
                Bảng danh mục chủ đề từ điển
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:text-[#a3c4ad]">
                  {topics.length} chủ đề
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Chọn chủ đề trong bảng để lọc nhanh các từ vựng liên quan
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Đóng bảng chủ đề"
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
              placeholder="Tìm nhanh theo tên chủ đề, phân nhóm hoặc mô tả..."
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
                  <th className="py-3 px-4">Chủ đề / Thẻ tag</th>
                  <th className="py-3 px-4 hidden sm:table-cell">Phân nhóm</th>
                  <th className="py-3 px-4 hidden md:table-cell">Mô tả & Bối cảnh</th>
                  <th className="py-3 px-4 text-center">Số từ</th>
                  <th className="py-3 px-4 text-right">Lựa chọn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs sm:text-sm">
                {/* Special Row: Tất cả chủ đề */}
                {(!searchQuery || "tất cả chủ đề".includes(searchQuery.toLowerCase())) && (
                  <tr
                    onClick={() => handleSelect("all")}
                    className={cn(
                      "cursor-pointer transition-colors duration-150 group",
                      selectedTag === "all"
                        ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/15 font-semibold text-[#5B8267] dark:text-[#a3c4ad]"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-200"
                    )}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <span className="text-base">🌐</span>
                        <div>
                          <span className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-[#5B8267] transition-colors">
                            Tất cả chủ đề
                          </span>
                          <span className="block text-[11px] text-slate-400 font-normal">
                            Mặc định toàn bộ kho từ
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 hidden sm:table-cell">
                      <span className="inline-block px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                        Toàn hệ thống
                      </span>
                    </td>
                    <td className="py-3 px-4 hidden md:table-cell text-xs text-slate-500 dark:text-slate-400">
                      Hiển thị toàn bộ từ vựng trong kho tri thức không giới hạn theo nhãn
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {totalWords}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {selectedTag === "all" ? (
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

                {/* Topic Rows */}
                {filteredTopics.map((item) => {
                  const isSelected = selectedTag === item.tag;

                  return (
                    <tr
                      key={item.tag}
                      onClick={() => handleSelect(item.tag)}
                      className={cn(
                        "cursor-pointer transition-colors duration-150 group",
                        isSelected
                          ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/15 font-semibold text-[#5B8267] dark:text-[#a3c4ad]"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-200"
                      )}
                    >
                      {/* Topic Name */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <span className="text-base shrink-0">{item.icon}</span>
                          <div>
                            <span className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-[#5B8267] transition-colors">
                              {item.tag}
                            </span>
                            <span className="block sm:hidden text-[11px] text-slate-400 font-normal">
                              {item.category}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3 px-4 hidden sm:table-cell">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/80 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                          {item.category}
                        </span>
                      </td>

                      {/* Description */}
                      <td className="py-3 px-4 hidden md:table-cell text-xs text-slate-500 dark:text-slate-400">
                        {item.description}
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

                {/* Empty Search State */}
                {filteredTopics.length === 0 && searchQuery && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Không tìm thấy chủ đề nào khớp với từ khóa &ldquo;{searchQuery}&rdquo;.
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
            Tổng cộng: <strong className="text-slate-700 dark:text-slate-200">{topics.length}</strong> chủ đề phân loại
          </div>

          <div className="flex items-center gap-2">
            {selectedTag !== "all" && (
              <button
                type="button"
                onClick={() => handleSelect("all")}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold transition-colors"
              >
                Bỏ lọc chủ đề (Xem tất cả)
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
