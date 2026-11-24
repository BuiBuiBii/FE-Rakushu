"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Layers,
  RefreshCw,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { curationApi } from "@/api/curation.api";
import {
  LearnerIssueHistoryDto,
  LearnerIssueSummaryDto,
  PaginatedList,
} from "@/types/curation";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  IssueHistoryList,
  TargetTypeFilter,
} from "@/components/issues/issue-history-list";
import { IssueDetailInspector } from "@/components/issues/issue-detail-inspector";
import { IssueFilterStatus } from "@/components/issues/issue-status";

export default function IssuesPage() {
  const [issuesData, setIssuesData] =
    useState<PaginatedList<LearnerIssueHistoryDto> | null>(null);
  const [summary, setSummary] = useState<LearnerIssueSummaryDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<IssueFilterStatus>("all");
  const [targetFilter, setTargetFilter] = useState<TargetTypeFilter>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const requestSeqRef = useRef(0);
  const inspectorRef = useRef<HTMLDivElement | null>(null);

  const fetchSummary = useCallback(async () => {
    try {
      const data = await curationApi.getMyIssueSummary();
      setSummary(data);
    } catch {
      // Giữ trạng thái hiện tại nếu tải summary thất bại
    }
  }, []);

  const fetchIssues = useCallback(
    async (
      page: number,
      statusFilter: IssueFilterStatus,
      typeFilter: TargetTypeFilter
    ) => {
      const requestSeq = ++requestSeqRef.current;
      setIsLoading(true);
      try {
        const data = await curationApi.getMyIssueHistory(
          page,
          10,
          statusFilter === "all" ? undefined : statusFilter,
          typeFilter === "all" ? undefined : typeFilter
        );
        if (requestSeqRef.current !== requestSeq) return;
        setIssuesData(data);
      } catch (err: unknown) {
        if (requestSeqRef.current !== requestSeq) return;
        toast.error(
          getApiErrorMessage(err) ||
            "Không thể tải danh sách báo cáo. Vui lòng thử lại!"
        );
      } finally {
        if (requestSeqRef.current === requestSeq) {
          setIsLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    fetchIssues(currentPage, activeFilter, targetFilter);
  }, [fetchIssues, currentPage, activeFilter, targetFilter]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const handleRefresh = () => {
    fetchIssues(currentPage, activeFilter, targetFilter);
    fetchSummary();
  };

  const handleStatusFilterChange = (next: IssueFilterStatus) => {
    if (next === activeFilter) return;
    setActiveFilter(next);
    setCurrentPage(1);
  };

  const handleTargetFilterChange = (next: TargetTypeFilter) => {
    if (next === targetFilter) return;
    setTargetFilter(next);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setActiveFilter("all");
    setTargetFilter("all");
    setCurrentPage(1);
  };

  const handleSelectIssue = (issue: LearnerIssueHistoryDto) => {
    setSelectedIssueId(issue.id);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      inspectorRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  };

  const handleWithdrawIssue = async (id: string) => {
    setDeletingId(id);
    try {
      await curationApi.deleteMyIssue(id);
      toast.success("Đã rút lại báo cáo thành công!");
      fetchSummary();
      const currentItemsCount = issuesData?.items?.length ?? 0;
      if (currentItemsCount <= 1 && currentPage > 1) {
        setCurrentPage((p) => Math.max(1, p - 1));
      } else {
        fetchIssues(currentPage, activeFilter, targetFilter);
      }
    } catch (err: unknown) {
      toast.error(
        getApiErrorMessage(err) || "Không thể rút lại báo cáo lúc này."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const displayedIssues = issuesData?.items || [];
  const selectedIssue =
    displayedIssues.find((it) => it.id === selectedIssueId) ??
    displayedIssues[0] ??
    null;

  const statusTabs: Array<{
    id: IssueFilterStatus;
    label: string;
    count: number | null;
    icon: React.ElementType;
    accentClass: string;
  }> = [
    {
      id: "all",
      label: "Tất cả phản hồi",
      count: summary?.totalCount ?? null,
      icon: Layers,
      accentClass: "text-[#5B8267] dark:text-[#84b291]",
    },
    {
      id: "Pending",
      label: "Chờ tiếp nhận",
      count: summary?.pendingCount ?? null,
      icon: Clock,
      accentClass: "text-sky-600 dark:text-sky-400",
    },
    {
      id: "Investigating",
      label: "Đang kiểm tra",
      count: summary?.investigatingCount ?? null,
      icon: Clock,
      accentClass: "text-amber-600 dark:text-amber-400",
    },
    {
      id: "Resolved",
      label: "Đã khắc phục",
      count: summary?.resolvedCount ?? null,
      icon: CheckCircle2,
      accentClass: "text-[#5B8267] dark:text-[#84b291]",
    },
    {
      id: "Dismissed",
      label: "Đã đóng",
      count: summary?.dismissedCount ?? null,
      icon: XCircle,
      accentClass: "text-rose-600 dark:text-rose-400",
    },
  ];

  return (
    <div className="w-full space-y-5 pb-12 pt-1">
      {/* ── 1. HEADER & THANH THỐNG KÊ / LỌC TRẠNG THÁI (FULL WIDTH) ── */}
      <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#5B8267]/10 dark:bg-[#5B8267]/20 text-[#5B8267] dark:text-[#84b291] text-[11px] font-bold">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Trung tâm Phản hồi &amp; Góp ý Nội dung</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#2D3436] dark:text-slate-50">
              Báo cáo Sự cố Của Tôi
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Theo dõi tiến độ xử lý phản ánh về video bài học, câu hỏi ôn luyện, từ vựng và yêu cầu đánh giá lại Shadowing đã gửi tới Ban giám tuyển.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#18232e] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#5B8267] dark:text-[#7ba989] ${
                isLoading ? "animate-spin" : ""
              }`}
            />
            <span>Làm mới</span>
          </button>
        </div>

        {/* 5 thẻ KPI đóng vai trò bộ lọc trạng thái */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {statusTabs.map((tab) => {
            const TabIcon = tab.icon;
            const isActive = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleStatusFilterChange(tab.id)}
                aria-pressed={isActive}
                className={`text-left p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B8267]/40 ${
                  isActive
                    ? "border-[#5B8267] bg-[#5B8267]/[0.07] dark:bg-[#5B8267]/15 ring-1 ring-[#5B8267]/25 shadow-2xs"
                    : "border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#18232e]/70 hover:border-slate-300 dark:hover:border-slate-700"
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block truncate">
                    {tab.label}
                  </span>
                  <span className="font-mono tabular-nums text-lg font-black text-[#2D3436] dark:text-slate-100 block">
                    {tab.count !== null ? tab.count : "—"}
                  </span>
                </div>
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    isActive
                      ? "bg-[#5B8267] text-white"
                      : "bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-700/80"
                  }`}
                >
                  <TabIcon
                    className={`w-4 h-4 ${isActive ? "text-white" : tab.accentClass}`}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── 2. KHÔNG GIAN MASTER-DETAIL 2 CỘT (5/12 TRÁI - 7/12 PHẢI) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <IssueHistoryList
          issues={displayedIssues}
          selectedIssueId={selectedIssue?.id ?? null}
          onSelectIssue={handleSelectIssue}
          isLoading={isLoading}
          targetFilter={targetFilter}
          onTargetFilterChange={handleTargetFilterChange}
          statusFilter={activeFilter}
          onResetFilters={handleResetFilters}
          page={issuesData?.page ?? currentPage}
          totalPages={issuesData?.totalPages ?? 1}
          totalCount={issuesData?.totalCount ?? displayedIssues.length}
          hasPreviousPage={issuesData?.hasPreviousPage ?? false}
          hasNextPage={issuesData?.hasNextPage ?? false}
          onPageChange={setCurrentPage}
        />

        <div ref={inspectorRef} className="lg:col-span-7 lg:sticky lg:top-4">
          <IssueDetailInspector
            issue={selectedIssue}
            deletingId={deletingId}
            onWithdrawIssue={handleWithdrawIssue}
          />
        </div>
      </div>
    </div>
  );
}
