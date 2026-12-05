"use client";

import React, { useState, useEffect, useCallback, useMemo, Suspense } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { AdminBreadcrumb } from "@/components/admin/admin-breadcrumb";
import { FinanceFilterBar } from "@/components/admin/finance/finance-filter-bar";
import { ExternalServiceDetailView } from "@/components/admin/finance/external-service-inspector";
import {
  EXTERNAL_SERVICES_META,
  buildFinanceRouteUrl,
  parseFinanceMonthsParam,
  parseFinanceYearParam,
} from "@/components/admin/finance/finance-constants";
import { financeAnalyticsApi } from "@/api/finance-analytics.api";
import {
  ExternalServiceName,
  ExternalServiceUsageDto,
} from "@/types/finance-analytics";
import { getApiErrorMessage } from "@/lib/api-error";

function AdminFinanceServiceDetailContent() {
  const params = useParams<{ service: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentYear = useMemo(() => new Date().getFullYear(), []);

  const rawService = decodeURIComponent(String(params?.service || "AwsBedrock"));
  const activeMeta = useMemo(
    () =>
      EXTERNAL_SERVICES_META.find(
        (s) => s.id.toLowerCase() === rawService.toLowerCase()
      ),
    [rawService]
  );

  const serviceKey: ExternalServiceName = activeMeta?.id || rawService;

  const [selectedYear, setSelectedYear] = useState<number>(() =>
    parseFinanceYearParam(searchParams.get("year"), currentYear)
  );
  const [selectedMonths, setSelectedMonths] = useState<number[]>(() =>
    parseFinanceMonthsParam(searchParams.get("months"))
  );

  const [serviceUsage, setServiceUsage] =
    useState<ExternalServiceUsageDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const normalizedMonths = useMemo(
    () =>
      selectedMonths.length > 0
        ? [...selectedMonths].sort((a, b) => a - b)
        : undefined,
    [selectedMonths]
  );

  const fetchServiceDetail = useCallback(async (showToast = false) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await financeAnalyticsApi.getExternalServiceUsage(serviceKey, {
        year: selectedYear,
        months: normalizedMonths,
      });
      setServiceUsage(data);
      if (showToast) {
        toast.success(`Đã làm mới chi tiết dịch vụ ${activeMeta?.label || serviceKey}.`);
      }
    } catch (err: unknown) {
      setError(
        getApiErrorMessage(
          err,
          `Không thể tải chi tiết sử dụng dịch vụ ${serviceKey}.`
        )
      );
    } finally {
      setIsLoading(false);
    }
  }, [serviceKey, selectedYear, normalizedMonths, activeMeta?.label]);

  useEffect(() => {
    fetchServiceDetail(false);
  }, [fetchServiceDetail]);

  const handleYearChange = (year: number) => {
    setSelectedYear(year);
    router.replace(buildFinanceRouteUrl(serviceKey, year, selectedMonths), {
      scroll: false,
    });
  };

  const handleMonthsChange = (months: number[]) => {
    setSelectedMonths(months);
    router.replace(buildFinanceRouteUrl(serviceKey, selectedYear, months), {
      scroll: false,
    });
  };

  const handleSelectService = (nextService: ExternalServiceName | null) => {
    router.push(buildFinanceRouteUrl(nextService, selectedYear, selectedMonths));
  };

  return (
    <div className="space-y-6 pb-12 max-w-[1400px] mx-auto animate-fadeIn">
      {/* Breadcrumb & Unified Filter */}
      <AdminBreadcrumb
        items={[
          {
            label: "Phân tích tài chính",
            href: buildFinanceRouteUrl(null, selectedYear, selectedMonths),
          },
          { label: activeMeta?.label || String(serviceKey) },
        ]}
        rightSlot={
          <FinanceFilterBar
            selectedYear={selectedYear}
            onYearChange={handleYearChange}
            selectedMonths={selectedMonths}
            onMonthsChange={handleMonthsChange}
            activeService={serviceKey}
            onSelectService={handleSelectService}
            onRefresh={() => fetchServiceDetail(true)}
            onSynced={() => fetchServiceDetail(false)}
            isLoading={isLoading}
          />
        }
      />

      {/* Full-Page External Service Detail */}
      <ExternalServiceDetailView
        serviceKey={serviceKey}
        serviceUsage={serviceUsage}
        isLoading={isLoading}
        error={error}
        onRetry={() => fetchServiceDetail(false)}
      />
    </div>
  );
}

export default function AdminFinanceServiceDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#5B8267]" />
        </div>
      }
    >
      <AdminFinanceServiceDetailContent />
    </Suspense>
  );
}
