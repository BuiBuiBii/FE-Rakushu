"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  Flame,
  MessageSquare,
  RotateCcw,
  Search,
  Sparkles,
  Users,
  Video,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { curationApi } from "@/api/curation.api";
import {
  CuratorOovStatDto,
  CuratorOovStatStatus,
  PaginatedList,
  ReportStatus,
} from "@/types/curation";
import { CuratorReportStatusBadge } from "@/components/curator/curator-report-status-badge";
import {
  formatDateTimeVi,
  renderHighlightedSentence,
} from "@/lib/curation-helpers";
import { getApiErrorMessage } from "@/lib/api-error";

interface CuratorOovStatsPanelProps {
  onQuickInspect: (reportId: string) => void;
  activeDrawerId: string | null;
  refreshTrigger?: number;
}

const STATUS_TABS: Array<{ id: CuratorOovStatStatus; label: string }> = [
  { id: "Open", label: "Đang mở" },
  { id: "Collecting", label: "Đang gom (<3)" },
  { id: "Pending", label: "Chờ xử lý" },
  { id: "InReview", label: "Đang thẩm định" },
  { id: "Resolved", label: "Đã xử lý" },
  { id: "Dismissed", label: "Đã bác bỏ" },
  { id: "All", label: "Tất cả" },
];

const REPORT_STATUS_SET = new Set<string>([
  "Pending",
  "InReview",
  "Resolved",
  "Dismissed",
]);

