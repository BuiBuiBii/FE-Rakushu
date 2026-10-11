"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  ChevronRight,
  Home,
  ShieldCheck,
  ArrowRight,
  RotateCcw,
  Film,
  Sparkles,
  Inbox,
  Filter,
  ExternalLink,
} from "lucide-react";
import {
  IngestionRequest,
  IngestionRequestStatus,
  CopyrightStatus,
  mockIngestionRequests,
} from "@/types/curator-requests";

// Helper for user initials avatar fallback
function getInitials(name: string) {
  const parts = name.trim().split(" ");
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export default function CuratorRequestsQueuePage() {
  const [requests] = useState<IngestionRequest[]>(mockIngestionRequests);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"all" | IngestionRequestStatus>("all");
  const [copyrightFilter, setCopyrightFilter] = useState<"all" | CopyrightStatus>("all");

  // KPI Computations
  const stats = useMemo(() => {
    return {
      total: requests.length,
      pending: requests.filter((r) => r.status === "pending_review").length,
      processing: requests.filter((r) => r.status === "engine_processing").length,
      rejected: requests.filter((r) => r.status === "rejected").length,
    };
  }, [requests]);

  // Filtering
  const filteredRequests = useMemo(() => {
    return requests.filter((req) => {
      // Status
      if (statusFilter !== "all" && req.status !== statusFilter) return false;
      // Copyright
      if (copyrightFilter !== "all" && req.copyright.status !== copyrightFilter) return false;
      // Search
      if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase().trim();
        const matchNumber = req.requestNumber.toLowerCase().includes(q);
        const matchTitle = req.title.toLowerCase().includes(q);
        const matchLearner =
          req.learner.learnerName.toLowerCase().includes(q) ||
          req.learner.learnerEmail.toLowerCase().includes(q);
        const matchVideos = req.videos.some(
          (v) =>
            v.title.toLowerCase().includes(q) ||
            (v.japaneseTitle && v.japaneseTitle.toLowerCase().includes(q))
        );
        return matchNumber || matchTitle || matchLearner || matchVideos;
      }
      return true;
    });
  }, [requests, statusFilter, copyrightFilter, searchQuery]);

  const hasActiveFilters =
    statusFilter !== "all" || copyrightFilter !== "all" || searchQuery.trim() !== "";

  const resetFilters = () => {
    setStatusFilter("all");
    setCopyrightFilter("all");
    setSearchQuery("");
  };

  return (
    <div className="w-full space-y-6 text-slate-800 dark:text-slate-100 pb-12">
      {/* ── Breadcrumb Navigation ── */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap pb-1"
      >
        <Link
          href="/curator/videos"
          className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>Curator</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          Hàng đợi Yêu cầu Nạp Video (Flow 1: Ingestion)
        </span>
      </nav>

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
            Kiểm định Yêu cầu Nạp Video
            <span className="text-xs px-2.5 py-0.5 rounded-full font-mono font-medium bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
              Flow 1 • Digestion Intake
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-3xl">
            Thẩm định bản quyền sở hữu trí tuệ, đối soát hạn mức gói dịch vụ học viên (1 hoặc nhiều video),
            chọn chính sách bóc tách và kích hoạt AI Engine (Whisper Large-v3 &amp; GiNZA).
          </p>
        </div>
      </div>

      {/* ── Master KPI Metrics Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total */}
        <div className="p-4 rounded-xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Tổng yêu cầu nạp
            </p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {stats.total}
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
              Từ các gói dịch vụ học viên
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800/80 flex items-center justify-center text-slate-600 dark:text-slate-300">
            <Inbox className="w-5 h-5" />
          </div>
        </div>

        {/* Pending Review */}
        <div className="p-4 rounded-xl border border-[#5B8267]/40 bg-[#5B8267]/5 dark:bg-[#5B8267]/10 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[#5B8267] dark:text-[#7ba989]">
              Chờ thẩm định &amp; Kích hoạt
            </p>
            <p className="text-2xl font-bold text-[#5B8267] dark:text-[#7ba989] mt-1">
              {stats.pending} Cần xử lý
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Cần thẩm định bản quyền
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-[#5B8267]/20 flex items-center justify-center text-[#5B8267] dark:text-[#7ba989]">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        {/* Engine Processing */}
        <div className="p-4 rounded-xl border border-sky-400/30 bg-sky-500/5 dark:bg-sky-500/10 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
              Đang chạy AI Engine
            </p>
            <p className="text-2xl font-bold text-sky-700 dark:text-sky-300 mt-1">
              {stats.processing} Đang bóc tách
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
              Whisper &amp; GiNZA NLP
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-sky-500/15 flex items-center justify-center text-sky-600 dark:text-sky-400">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>

        {/* Flagged / Rejected */}
        <div className="p-4 rounded-xl border border-rose-400/30 bg-rose-500/5 dark:bg-rose-500/10 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-rose-700 dark:text-rose-400">
              Bị từ chối / Vi phạm
            </p>
            <p className="text-2xl font-bold text-rose-700 dark:text-rose-300 mt-1">
              {stats.rejected} Yêu cầu
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
              Vi phạm bản quyền sở hữu
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-rose-500/15 flex items-center justify-center text-rose-600 dark:text-rose-400">
            <XCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* ── Filters & Search Control Bar ── */}
      <div className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200/90 dark:border-slate-800/80 p-4 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 justify-between">
          {/* Search bar */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm theo mã REQ, tên học viên, tiêu đề video..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-lg focus:outline-none focus:border-[#5B8267] dark:focus:border-[#5B8267] text-slate-900 dark:text-white transition-colors"
            />
          </div>

          {/* Quick Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter */}
            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-lg px-2.5 py-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-xs text-slate-500 dark:text-slate-400">Trạng thái:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as "all" | IngestionRequestStatus)}
                className="bg-transparent text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="all">Tất cả</option>
                <option value="pending_review">Chờ thẩm định</option>
                <option value="engine_processing">Đang chạy AI Engine</option>
                <option value="rejected">Bị từ chối</option>
                <option value="completed">Đã hoàn tất</option>
              </select>
            </div>

            {/* Copyright Filter */}
            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-lg px-2.5 py-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-xs text-slate-500 dark:text-slate-400">Bản quyền:</span>
              <select
                value={copyrightFilter}
                onChange={(e) => setCopyrightFilter(e.target.value as "all" | CopyrightStatus)}
                className="bg-transparent text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="all">Tất cả</option>
                <option value="unverified">Chưa thẩm định</option>
                <option value="passed">Hợp lệ (Passed)</option>
                <option value="flagged">Vi phạm (Flagged)</option>
              </select>
            </div>

            {/* Reset Button */}
            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Đặt lại bộ lọc"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Đặt lại</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Table Queue View ── */}
      <div className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200/90 dark:border-slate-800/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50/80 dark:bg-[#0e161e]/80 border-b border-slate-200/90 dark:border-slate-800/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 whitespace-nowrap">
              <tr>
                <th className="py-3 pl-5 pr-3">Mã Yêu Cầu</th>
                <th className="py-3 px-3">Học viên &amp; Gói</th>
                <th className="py-3 px-3">Nội dung nạp</th>
                <th className="py-3 px-3">Thời lượng &amp; Dung lượng</th>
                <th className="py-3 px-3">Bản quyền</th>
                <th className="py-3 px-3">Trạng thái</th>
                <th className="py-3 pl-3 pr-5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-sans">
              {filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800/80 flex items-center justify-center text-slate-400">
                        <Inbox className="w-6 h-6" />
                      </div>
                      <p className="font-medium text-slate-700 dark:text-slate-300 text-sm">
                        Không tìm thấy yêu cầu nạp nào phù hợp
                      </p>
                      <p className="text-xs text-slate-400 max-w-sm">
                        Thử điều chỉnh lại từ khóa tìm kiếm hoặc đặt lại các bộ lọc trạng thái.
                      </p>
                      {hasActiveFilters && (
                        <button
                          onClick={resetFilters}
                          className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 rounded-lg bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Đặt lại bộ lọc</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredRequests.map((req) => {
                  const totalSeconds = req.videos.reduce((acc, v) => acc + v.durationSeconds, 0);
                  const totalMinutes = Math.round(totalSeconds / 60);
                  const totalSizeMb = (
                    req.videos.reduce((acc, v) => acc + v.fileSizeBytes, 0) /
                    (1024 * 1024)
                  ).toFixed(1);

                  return (
                    <tr
                      key={req.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-[#1a2632]/50 transition-colors group"
                    >
                      {/* Mã Yêu Cầu */}
                      <td className="py-3.5 pl-5 pr-3 align-middle whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="font-mono font-bold text-xs text-slate-900 dark:text-white">
                            {req.requestNumber}
                          </span>
                          <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                            {new Date(req.createdAt).toLocaleDateString("vi-VN", {
                              hour: "2-digit",
                              minute: "2-digit",
                              day: "2-digit",
                              month: "2-digit",
                            })}
                          </span>
                        </div>
                      </td>

                      {/* Học viên & Gói */}
                      <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 bg-slate-200 dark:bg-slate-700 flex items-center justify-center font-bold text-xs text-slate-600 dark:text-slate-200">
                            {req.learner.learnerAvatar ? (
                              <img
                                src={req.learner.learnerAvatar}
                                alt={req.learner.learnerName}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              getInitials(req.learner.learnerName)
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs">
                                {req.learner.learnerName}
                              </span>
                              <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                                {req.learner.packageTier}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">
                              {req.learner.learnerEmail}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Nội dung nạp (1-N Video) */}
                      <td className="py-3.5 px-3 align-middle">
                        <div className="max-w-xs space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${
                                req.videos.length > 1
                                  ? "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-400/30"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                              }`}
                            >
                              <Film className="w-3 h-3 shrink-0" />
                              {req.videos.length === 1 ? "1 Video" : `${req.videos.length} Videos`}
                            </span>
                            <span className="text-[10px] text-slate-400 whitespace-nowrap">
                              {req.videos[0]?.category}
                            </span>

                            {/* Source Platform Badge / Link */}
                            {req.copyright.originalSourceUrl ? (
                              <a
                                href={req.copyright.originalSourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-800/60 hover:underline shrink-0"
                                title={`Mở liên kết gốc trên ${req.copyright.sourcePlatform}`}
                              >
                                <span>{req.copyright.sourcePlatform}</span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            ) : (
                              <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 shrink-0">
                                {req.copyright.sourcePlatform}
                              </span>
                            )}
                          </div>

                          <p className="font-medium text-xs text-slate-800 dark:text-slate-200 truncate" title={req.videos[0]?.title}>
                            {req.videos[0]?.title}
                          </p>
                        </div>
                      </td>

                      {/* Thời lượng & Dung lượng */}
                      <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                        <div className="flex flex-col text-xs text-slate-600 dark:text-slate-400 font-mono">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            ~{totalMinutes} phút ({totalSeconds}s)
                          </span>
                          <span className="text-[11px] text-slate-400 dark:text-slate-500">
                            {totalSizeMb} MB
                          </span>
                        </div>
                      </td>

                      {/* Bản quyền (gọn gàng, không xuống hàng) */}
                      <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                        {req.copyright.status === "passed" && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
                            <CheckCircle2 className="w-3 h-3" />
                            Hợp lệ
                          </span>
                        )}
                        {req.copyright.status === "unverified" && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-400/30">
                            <AlertTriangle className="w-3 h-3" />
                            Chưa duyệt
                          </span>
                        )}
                        {req.copyright.status === "flagged" && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-400/30">
                            <XCircle className="w-3 h-3" />
                            Vi phạm
                          </span>
                        )}
                      </td>

                      {/* Trạng thái Yêu Cầu */}
                      <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                        {req.status === "pending_review" && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-400/30">
                            <Clock className="w-3 h-3" />
                            Chờ kiểm định
                          </span>
                        )}
                        {req.status === "engine_processing" && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-400/30 animate-pulse">
                            <Sparkles className="w-3 h-3" />
                            AI Đang xử lý
                          </span>
                        )}
                        {req.status === "rejected" && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-400/30">
                            <XCircle className="w-3 h-3" />
                            Bị từ chối
                          </span>
                        )}
                        {req.status === "completed" && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
                            <CheckCircle2 className="w-3 h-3" />
                            Đã bóc tách xong
                          </span>
                        )}
                      </td>

                      {/* Thao tác */}
                      <td className="py-3.5 pl-3 pr-5 text-right align-middle whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {req.status === "completed" && req.videos[0]?.id && (
                            <Link
                              href={`/curator/videos/${req.videos[0].id}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#2E90D9]/15 text-[#2E90D9] hover:bg-[#2E90D9]/25 border border-[#2E90D9]/30 transition-all shadow-xs"
                              title="Chuyển thẳng tới Subtitle Studio để kiểm định phụ đề"
                            >
                              <span>Vào Studio</span>
                              <ExternalLink className="w-3 h-3" />
                            </Link>
                          )}

                          <Link
                            href={`/curator/requests/${req.id}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] active:scale-[0.98] transition-all shadow-sm"
                          >
                            <span>Kiểm duyệt</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
