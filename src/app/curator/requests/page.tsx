"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  ChevronRight,
  ChevronLeft,
  Home,
  ShieldCheck,
  ArrowRight,
  RotateCcw,
  RotateCw,
  Film,
  Sparkles,
  Inbox,
  Filter,
  Loader2,
} from "lucide-react";
import {
  IngestionRequest,
  IngestionRequestStatus,
  CopyrightStatus,
  mockIngestionRequests,
} from "@/types/curator-requests";
import { mapLearnerVideoToIngestionRequest } from "@/services/curator-requests-mapper";
import { videoApi } from "@/api";
import { LearnerVideoItem, GetLearnerVideosParams } from "@/types/video-api";

// Helper for user initials avatar fallback
function getInitials(name: string) {
  const parts = name.trim().split(" ");
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export default function CuratorRequestsQueuePage() {
  const [requests, setRequests] = useState<IngestionRequest[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Pagination state from API GET /api/videos
  const [pagination, setPagination] = useState({
    pageNumber: 1,
    pageSize: 10,
    totalPages: 1,
    totalCount: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  });

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"all" | IngestionRequestStatus>("all");
  const [copyrightFilter, setCopyrightFilter] = useState<"all" | CopyrightStatus>("all");
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleQuickApprove = async (id: string, title: string) => {
    setActionLoadingId(id);
    try {
      await videoApi.updateVideoStatus(id, { newStatus: "Processing" });
      setRequests((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, status: "engine_processing", copyright: { ...r.copyright, status: "passed" } } : r
        )
      );
      showToast(`✓ Đã tiếp nhận video 「${title}」! Đang kích hoạt xử lý AI (Processing).`);
    } catch (err: any) {
      console.error("Lỗi khi chuyển trạng thái sang Processing:", err?.response?.data || err);
      const data = err?.response?.data;
      const msg =
        (typeof data === "string" ? data : data?.message || data?.title) ||
        err?.message ||
        "Không thể cập nhật trạng thái lên máy chủ.";
      showToast(`⚠️ [HTTP ${err?.response?.status || "Lỗi"}]: ${msg}`);
      setRequests((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, status: "engine_processing", copyright: { ...r.copyright, status: "passed" } } : r
        )
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch data from GET /api/videos
  const fetchRequests = useCallback(
    async (page: number = 1, showRefresh: boolean = false) => {
      if (showRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setApiError(null);

      try {
        const params: GetLearnerVideosParams = {
          pageNumber: page,
          pageSize: pagination.pageSize,
        };

        if (debouncedSearch) {
          params.searchKey = debouncedSearch;
        }

        const data = await videoApi.getAllVideos(params);

        if (data && Array.isArray(data.items)) {
          if (data.items.length > 0) {
            const mapped: IngestionRequest[] = data.items.map((item: LearnerVideoItem) =>
              mapLearnerVideoToIngestionRequest(item)
            );
            setRequests(mapped);
          } else {
            setRequests([]);
          }
          setPagination((prev) => ({
            ...prev,
            pageNumber: data.pageNumber || page,
            totalPages: data.totalPages || 1,
            totalCount: data.totalCount || 0,
            hasNextPage: data.hasNextPage || false,
            hasPreviousPage: data.hasPreviousPage || false,
          }));
        } else {
          // Fallback mock nếu response rỗng
          setRequests(mockIngestionRequests);
        }
      } catch (err: any) {
        console.error("Lỗi khi gọi GET /api/videos:", err);
        const status = err?.response?.status;
        const statusText = err?.response?.statusText || "";
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          "Không thể kết nối đến máy chủ API.";
        setApiError(
          `[HTTP ${status || "Error"}${statusText ? ` - ${statusText}` : ""}]: ${msg}. Đang hiển thị dữ liệu giả định để kiểm thử giao diện.`
        );
        // Fallback to mock data on error so page does not break
        setRequests(mockIngestionRequests);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [pagination.pageSize, debouncedSearch]
  );

  // Trigger fetch when debouncedSearch or pagination changes
  useEffect(() => {
    fetchRequests(pagination.pageNumber);
  }, [fetchRequests, pagination.pageNumber]);

  // KPI Computations
  const stats = useMemo(() => {
    const total = pagination.totalCount > 0 ? pagination.totalCount : requests.length;
    return {
      total,
      pending: requests.filter((r) => r.status === "pending_review").length,
      processing: requests.filter((r) => r.status === "engine_processing").length,
      rejected: requests.filter((r) => r.status === "rejected").length,
    };
  }, [requests, pagination.totalCount]);

  // Client-side filtering for UI tabs (status & copyright)
  const filteredRequests = useMemo(() => {
    return requests.filter((req) => {
      // Status
      if (statusFilter !== "all" && req.status !== statusFilter) return false;
      // Copyright
      if (copyrightFilter !== "all" && req.copyright.status !== copyrightFilter) return false;
      return true;
    });
  }, [requests, statusFilter, copyrightFilter]);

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
          Hàng đợi Yêu cầu Nạp Video
        </span>
      </nav>

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
            Kiểm định Yêu cầu Nạp Video
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-3xl">
            Tiếp nhận và kiểm tra video do học viên yêu cầu nạp, xác minh bản quyền và chuyển tiếp xử lý phụ đề tự động.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => fetchRequests(pagination.pageNumber, true)}
            disabled={isLoading || isRefreshing}
            className="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer shadow-xs disabled:opacity-50 active:scale-95"
            title="Tải lại danh sách từ API GET /api/videos"
          >
            <RotateCw
              className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-[#5B8267]" : ""
                }`}
            />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {/* Thông báo lỗi nếu API gặp sự cố */}
      {apiError && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs flex items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{apiError}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchRequests(pagination.pageNumber, true)}
            className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold text-[11px] shrink-0 cursor-pointer transition-colors"
          >
            Thử lại
          </button>
        </div>
      )}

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
            <p className="text-xs font-medium text-sky-700 dark:text-sky-300">
              AI Pipeline Đang chạy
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
              placeholder="Tìm theo từ khóa (searchKey), tiêu đề video, tác giả..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-lg focus:outline-none focus:border-[#5B8267] dark:focus:border-[#5B8267] text-slate-900 dark:text-white transition-colors"
            />
          </div>

          {/* Quick Filters */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Status Filter */}
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Filter className="w-3.5 h-3.5" />
              <span>Trạng thái:</span>
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="text-xs bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-lg px-2.5 py-1.5 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="pending_review">Chờ kiểm định</option>
              <option value="engine_processing">AI Đang xử lý</option>
              <option value="completed">Đã hoàn thành</option>
              <option value="rejected">Bị từ chối</option>
            </select>

            {/* Copyright Filter */}
            <select
              value={copyrightFilter}
              onChange={(e) => setCopyrightFilter(e.target.value as any)}
              className="text-xs bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-lg px-2.5 py-1.5 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
            >
              <option value="all">Tất cả bản quyền</option>
              <option value="passed">Hợp lệ</option>
              <option value="unverified">Chưa kiểm định</option>
              <option value="flagged">Nghi vấn / Vi phạm</option>
            </select>

            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="text-xs text-[#5B8267] dark:text-[#7ba989] hover:underline flex items-center gap-1 ml-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Đặt lại</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Table Container ── */}
      <div className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200/90 dark:border-slate-800/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#111a22] text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3 pl-5 pr-3">Mã Yêu Cầu</th>
                <th className="py-3 px-3">Học Viên &amp; Gói</th>
                <th className="py-3 px-3">Nội Dung Yêu Cầu</th>
                <th className="py-3 px-3">Thời Lượng</th>
                <th className="py-3 px-3 text-center">Bản Quyền</th>
                <th className="py-3 px-3 text-center">Trạng Thái</th>
                <th className="py-3 pl-3 pr-5 text-center">Hành Động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <Loader2 className="w-7 h-7 text-[#5B8267] animate-spin" />
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                        Đang nạp danh sách yêu cầu từ máy chủ GET /api/videos...
                      </p>
                    </div>
                  </td>
                </tr>
              ) : filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <div className="flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 space-y-2">
                      <Inbox className="w-8 h-8 opacity-40" />
                      <p className="text-sm font-medium">Không tìm thấy yêu cầu nạp video nào</p>
                      {hasActiveFilters && (
                        <button
                          onClick={resetFilters}
                          className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 rounded-lg bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-colors cursor-pointer"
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
                      <td className="py-3.5 px-3 align-middle">
                        <div className="flex items-center gap-2.5 min-w-0">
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
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs truncate">
                                {req.learner.learnerName}
                              </span>
                              <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shrink-0">
                                {req.learner.packageTier}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 dark:text-slate-500 font-mono truncate">
                              {req.learner.learnerEmail}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Nội dung nạp (1-N Video) */}
                      <td className="py-3.5 px-3 align-middle">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${req.videos.length > 1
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
                          </div>

                          <p
                            className="font-medium text-xs text-slate-800 dark:text-slate-200 truncate max-w-xs"
                            title={req.videos[0]?.title}
                          >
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

                      {/* Bản quyền */}
                      <td className="py-3.5 px-3 align-middle whitespace-nowrap text-center">
                        <div className="flex items-center justify-center">
                          {req.copyright.status === "passed" && (
                            <span className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30 w-[135px]">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span>Hợp lệ</span>
                            </span>
                          )}
                          {req.copyright.status === "unverified" && (
                            <span className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-400/30 w-[135px]">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              <span>Chưa duyệt</span>
                            </span>
                          )}
                          {req.copyright.status === "flagged" && (
                            <span className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-400/30 w-[135px]">
                              <XCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>Vi phạm</span>
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Trạng thái Yêu Cầu */}
                      <td className="py-3.5 px-3 align-middle whitespace-nowrap text-center">
                        <div className="flex items-center justify-center">
                          {req.status === "pending_review" && (
                            <span className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-400/30 w-[135px]">
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              <span>Chờ kiểm định</span>
                            </span>
                          )}
                          {req.status === "engine_processing" && (
                            <span className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-400/30 animate-pulse w-[135px]">
                              <Sparkles className="w-3.5 h-3.5 shrink-0" />
                              <span>AI Đang xử lý</span>
                            </span>
                          )}
                          {req.status === "rejected" && (
                            <span className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-400/30 w-[135px]">
                              <XCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>Bị từ chối</span>
                            </span>
                          )}
                          {req.status === "completed" && (
                            <span className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30 w-[135px]">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span>Đã hoàn thành</span>
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Thao tác */}
                      <td className="py-3.5 pl-3 pr-5 text-center align-middle whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          {req.status === "completed" ? (
                            <Link
                              href={`/watch/${req.id}`}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white active:scale-[0.98] transition-all shadow-sm w-[130px]"
                            >
                              <span>Xem video</span>
                              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                            </Link>
                          ) : (
                            <>
                              <Link
                                href={`/curator/requests/${req.id}`}
                                className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] active:scale-[0.98] transition-all shadow-sm flex-1 min-w-[85px]"
                              >
                                <span>Kiểm duyệt</span>
                                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                              </Link>
                              <button
                                type="button"
                                onClick={() => handleQuickApprove(req.id, req.title)}
                                disabled={actionLoadingId === req.id || req.status === "engine_processing"}
                                className="inline-flex items-center justify-center p-1.5 rounded-lg border border-[#5B8267]/40 text-[#5B8267] dark:text-[#7ba989] hover:bg-[#5B8267]/15 transition-colors cursor-pointer disabled:opacity-40"
                                title="Tiếp nhận & Chuyển sang Processing"
                              >
                                {actionLoadingId === req.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="w-4 h-4" />
                                )}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ── Pagination Controls ── */}
        {pagination.totalPages > 1 && (
          <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#111a22]/50 flex flex-col sm:flex-row items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Trang <span className="font-semibold text-slate-800 dark:text-slate-200">{pagination.pageNumber}</span> /{" "}
              <span className="font-semibold text-slate-800 dark:text-slate-200">{pagination.totalPages}</span>{" "}
              (Tổng cộng {pagination.totalCount} yêu cầu)
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPagination((prev) => ({ ...prev, pageNumber: prev.pageNumber - 1 }))}
                disabled={!pagination.hasPreviousPage || pagination.pageNumber <= 1 || isLoading}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Trang trước</span>
              </button>
              <button
                type="button"
                onClick={() => setPagination((prev) => ({ ...prev, pageNumber: prev.pageNumber + 1 }))}
                disabled={!pagination.hasNextPage || pagination.pageNumber >= pagination.totalPages || isLoading}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>Trang sau</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Toast thông báo */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900 text-white text-xs font-semibold shadow-2xl border border-slate-700 animate-in fade-in slide-in-from-bottom-2 duration-200 flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-[#5B8267] animate-ping" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
