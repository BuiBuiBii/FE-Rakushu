"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Filter,
  ExternalLink,
  Volume2,
  Clock,
  Calendar,
  Sparkles,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
} from "lucide-react";
import { ShadowingHistoryItem } from "@/types/shadowing-analytics";
import { cn } from "@/lib/utils";

interface ShadowingHistoryTableProps {
  history: ShadowingHistoryItem[];
}

type SortField = "completedAt" | "overallScore" | "durationSeconds";
type SortOrder = "asc" | "desc";

export function ShadowingHistoryTable({ history }: ShadowingHistoryTableProps) {
  const router = useRouter();

  // Search, filter, sorting, pagination states
  const [searchQuery, setSearchQuery] = useState("");
  const [assessmentFilter, setAssessmentFilter] = useState<string>("ALL");
  const [gradeFilter, setGradeFilter] = useState<string>("ALL");
  const [sortField, setSortField] = useState<SortField>("completedAt");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  // Format Duration into mm:ss or Xm Ys
  const formatDuration = (seconds: number) => {
    if (!seconds || seconds <= 0) return "0s";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins === 0) return `${secs}s`;
    if (secs === 0) return `${mins}m`;
    return `${mins}m ${String(secs).padStart(2, "0")}s`;
  };

  // Format Timestamp: e.g. 18:50 · 20/11/2026
  const formatTimestamp = (isoDate: string) => {
    try {
      const d = new Date(isoDate);
      const hours = String(d.getHours()).padStart(2, "0");
      const mins = String(d.getMinutes()).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const year = d.getFullYear();
      return `${hours}:${mins} · ${day}/${month}/${year}`;
    } catch {
      return isoDate;
    }
  };

  // Filtered and Sorted History
  const filteredHistory = useMemo(() => {
    let result = [...history];

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (item) =>
          item.materialName.toLowerCase().includes(q) ||
          (item.materialJapaneseName && item.materialJapaneseName.toLowerCase().includes(q)) ||
          item.roleName.toLowerCase().includes(q)
      );
    }

    // Assessment type filter
    if (assessmentFilter !== "ALL") {
      result = result.filter((item) => item.assessmentType === assessmentFilter);
    }

    // Grade score filter matching F3 4-tier rubric
    if (gradeFilter === "PASS_80") {
      result = result.filter((item) => item.overallScore >= 80);
    } else if (gradeFilter === "UNDER_80") {
      result = result.filter((item) => item.overallScore >= 60 && item.overallScore < 80);
    } else if (gradeFilter === "UNDER_60") {
      result = result.filter((item) => item.overallScore >= 30 && item.overallScore < 60);
    } else if (gradeFilter === "UNDER_30") {
      result = result.filter((item) => item.overallScore < 30);
    }

    // Sorting
    result.sort((a, b) => {
      let valA: any = a[sortField];
      let valB: any = b[sortField];

      if (sortField === "completedAt") {
        valA = new Date(valA).getTime();
        valB = new Date(valB).getTime();
      }

      if (sortOrder === "asc") {
        return valA > valB ? 1 : -1;
      } else {
        return valA < valB ? 1 : -1;
      }
    });

    return result;
  }, [history, searchQuery, assessmentFilter, gradeFilter, sortField, sortOrder]);

  // Pagination slice
  const totalPages = Math.ceil(filteredHistory.length / pageSize) || 1;
  React.useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [currentPage, totalPages]);

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredHistory.slice(start, start + pageSize);
  }, [filteredHistory, currentPage, pageSize]);

  const handleSortToggle = (field: SortField) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
    setCurrentPage(1);
  };

  // Level 3 Navigation -> chuyển sang trang session Shadowing chính kèm attemptId
  const handleNavigateToAttempt = (sessionId: string, attemptId: string) => {
    router.push(`/shadowing/${sessionId}?attemptId=${encodeURIComponent(attemptId)}`);
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-4">
      {/* HEADER & FILTERS */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#5B8267]/15 border border-[#5B8267]/30 text-[#5B8267] dark:text-[#7ca889] flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              Lịch sử tất cả các bài đã luyện tập
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Chi tiết từng bài thu âm, điểm phát âm, ngữ điệu và liên kết nghe lại
            </p>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-wrap">
          {/* Search Input */}
          <div className="relative min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Tìm theo bài học, vai..."
              className="w-full bg-slate-50 dark:bg-[#0b1017] border border-slate-200 dark:border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-hidden focus:border-[#5B8267] transition-all min-h-[36px]"
            />
          </div>

          {/* Assessment Filter */}
          <div className="flex items-center gap-1.5">
            <select
              value={assessmentFilter}
              onChange={(e) => {
                setAssessmentFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-slate-50 dark:bg-[#0b1017] border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-hidden focus:border-[#5B8267] transition-all min-h-[36px] cursor-pointer"
            >
              <option value="ALL">Mọi hình thức chấm</option>
              <option value="Automated">AI Auto</option>
              <option value="CuratorReevaluation">Curator thẩm định</option>
            </select>

            {/* Grade Filter */}
            <select
              value={gradeFilter}
              onChange={(e) => {
                setGradeFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-slate-50 dark:bg-[#0b1017] border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-hidden focus:border-[#5B8267] transition-all min-h-[36px] cursor-pointer"
            >
              <option value="ALL">Mọi mức điểm</option>
              <option value="PASS_80">Đạt chuẩn (≥ 80đ) - Pass</option>
              <option value="UNDER_80">Dưới 80đ (60 - 79đ)</option>
              <option value="UNDER_60">Dưới 60đ (30 - 59đ)</option>
              <option value="UNDER_30">Dưới 30đ (&lt; 30đ)</option>
            </select>
          </div>
        </div>
      </div>

      {/* TABLE / DATA VIEW */}
      {filteredHistory.length === 0 ? (
        <div className="w-full py-10 flex flex-col items-center justify-center text-center p-6 rounded-xl bg-slate-50 dark:bg-[#0b1017] border border-slate-200 dark:border-slate-800 space-y-2">
          <HelpCircle className="w-7 h-7 text-slate-400 mb-1" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Không tìm thấy bài luyện tập nào
          </p>
          <p className="text-xs text-slate-500 max-w-sm">
            Không có kết quả nào khớp với bộ lọc hoặc từ khóa tìm kiếm hiện tại. Hãy thử chọn lại bộ lọc.
          </p>
          {(searchQuery || assessmentFilter !== "ALL" || gradeFilter !== "ALL") && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setAssessmentFilter("ALL");
                setGradeFilter("ALL");
                setCurrentPage(1);
              }}
              className="mt-2.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ca889] border border-[#5B8267]/30 hover:bg-[#5B8267]/25 transition-all cursor-pointer min-h-[34px]"
            >
              Xóa bộ lọc tìm kiếm
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left border-collapse table-fixed min-w-[960px]">
              <colgroup>
                <col className="w-[24%] min-w-[200px]" />
                <col className="w-[12%] min-w-[105px]" />
                <col className="w-[13%] min-w-[125px]" />
                <col className="w-[9%] min-w-[85px]" />
                <col className="w-[13%] min-w-[125px]" />
                <col className="w-[8%] min-w-[80px]" />
                <col className="w-[8%] min-w-[80px]" />
                <col className="w-[13%] min-w-[145px]" />
              </colgroup>
              <thead>
                <tr className="bg-slate-50 dark:bg-[#0b1017] border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider h-[42px]">
                  <th scope="col" className="py-2.5 px-3.5">
                    Bài học / Video
                  </th>
                  <th scope="col" className="py-2.5 px-3">
                    Vai đóng (Role)
                  </th>
                  <th scope="col" className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => handleSortToggle("completedAt")}
                      className={cn(
                        "inline-flex items-center gap-1 transition-colors cursor-pointer select-none",
                        sortField === "completedAt"
                          ? "text-[#5B8267] dark:text-[#7ca889] font-bold"
                          : "hover:text-slate-900 dark:hover:text-white"
                      )}
                    >
                      <span>Thời gian</span>
                      {sortField === "completedAt" ? (
                        sortOrder === "asc" ? (
                          <ArrowUp className="w-3 h-3 text-[#5B8267] dark:text-[#7ca889] shrink-0" />
                        ) : (
                          <ArrowDown className="w-3 h-3 text-[#5B8267] dark:text-[#7ca889] shrink-0" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 opacity-40 shrink-0" />
                      )}
                    </button>
                  </th>
                  <th scope="col" className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => handleSortToggle("durationSeconds")}
                      className={cn(
                        "inline-flex items-center gap-1 transition-colors cursor-pointer select-none",
                        sortField === "durationSeconds"
                          ? "text-[#5B8267] dark:text-[#7ca889] font-bold"
                          : "hover:text-slate-900 dark:hover:text-white"
                      )}
                    >
                      <span>Thời lượng</span>
                      {sortField === "durationSeconds" ? (
                        sortOrder === "asc" ? (
                          <ArrowUp className="w-3 h-3 text-[#5B8267] dark:text-[#7ca889] shrink-0" />
                        ) : (
                          <ArrowDown className="w-3 h-3 text-[#5B8267] dark:text-[#7ca889] shrink-0" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 opacity-40 shrink-0" />
                      )}
                    </button>
                  </th>
                  <th scope="col" className="py-2.5 px-3">
                    Điểm chi tiết
                  </th>
                  <th scope="col" className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => handleSortToggle("overallScore")}
                      className={cn(
                        "inline-flex items-center gap-1 transition-colors cursor-pointer select-none",
                        sortField === "overallScore"
                          ? "text-[#5B8267] dark:text-[#7ca889] font-bold"
                          : "hover:text-slate-900 dark:hover:text-white"
                      )}
                    >
                      <span>Tổng điểm</span>
                      {sortField === "overallScore" ? (
                        sortOrder === "asc" ? (
                          <ArrowUp className="w-3 h-3 text-[#5B8267] dark:text-[#7ca889] shrink-0" />
                        ) : (
                          <ArrowDown className="w-3 h-3 text-[#5B8267] dark:text-[#7ca889] shrink-0" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 opacity-40 shrink-0" />
                      )}
                    </button>
                  </th>
                  <th scope="col" className="py-2.5 px-3">
                    Hình thức
                  </th>
                  <th scope="col" className="py-2.5 px-3 text-center">
                    Hành động
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                {paginatedItems.map((item) => {
                  const isCurator = item.assessmentType === "CuratorReevaluation";

                  return (
                    <tr
                      key={item.attemptId}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors group h-[62px]"
                    >
                      {/* CỘT 1: Bài học / Video */}
                      <td className="py-2.5 px-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[#5B8267] dark:text-[#7ca889] flex items-center justify-center shrink-0">
                            <Volume2 className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            {item.materialJapaneseName ? (
                              <div className="space-y-0.5">
                                <p className="font-bold text-slate-900 dark:text-slate-100 font-japanese leading-snug text-[13px] truncate">
                                  {item.materialJapaneseName}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-none truncate">
                                  ({item.materialName})
                                </p>
                              </div>
                            ) : (
                              <p className="font-bold text-slate-900 dark:text-slate-100 font-japanese text-[13px] truncate">
                                {item.materialName}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* CỘT 2: Vai đóng (Role) */}
                      <td className="py-2.5 px-3">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-[#0b1017] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 truncate max-w-full">
                          {item.roleName}
                        </span>
                      </td>

                      {/* CỘT 3: Thời gian */}
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {formatTimestamp(item.completedAt)}
                      </td>

                      {/* CỘT 4: Thời lượng */}
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 tabular-nums font-medium whitespace-nowrap">
                        {formatDuration(item.durationSeconds)}
                      </td>

                      {/* CỘT 5: Điểm chi tiết (Phát âm | Ngữ điệu) */}
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2.5 text-[11px]">
                          <span className="text-sky-600 dark:text-sky-400 tabular-nums">
                            Âm: <strong className="font-bold text-slate-800 dark:text-slate-200">{item.accuracyScore.toFixed(0)}đ</strong>
                          </span>
                          <span className="text-slate-300 dark:text-slate-700">|</span>
                          <span className="text-amber-600 dark:text-amber-400 tabular-nums">
                            Pitch: <strong className="font-bold text-slate-800 dark:text-slate-200">{item.pitchScore.toFixed(0)}đ</strong>
                          </span>
                        </div>
                      </td>

                      {/* CỘT 6: Tổng điểm (4 Tiers matching F3 getScoreTier) */}
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center px-2 py-0.5 rounded-md text-xs font-extrabold tabular-nums border",
                            item.overallScore >= 80
                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                              : item.overallScore >= 60
                              ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30"
                              : item.overallScore >= 30
                              ? "bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30"
                              : "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30"
                          )}
                        >
                          {item.overallScore.toFixed(1)}đ
                        </span>
                      </td>

                      {/* CỘT 7: Hình thức chấm */}
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-bold border",
                            isCurator
                              ? "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30"
                              : "bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ca889] border-[#5B8267]/30"
                          )}
                        >
                          {isCurator ? (
                            <>
                              <UserCheck className="w-3 h-3" />
                              <span>Curator</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3 h-3" />
                              <span>AI Auto</span>
                            </>
                          )}
                        </span>
                      </td>

                      {/* CỘT 8: Hành động (Action) - Căn giữa cân đối */}
                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleNavigateToAttempt(item.sessionId, item.attemptId)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4d6f57] text-white shadow-xs transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer min-h-[36px]"
                        >
                          <span>Xem chi tiết</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* THANH PHÂN TRANG (ĐỒNG BỘ 100% GIAO DIỆN SRS) */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/80 px-1 text-xs text-slate-500 dark:text-slate-400 mt-auto">
            <span>
              Đang hiển thị{" "}
              <strong className="text-slate-800 dark:text-slate-200">
                {(currentPage - 1) * pageSize + 1} –{" "}
                {Math.min(currentPage * pageSize, filteredHistory.length)}
              </strong>{" "}
              / {filteredHistory.length} bài luyện
            </span>

            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Trang trước</span>
                </button>

                <span className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-mono font-bold text-slate-800 dark:text-slate-200">
                  {currentPage} / {totalPages}
                </span>

                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold transition-colors cursor-pointer"
                >
                  <span>Trang sau</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
