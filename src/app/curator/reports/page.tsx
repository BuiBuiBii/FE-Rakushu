"use client";

import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  Suspense,
} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ChevronRight,
  Flame,
  Home,
  Inbox,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { curationApi } from "@/api/curation.api";
import {
  CuratorReportDetailDto,
  CuratorReportSummaryDto,
  PaginatedList,
} from "@/types/curation";
import { CuratorFilterState } from "@/components/curator/report-filter-bar";
import {
  CuratorStatusCounts,
  CuratorTriageRail,
} from "@/components/curator/reports/curator-triage-rail";
import {
  CuratorBoardViewMode,
  CuratorReportBoard,
} from "@/components/curator/reports/curator-report-board";
import { CuratorQuickDrawer } from "@/components/curator/reports/curator-quick-drawer";
import { CuratorOovStatsPanel } from "@/components/curator/reports/curator-oov-stats-panel";
import { getApiErrorMessage } from "@/lib/api-error";

type CuratorWorkspaceTab = "tickets" | "oov-stats";

const DEFAULT_FILTER_STATE: CuratorFilterState = {
  searchQuery: "",
  targetType: "all",
  category: "all",
  status: "all",
};

function CuratorReportsContent() {
  const searchParams = useSearchParams();
  const acceptedParam = searchParams?.get("accepted") || null;
  const rejectedParam = searchParams?.get("rejected") || null;
  const reportIdParam = searchParams?.get("reportId") || null;
  const tabParam = searchParams?.get("tab") || null;

  const [workspaceTab, setWorkspaceTab] = useState<CuratorWorkspaceTab>(
    tabParam === "oov-stats" ? "oov-stats" : "tickets"
  );
  const [oovRefreshTrigger, setOovRefreshTrigger] = useState(0);

  const [reportsData, setReportsData] =
    useState<PaginatedList<CuratorReportSummaryDto> | null>(null);
  const [statusCounts, setStatusCounts] =
    useState<CuratorStatusCounts | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterState, setFilterState] =
    useState<CuratorFilterState>(DEFAULT_FILTER_STATE);
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState<CuratorBoardViewMode>("grid");

  // Slide-over Quick Inspection Drawer state
  const [drawerReportId, setDrawerReportId] = useState<string | null>(
    reportIdParam
  );
  const [drawerOpen, setDrawerOpen] = useState(Boolean(reportIdParam));
  const [drawerDetail, setDrawerDetail] =
    useState<CuratorReportDetailDto | null>(null);
  const [isDrawerLoading, setIsDrawerLoading] = useState(false);
  const [drawerError, setDrawerError] = useState<string | null>(null);
  const [isClaiming, setIsClaiming] = useState(false);

  const listSeqRef = useRef(0);
  const detailSeqRef = useRef(0);

  const fetchStatusCounts = useCallback(async () => {
    try {
      const [allRes, pendingRes, inReviewRes, resolvedRes, dismissedRes] =
        await Promise.all([
          curationApi.getCuratorReports({ page: 1, pageSize: 1 }),
          curationApi.getCuratorReports({
            status: "Pending",
            page: 1,
            pageSize: 1,
          }),
          curationApi.getCuratorReports({
            status: "InReview",
            page: 1,
            pageSize: 1,
          }),
          curationApi.getCuratorReports({
            status: "Resolved",
            page: 1,
            pageSize: 1,
          }),
          curationApi.getCuratorReports({
            status: "Dismissed",
            page: 1,
            pageSize: 1,
          }),
        ]);
      setStatusCounts({
        all: allRes.totalCount ?? 0,
        Pending: pendingRes.totalCount ?? 0,
        InReview: inReviewRes.totalCount ?? 0,
        Resolved: resolvedRes.totalCount ?? 0,
        Dismissed: dismissedRes.totalCount ?? 0,
      });
    } catch {
      // Giữ bộ đếm hiện tại nếu tải summary thất bại
    }
  }, []);

  const fetchReports = useCallback(
    async (page: number, filters: CuratorFilterState) => {
      const seq = ++listSeqRef.current;
      setIsLoading(true);
      setError(null);
      try {
        const data = await curationApi.getCuratorReports({
          status: filters.status === "all" ? undefined : filters.status,
          targetType:
            filters.targetType === "all" ? undefined : filters.targetType,
          category: filters.category === "all" ? undefined : filters.category,
          page,
          pageSize: 10,
        });
        if (listSeqRef.current !== seq) return;
        setReportsData(data);
      } catch (err: unknown) {
        if (listSeqRef.current !== seq) return;
        const msg =
          getApiErrorMessage(err) ||
          "Không thể tải danh sách báo cáo. Vui lòng thử lại!";
        setError(msg);
        toast.error(msg);
      } finally {
        if (listSeqRef.current === seq) {
          setIsLoading(false);
        }
      }
    },
    []
  );

  const fetchDrawerDetail = useCallback(async (reportId: string) => {
    const seq = ++detailSeqRef.current;
    setIsDrawerLoading(true);
    setDrawerError(null);
    try {
      const data = await curationApi.getReportDetail(reportId);
      if (detailSeqRef.current !== seq) return;
      setDrawerDetail(data);
    } catch (err: unknown) {
      if (detailSeqRef.current !== seq) return;
      setDrawerError(
        getApiErrorMessage(err) || "Không thể tải nội dung chi tiết báo cáo."
      );
    } finally {
      if (detailSeqRef.current === seq) {
        setIsDrawerLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchReports(currentPage, filterState);
  }, [fetchReports, currentPage, filterState]);

  useEffect(() => {
    fetchStatusCounts();
  }, [fetchStatusCounts]);

  useEffect(() => {
    if (drawerOpen && drawerReportId) {
      fetchDrawerDetail(drawerReportId);
    }
  }, [drawerOpen, drawerReportId, fetchDrawerDetail]);

  useEffect(() => {
    if (acceptedParam) {
      toast.success("Đã tiếp thu & khắc phục thành công nội dung báo cáo!");
    } else if (rejectedParam) {
      toast("Đã lưu quyết định bác bỏ báo cáo.");
    }
  }, [acceptedParam, rejectedParam]);

  const displayedReports = useMemo(() => {
    const rawItems = reportsData?.items || [];
    if (!filterState.searchQuery.trim()) return rawItems;

    const q = filterState.searchQuery.toLowerCase().trim();
    return rawItems.filter((item) => {
      const matchId = (item.id || item.reportId || "").toLowerCase().includes(q);
      const matchTitle = item.targetTitle?.toLowerCase().includes(q) || false;
      const matchCat = item.category.toLowerCase().includes(q);
      return matchId || matchTitle || matchCat;
    });
  }, [reportsData, filterState.searchQuery]);

  useEffect(() => {
    if (tabParam === "oov-stats") {
      setWorkspaceTab("oov-stats");
    } else if (tabParam === "tickets") {
      setWorkspaceTab("tickets");
    }
  }, [tabParam]);

  const handleWorkspaceTabChange = (nextTab: CuratorWorkspaceTab) => {
    setWorkspaceTab(nextTab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (nextTab === "oov-stats") {
        url.searchParams.set("tab", "oov-stats");
      } else {
        url.searchParams.delete("tab");
      }
      window.history.replaceState(null, "", url.pathname + url.search);
    }
  };

  const handleRefresh = () => {
    fetchReports(currentPage, filterState);
    fetchStatusCounts();
    if (workspaceTab === "oov-stats") {
      setOovRefreshTrigger((n) => n + 1);
    }
    if (drawerOpen && drawerReportId) {
      fetchDrawerDetail(drawerReportId);
    }
  };

  const handleFilterChange = (newState: Partial<CuratorFilterState>) => {
    setFilterState((prev) => ({ ...prev, ...newState }));
    if (!("searchQuery" in newState) || Object.keys(newState).length > 1) {
      setCurrentPage(1);
    }
  };

  const handleResetFilters = () => {
    setFilterState(DEFAULT_FILTER_STATE);
    setCurrentPage(1);
  };

  const handleOpenQuickDrawer = (reportId: string) => {
    setDrawerReportId(reportId);
    setDrawerOpen(true);
    setDrawerDetail((prev) =>
      prev && (prev.id || prev.reportId) === reportId ? prev : null
    );
  };

  const handleClaimInReview = async (reportId: string) => {
    setIsClaiming(true);
    try {
      await curationApi.markInReview(reportId);
      toast.success("Đã tiếp nhận báo cáo sang trạng thái Đang thẩm định!");
      window.dispatchEvent(new Event("rakushu:curator-reports-updated"));
      await Promise.all([
        fetchDrawerDetail(reportId),
        fetchReports(currentPage, filterState),
        fetchStatusCounts(),
      ]);
      setOovRefreshTrigger((n) => n + 1);
    } catch (err: unknown) {
      toast.error(
        getApiErrorMessage(err) || "Không thể tiếp nhận báo cáo lúc này."
      );
    } finally {
      setIsClaiming(false);
    }
  };

  const hasActiveFilter =
    filterState.status !== "all" ||
    filterState.targetType !== "all" ||
    filterState.category !== "all" ||
    filterState.searchQuery.trim().length > 0;

  return (
    <div className="w-full space-y-5 pb-12">
      {/* Masthead Editorial + Operations Header (khác biệt với Learner Boxed Hero) */}
      <header className="pb-4 border-b border-slate-200/90 dark:border-slate-800 space-y-2.5">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap"
        >
          <Link
            href="/curator"
            className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
          >
            <Home className="w-3.5 h-3.5 shrink-0" />
            <span>Curator</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="font-semibold text-[#2D3436] dark:text-slate-200">
            Báo cáo
          </span>
        </nav>

        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5B8267] dark:text-[#84b291]">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Trạm Kiểm Định Chất Lượng Học Liệu</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#2D3436] dark:text-slate-50">
              Trung Tâm Báo Cáo &amp; Xử Lý Phản Ánh
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Điều phối các vé báo cáo từ học viên, xem nhanh góp ý và mở trình chỉnh sửa Video Studio / Ngân hàng câu hỏi.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {statusCounts && statusCounts.Pending > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800 text-xs font-bold text-amber-700 dark:text-amber-400 font-mono">
                {statusCounts.Pending} vé chờ xử lý
              </span>
            )}
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#5B8267] dark:text-[#7ba989] ${
                  isLoading ? "animate-spin" : ""
                }`}
              />
              <span>Làm mới</span>
            </button>
          </div>
        </div>

        {/* Workspace Mode Switcher: Hàng đợi vé vs Ưu tiên OOV (Curated) */}
        <div className="pt-1 flex items-center justify-between gap-3 flex-wrap">
          <div className="inline-flex items-center rounded-xl bg-slate-100 dark:bg-[#18232e] p-1 border border-slate-200/80 dark:border-slate-700/80 text-xs font-semibold">
            <button
              type="button"
              onClick={() => handleWorkspaceTabChange("tickets")}
              aria-pressed={workspaceTab === "tickets"}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                workspaceTab === "tickets"
                  ? "bg-white dark:bg-[#151f28] text-[#5B8267] dark:text-[#84b291] shadow-2xs font-bold"
                  : "text-slate-600 dark:text-slate-300 hover:text-[#2D3436] dark:hover:text-white"
              }`}
            >
              <Inbox className="w-3.5 h-3.5" />
              <span>Hàng đợi vé</span>
            </button>
            <button
              type="button"
              onClick={() => handleWorkspaceTabChange("oov-stats")}
              aria-pressed={workspaceTab === "oov-stats"}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                workspaceTab === "oov-stats"
                  ? "bg-white dark:bg-[#151f28] text-[#5B8267] dark:text-[#84b291] shadow-2xs font-bold"
                  : "text-slate-600 dark:text-slate-300 hover:text-[#2D3436] dark:hover:text-white"
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-amber-500" />
              <span>Ưu tiên OOV (Curated)</span>
            </button>
          </div>
        </div>
      </header>

      {workspaceTab === "oov-stats" ? (
        <CuratorOovStatsPanel
          onQuickInspect={handleOpenQuickDrawer}
          activeDrawerId={drawerOpen ? drawerReportId : null}
          refreshTrigger={oovRefreshTrigger}
        />
      ) : (
        /* Bố cục bất đối xứng 3/12 Trái (Rail thống kê & lọc) + 9/12 Phải (Bảng lưới thẻ / Table) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <CuratorTriageRail
            filterState={filterState}
            statusCounts={statusCounts}
            onFilterChange={handleFilterChange}
            onResetFilters={handleResetFilters}
          />

          <CuratorReportBoard
            reports={displayedReports}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            activeDrawerId={drawerOpen ? drawerReportId : null}
            onQuickInspect={handleOpenQuickDrawer}
            isLoading={isLoading}
            error={error}
            onRetry={handleRefresh}
            hasActiveFilter={hasActiveFilter}
            onResetFilters={handleResetFilters}
            searchQuery={filterState.searchQuery}
            page={reportsData?.pageNumber ?? reportsData?.page ?? currentPage}
            totalPages={reportsData?.totalPages ?? 1}
            totalCount={reportsData?.totalCount ?? displayedReports.length}
            hasPreviousPage={reportsData?.hasPreviousPage ?? false}
            hasNextPage={reportsData?.hasNextPage ?? false}
            onPageChange={setCurrentPage}
          />
        </div>
      )}

      {/* Ngăn kéo trượt phải xem nhanh & tiếp nhận thẩm định */}
      <CuratorQuickDrawer
        open={drawerOpen}
        reportId={drawerReportId}
        detail={drawerDetail}
        isLoading={isDrawerLoading}
        error={drawerError}
        isClaiming={isClaiming}
        onClaimInReview={handleClaimInReview}
        onRetryDetail={() => drawerReportId && fetchDrawerDetail(drawerReportId)}
        onClose={() => setDrawerOpen(false)}
      />

      <Toaster position="top-right" />
    </div>
  );
}

export default function CuratorReportsPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full space-y-5 animate-pulse">
          <div className="h-16 border-b border-slate-200 dark:border-slate-800" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-3 h-96 bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800" />
            <div className="lg:col-span-9 h-96 bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800" />
          </div>
        </div>
      }
    >
      <CuratorReportsContent />
    </Suspense>
  );
}
