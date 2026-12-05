"use client";

import React, { useState, useEffect, useCallback, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { AdminBreadcrumb } from "@/components/admin/admin-breadcrumb";
import { FinanceFilterBar } from "@/components/admin/finance/finance-filter-bar";
import { FinanceKpiCards } from "@/components/admin/finance/finance-kpi-cards";
import {
  FinanceHeroChart,
  FinanceOverviewSection,
} from "@/components/admin/finance/finance-overview-section";
import {
  buildFinanceRouteUrl,
  parseFinanceMonthsParam,
  parseFinanceYearParam,
} from "@/components/admin/finance/finance-constants";
import { financeAnalyticsApi } from "@/api/finance-analytics.api";
import { ExternalServiceName, FinanceSummaryDto } from "@/types/finance-analytics";
import { getApiErrorMessage } from "@/lib/api-error";

function AdminFinanceOverviewContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentYear = useMemo(() => new Date().getFullYear(), []);

  const [selectedYear, setSelectedYear] = useState<number>(() =>
    parseFinanceYearParam(searchParams.get("year"), currentYear)
  );
  const [selectedMonths, setSelectedMonths] = useState<number[]>(() =>
    parseFinanceMonthsParam(searchParams.get("months"))
  );
  const [sortByProfitAscending, setSortByProfitAscending] =
    useState<boolean>(false);

  const [summary, setSummary] = useState<FinanceSummaryDto | null>(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState<boolean>(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const normalizedMonths = useMemo(
    () =>
      selectedMonths.length > 0
        ? [...selectedMonths].sort((a, b) => a - b)
        : undefined,
    [selectedMonths]
  );

  const fetchSummary = useCallback(async (showToast = false) => {
    setIsLoadingSummary(true);
    setSummaryError(null);
    try {
      const data = await financeAnalyticsApi.getFinanceSummary({
        year: selectedYear,
        months: normalizedMonths,
        sortByProfitAscending,
      });
      setSummary(data);
      if (showToast) {
        toast.success("Đã làm mới số liệu phân tích tài chính.");
      }
    } catch (err: unknown) {
      setSummaryError(
        getApiErrorMessage(
          err,
          "Không thể tải dữ liệu tổng quan tài chính từ máy chủ."
        )
      );
    } finally {
      setIsLoadingSummary(false);
    }
  }, [selectedYear, normalizedMonths, sortByProfitAscending]);

  useEffect(() => {
    fetchSummary(false);
  }, [fetchSummary]);

  const handleYearChange = (year: number) => {
    setSelectedYear(year);
    router.replace(buildFinanceRouteUrl(null, year, selectedMonths), {
      scroll: false,
    });
  };

  const handleMonthsChange = (months: number[]) => {
    setSelectedMonths(months);
    router.replace(buildFinanceRouteUrl(null, selectedYear, months), {
      scroll: false,
    });
  };

  const handleSelectService = (service: ExternalServiceName | null) => {
    if (!service) return;
    router.push(buildFinanceRouteUrl(service, selectedYear, selectedMonths));
  };

  return (
    <div className="space-y-6 pb-12 max-w-[1400px] mx-auto animate-fadeIn">
      {/* Breadcrumb & Unified Filter */}
      <AdminBreadcrumb
        items={[{ label: "Phân tích tài chính" }]}
        rightSlot={
          <FinanceFilterBar
            selectedYear={selectedYear}
            onYearChange={handleYearChange}
            selectedMonths={selectedMonths}
            onMonthsChange={handleMonthsChange}
            activeService={null}
            onSelectService={handleSelectService}
            onRefresh={() => fetchSummary(true)}
            onSynced={() => fetchSummary(false)}
            isLoading={isLoadingSummary}
          />
        }
      />

      {summaryError && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{summaryError}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchSummary(false)}
            className="font-bold underline cursor-pointer shrink-0"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* 1. Top Telemetry Band: 2x2 KPI Grid (trái) + Hero Graph Chart (phải) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-5 flex flex-col">
          <FinanceKpiCards summary={summary} isLoading={isLoadingSummary} />
        </div>
        <div className="xl:col-span-7 flex flex-col">
          <FinanceHeroChart
            summary={summary}
            isLoading={isLoadingSummary}
            sortByProfitAscending={sortByProfitAscending}
            onToggleSortByProfit={() => setSortByProfitAscending((prev) => !prev)}
          />
        </div>
      </div>

      {/* 2. Side-by-side Cloud/Range Charts, Expenses by Service & Monthly Financial Table */}
      <FinanceOverviewSection
        summary={summary}
        isLoading={isLoadingSummary}
        onSelectService={(svc) => handleSelectService(svc)}
      />
    </div>
  );
}

export default function AdminFinanceAnalyticsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#5B8267]" />
        </div>
      }
    >
      <AdminFinanceOverviewContent />
    </Suspense>
  );
}