export function CuratorOovStatsPanel({
  onQuickInspect,
  activeDrawerId,
  refreshTrigger = 0,
}: CuratorOovStatsPanelProps) {
  const [statusFilter, setStatusFilter] = useState<CuratorOovStatStatus>("Open");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [data, setData] = useState<PaginatedList<CuratorOovStatDto> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchOovStats = useCallback(async () => {
    const seq = ++seqRef.current;
    setIsLoading(true);
    setError(null);
    try {
      const res = await curationApi.getOovStats({
        status: statusFilter,
        search: debouncedSearch || undefined,
        page,
        pageSize,
      });
      if (seqRef.current !== seq) return;
      setData(res);
    } catch (err: unknown) {
      if (seqRef.current !== seq) return;
      const msg =
        getApiErrorMessage(err) ||
        "Không thể tải bảng thống kê ưu tiên OOV. Vui lòng thử lại!";
      setError(msg);
      toast.error(msg);
    } finally {
      if (seqRef.current === seq) {
        setIsLoading(false);
      }
    }
  }, [statusFilter, debouncedSearch, page]);

  useEffect(() => {
    fetchOovStats();
  }, [fetchOovStats, refreshTrigger]);

  const items = data?.items || [];
  const totalCount = data?.totalCount ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const returnToOovUrl = encodeURIComponent("/curator/reports?tab=oov-stats");

  return (
    <section className="space-y-4">
      {/* Scope & Filter Control Bar */}
      <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2D3436] dark:text-slate-100">
                <Flame className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Bảng xếp hạng ưu tiên từ mới (OOV) theo vị trí ký tự</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45 text-[11px] font-bold">
                <Sparkles className="w-3 h-3" />
                <span>Chỉ thống kê Video Tuyển chọn (Curated)</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Gom nhóm các báo cáo OOV cùng câu thoại và cùng khoảng ký tự{" "}
              <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                [start, end)
              </code>
              , xếp hạng theo số lượt báo cáo giảm dần để ưu tiên bổ sung từ điển. Video cá nhân của học viên được tách riêng.
            </p>
          </div>

          {/* Search box */}
          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm tên video, câu thoại, từ OOV..."
              className="w-full pl-8 pr-8 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#18232e] text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] focus:ring-1 focus:ring-[#5B8267]"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Status Filter Chips */}
        <div className="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-1.5 flex-wrap">
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.id);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#5B8267] text-white shadow-2xs"
                      : "bg-slate-100 dark:bg-[#18232e] text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <span className="font-mono text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700 text-[#5B8267] dark:text-[#b5dec0]">
            {totalCount} cụm OOV
          </span>
        </div>
      </div>

      {/* Content Area */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 space-y-3 animate-pulse"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="h-6 w-48 rounded bg-slate-200 dark:bg-slate-700" />
                <div className="h-6 w-28 rounded-full bg-slate-200 dark:bg-slate-700" />
              </div>
              <div className="h-5 w-3/4 rounded bg-slate-200/80 dark:bg-slate-700/80" />
              <div className="h-4 w-1/2 rounded bg-slate-100 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="bg-white dark:bg-[#151f28] border border-rose-200 dark:border-rose-900/60 rounded-2xl p-10 text-center space-y-3">
          <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
            {error}
          </p>
          <button
            type="button"
            onClick={fetchOovStats}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#18232e] text-xs font-semibold text-[#5B8267] dark:text-[#84b291] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Thử lại</span>
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white dark:bg-[#151f28] border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-2.5">
          <p className="text-sm font-bold text-[#2D3436] dark:text-slate-200">
            Chưa có cụm OOV nào trong bộ lọc này
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            Khi học viên khoanh vùng báo cáo từ mới (OOV) trên các video Tuyển chọn, các cụm trùng vị trí ký tự sẽ tự động gom nhóm và xếp hạng ưu tiên tại đây.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => {
            const rank = (page - 1) * pageSize + idx + 1;
            const isDrawerOpen = Boolean(
              item.activeReportId && item.activeReportId === activeDrawerId
            );
            const studioHref = `/curator/videos/${item.videoId}?t=${encodeURIComponent(
              String(Math.max(0, Number(item.startTimeSeconds.toFixed(2))))
            )}&returnTo=${returnToOovUrl}`;

            const rankClass =
              rank === 1
                ? "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300/80 dark:border-amber-700"
                : rank <= 3
                ? "bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#3f5e48] dark:text-[#98c6a6] border-[#5B8267]/30"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700";

            return (
              <article
                key={`${item.segmentId}-${item.startCharIndex}-${item.endCharIndex}`}
                className={`bg-white dark:bg-[#151f28] border rounded-2xl p-4 sm:p-5 shadow-xs space-y-3.5 transition-all ${
                  isDrawerOpen
                    ? "border-[#5B8267] ring-1 ring-[#5B8267]/25"
                    : "border-slate-200/90 dark:border-slate-800 hover:border-[#5B8267]/45"
                }`}
              >
                {/* Row 1: Rank + OOV Word + Char Index + Frequency + Escalation Status */}
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap min-w-0">
                    <span
                      className={`inline-flex items-center justify-center min-w-[2.1rem] px-2 py-0.5 rounded-lg border font-mono text-xs font-black ${rankClass}`}
                    >
                      #{rank}
                    </span>

                    <span className="font-japanese text-base font-black text-[#2D3436] dark:text-white px-2.5 py-0.5 rounded-lg bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/30">
                      「{item.oovText || "—"}」
                    </span>

                    <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                      Index {item.startCharIndex}–{item.endCharIndex}
                    </span>

                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-900 text-[11px] font-bold">
                      <Users className="w-3 h-3" />
                      <span>
                        {item.reportCount} lượt · {item.uniqueLearnerCount} học viên
                      </span>
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {REPORT_STATUS_SET.has(item.reportStatus) ? (
                      <CuratorReportStatusBadge
                        status={item.reportStatus as ReportStatus}
                        size="sm"
                      />
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800 text-[11px] font-bold">
                        <Clock className="w-3 h-3" />
                        <span>Đang gom ({item.reportCount}/3)</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Row 2: Highlighted Japanese Sentence & Vietnamese Subtitle */}
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <p className="font-japanese text-sm sm:text-base font-bold text-[#2D3436] dark:text-slate-100 leading-relaxed">
                    {renderHighlightedSentence(
                      item.sentenceJp,
                      item.oovText,
                      item.startCharIndex,
                      item.endCharIndex
                    )}
                  </p>
                  {item.subtitleVn && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.subtitleVn}
                    </p>
                  )}
                </div>

                {/* Row 3: Sample Learner Feedbacks (if any) */}
                {item.sampleFeedbacks.length > 0 && (
                  <div className="flex items-start gap-2 text-[11.5px] text-slate-600 dark:text-slate-300">
                    <MessageSquare className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#84b291] shrink-0 mt-0.5" />
                    <div className="flex flex-wrap gap-1.5 min-w-0">
                      {item.sampleFeedbacks.map((fb, fbIdx) => (
                        <span
                          key={fbIdx}
                          className="px-2.5 py-1 rounded-lg bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70 text-[11px] leading-snug"
                        >
                          &ldquo;{fb}&rdquo;
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Row 4: Video Metadata + Direct Actions */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2.5 flex-wrap text-[11px] text-slate-500 dark:text-slate-400 min-w-0">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200 truncate max-w-xs sm:max-w-md">
                      <Video className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
                      <span className="truncate">{item.videoTitle}</span>
                    </span>
                    <span className="font-mono font-bold text-[#5B8267] dark:text-[#b5dec0] px-2 py-0.5 rounded bg-[#5B8267]/10 dark:bg-[#5B8267]/20">
                      {item.timestampFormatted}
                    </span>
                    <span className="font-mono">
                      Gần nhất: {formatDateTimeVi(item.lastReportedAt)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                    <Link
                      href={studioHref}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#18232e] hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      <ExternalLink className="w-3 h-3 text-[#5B8267] dark:text-[#b5dec0]" />
                      <span>Mở Video Studio</span>
                    </Link>

                    {item.activeReportId && (
                      <>
                        <button
                          type="button"
                          onClick={() => onQuickInspect(item.activeReportId!)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#18232e] hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]" />
                          <span>Xem nhanh vé</span>
                        </button>
                        <Link
                          href={`/curator/reports/${item.activeReportId}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-[11px] font-bold transition-colors shadow-2xs"
                        >
                          <span>Thẩm định vé</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl px-4 py-3 flex items-center justify-between gap-2 text-xs shadow-xs">
          <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">
            Trang {page} / {totalPages} • Tổng {totalCount} cụm OOV
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={!data?.hasPreviousPage || isLoading}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#18232e] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Trước</span>
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              disabled={!data?.hasNextPage || isLoading}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#18232e] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <span>Sau</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
