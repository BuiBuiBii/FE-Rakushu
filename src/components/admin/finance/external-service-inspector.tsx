"use client";

import React, { useMemo, useState, useEffect } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import {
  Clock,
  CheckCircle2,
  XCircle,
  Sparkles,
  Server,
  CalendarDays,
  AlertCircle,
  Cpu,
  Layers,
  ReceiptText,
} from "lucide-react";
import {
  ExternalServiceName,
  ExternalServiceUsageDto,
} from "@/types/finance-analytics";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  EXTERNAL_SERVICES_META,
  formatDurationSeconds,
  formatOriginalCurrency,
  formatVnd,
  formatVndShort,
} from "./finance-constants";
import { cn } from "@/lib/utils";

interface ExternalServiceDetailViewProps {
  serviceKey: ExternalServiceName;
  serviceUsage: ExternalServiceUsageDto | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

type DetailTab = "billing" | "models" | "resources";

export function ExternalServiceDetailView({
  serviceKey,
  serviceUsage,
  isLoading,
  error,
  onRetry,
}: ExternalServiceDetailViewProps) {
  const activeMeta = useMemo(
    () =>
      EXTERNAL_SERVICES_META.find(
        (item) => item.id.toLowerCase() === String(serviceKey).toLowerCase()
      ) || {
        id: serviceKey,
        label: String(serviceKey),
        shortLabel: String(serviceKey),
        provider: String(serviceKey).toLowerCase().includes("azure")
          ? ("Azure" as const)
          : ("AWS" as const),
        description: "Chi tiết mức sử dụng và chi phí dịch vụ ngoài",
        accentColor: "#5B8267",
      },
    [serviceKey]
  );

  const jobs = serviceUsage?.jobs;
  const totalJobs = jobs?.totalJobs ?? 0;
  const succeededJobs = jobs?.succeededJobs ?? 0;
  const failedJobs = jobs?.failedJobs ?? 0;
  const successRate = totalJobs > 0 ? (succeededJobs / totalJobs) * 100 : 0;

  const aiModels = serviceUsage?.aiModels || [];
  const usageTypes = serviceUsage?.usageTypes || [];
  const configuredResources = serviceUsage?.configuredResources || [];
  const usedResources = serviceUsage?.usedResources || [];
  const resourcesCount = configuredResources.length + usedResources.length;

  const [activeTab, setActiveTab] = useState<DetailTab>("billing");

  useEffect(() => {
    if (activeTab === "models" && aiModels.length === 0) {
      setActiveTab("billing");
    } else if (activeTab === "resources" && resourcesCount === 0) {
      setActiveTab("billing");
    }
  }, [serviceKey, aiModels.length, resourcesCount, activeTab]);

  const monthlyData = useMemo(
    () =>
      (serviceUsage?.monthlyBreakdown || [])
        .filter(
          (m) =>
            (m.cost || 0) !== 0 ||
            (m.originalCost || 0) !== 0 ||
            (m.jobs?.totalJobs || 0) > 0
        )
        .map((m) => ({
          monthLabel: `Th${m.month}`,
          cost: m.cost || 0,
          originalCost: m.originalCost || 0,
          jobs: m.jobs?.totalJobs || 0,
        })),
    [serviceUsage]
  );

  const chartConfig = {
    cost: {
      label: "Chi phí (VND)",
      color: activeMeta.accentColor,
    },
  };

  const formattedFirstUsed = serviceUsage?.firstUsedAt
    ? new Date(serviceUsage.firstUsedAt).toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "Chưa ghi nhận";

  return (
    <div className="space-y-5">
      {/* Service Header Card */}
      <div className="rounded-3xl bg-white dark:bg-[#111924] border border-slate-300/90 dark:border-slate-700/80 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45 flex items-center justify-center shrink-0">
            <Server className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-extrabold text-slate-900 dark:text-white truncate">
              {activeMeta.label}
            </h1>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
              {activeMeta.description}
            </p>
          </div>
        </div>

        {serviceUsage && (
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold shrink-0">
            <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300/80 dark:border-slate-700">
              {serviceUsage.provider || activeMeta.provider}
            </span>
            {serviceUsage.billingServiceName && (
              <span className="px-2.5 py-1 rounded-full bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/30 dark:border-[#7da78c]/45">
                {serviceUsage.billingServiceName}
              </span>
            )}
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="font-bold underline cursor-pointer shrink-0"
          >
            Thử lại
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-4 animate-pulse">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="h-24 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800" />
            <div className="h-24 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800" />
            <div className="h-24 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800" />
          </div>
          <div className="h-72 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800" />
        </div>
      ) : serviceUsage ? (
        <div className="space-y-5">
          {/* Top 3 Summary KPIs */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-3xl bg-white dark:bg-[#111924] border border-slate-300/90 dark:border-slate-700/80 p-5 shadow-sm flex items-center justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block">
                  Chi phí ({activeMeta.shortLabel})
                </span>
                <p className="text-2xl font-black text-slate-950 dark:text-white tabular-nums truncate">
                  {formatVnd(serviceUsage.totalCost)}
                </p>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300/80 dark:border-slate-700 tabular-nums shrink-0">
                {formatOriginalCurrency(
                  serviceUsage.totalOriginalCost,
                  serviceUsage.originalCurrency
                )}
              </span>
            </div>

            <div className="rounded-3xl bg-white dark:bg-[#111924] border border-slate-300/90 dark:border-slate-700/80 p-5 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Tác vụ ({totalJobs.toLocaleString("vi-VN")} jobs)
                </span>
                <span className="text-[#3d654a] dark:text-[#b5dec0] font-extrabold tabular-nums">
                  {successRate.toFixed(0)}% thành công
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-3 font-bold tabular-nums">
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    {succeededJobs.toLocaleString("vi-VN")}
                  </span>
                  <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                    <XCircle className="w-4 h-4" />
                    {failedJobs.toLocaleString("vi-VN")}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                  <Clock className="w-3.5 h-3.5" />
                  {formatDurationSeconds(jobs?.totalProcessingSeconds)}
                </span>
              </div>
            </div>

            <div className="rounded-3xl bg-white dark:bg-[#111924] border border-slate-300/90 dark:border-slate-700/80 p-5 shadow-sm flex items-center justify-between gap-3">
              <div className="space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block">
                  Thời gian hoạt động
                </span>
                <div className="flex items-center gap-2 text-base font-extrabold text-slate-950 dark:text-white">
                  <CalendarDays className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0]" />
                  <span>Từ {formattedFirstUsed}</span>
                </div>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300/80 dark:border-slate-700 shrink-0">
                {serviceUsage.daysInUse !== null && serviceUsage.daysInUse !== undefined
                  ? `${serviceUsage.daysInUse.toLocaleString("vi-VN")} ngày`
                  : "0 ngày"}
              </span>
            </div>
          </div>

          {/* Monthly Trend Chart + Tabbed Details */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#111924] border border-slate-300/90 dark:border-slate-700/80 p-5 shadow-sm flex flex-col justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-3">
                Xu hướng chi phí theo tháng ({activeMeta.shortLabel})
              </h3>
              {monthlyData.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-xs font-medium text-slate-500 dark:text-slate-400">
                  Chưa có dữ liệu theo tháng
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ChartContainer
                    config={chartConfig}
                    className="h-full w-full [&_.recharts-cartesian-axis-tick_text]:fill-slate-700 dark:[&_.recharts-cartesian-axis-tick_text]:fill-slate-200"
                  >
                    <BarChart
                      data={monthlyData}
                      margin={{ top: 8, right: 8, left: -6, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#e2e8f0"
                        opacity={0.5}
                      />
                      <XAxis
                        dataKey="monthLabel"
                        tickLine={false}
                        axisLine={false}
                        fontSize={11}
                      />
                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        fontSize={10}
                        width={46}
                        tickFormatter={(v) =>
                          formatVndShort(Number(v)).replace(" ₫", "")
                        }
                      />
                      <ChartTooltip
                        content={
                          <ChartTooltipContent
                            labelFormatter={(label) =>
                              `Tháng ${String(label).replace(/^Th/, "")}`
                            }
                            valueFormatter={(val) => formatVnd(Number(val))}
                          />
                        }
                      />
                      <Bar
                        dataKey="cost"
                        name="Chi phí"
                        fill={activeMeta.accentColor}
                        radius={[6, 6, 0, 0]}
                        barSize={20}
                      />
                    </BarChart>
                  </ChartContainer>
                </div>
              )}
            </div>

            <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#111924] border border-slate-300/90 dark:border-slate-700/80 shadow-sm overflow-hidden flex flex-col">
              <div className="px-4 py-3 bg-slate-100/80 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("billing")}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer",
                    activeTab === "billing"
                      ? "bg-[#5B8267] text-white shadow-2xs"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-700/60"
                  )}
                >
                  <ReceiptText className="w-3.5 h-3.5" />
                  <span>Hạng mục Billing ({usageTypes.length})</span>
                </button>

                {aiModels.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("models")}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer",
                      activeTab === "models"
                        ? "bg-[#5B8267] text-white shadow-2xs"
                        : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-700/60"
                    )}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Mô hình AI ({aiModels.length})</span>
                  </button>
                )}

                {resourcesCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("resources")}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer",
                      activeTab === "resources"
                        ? "bg-[#5B8267] text-white shadow-2xs"
                        : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-700/60"
                    )}
                  >
                    <Cpu className="w-3.5 h-3.5" />
                    <span>Tài nguyên ({resourcesCount})</span>
                  </button>
                )}
              </div>

              <div className="flex-1 overflow-x-auto max-h-80 overflow-y-auto">
                {activeTab === "billing" &&
                  (usageTypes.length === 0 ? (
                    <div className="h-60 flex items-center justify-center text-xs text-slate-400">
                      Chưa phát sinh chi tiết hạng mục tính phí cho dịch vụ này.
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="sticky top-0 bg-white dark:bg-slate-900 z-10">
                        <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                          <th className="px-4 py-2.5 font-semibold">Usage Type</th>
                          <th className="px-3 py-2.5 text-right font-semibold">
                            Số lượng
                          </th>
                          <th className="px-3 py-2.5 text-right font-semibold">
                            Giá gốc
                          </th>
                          <th className="px-4 py-2.5 text-right font-semibold">
                            Quy đổi
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                        {usageTypes.map((u, idx) => (
                          <tr
                            key={`${u.usageType || "usage"}-${idx}`}
                            className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                          >
                            <td className="px-4 py-2 font-mono text-[11px] text-slate-800 dark:text-slate-200">
                              {u.usageType || "—"}
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums text-slate-600 dark:text-slate-300">
                              {u.quantity.toLocaleString("vi-VN", {
                                maximumFractionDigits: 3,
                              })}{" "}
                              <span className="text-slate-400">{u.unit || ""}</span>
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums text-slate-600 dark:text-slate-300">
                              {formatOriginalCurrency(
                                u.originalCost,
                                serviceUsage.originalCurrency
                              )}
                            </td>
                            <td className="px-4 py-2 text-right tabular-nums font-bold text-slate-900 dark:text-white">
                              {formatVnd(u.cost)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ))}

                {activeTab === "models" && (
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-white dark:bg-slate-900 z-10">
                      <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                        <th className="px-4 py-2.5 font-semibold">Model ID</th>
                        <th className="px-3 py-2.5 text-right font-semibold">
                          Requests
                        </th>
                        <th className="px-3 py-2.5 text-right font-semibold">Input</th>
                        <th className="px-4 py-2.5 text-right font-semibold">Output</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                      {aiModels.map((m, idx) => (
                        <tr key={`${m.modelId || "model"}-${idx}`}>
                          <td className="px-4 py-2.5 font-mono font-semibold text-slate-800 dark:text-slate-100">
                            {m.modelId || "—"}
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums text-slate-700 dark:text-slate-300">
                            {m.requests.toLocaleString("vi-VN")}
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums text-slate-700 dark:text-slate-300">
                            {m.inputTokens.toLocaleString("vi-VN")}
                          </td>
                          <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-[#496b53] dark:text-[#b5dec0]">
                            {m.outputTokens.toLocaleString("vi-VN")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {activeTab === "resources" && (
                  <div className="p-4 space-y-4 text-xs">
                    <div className="space-y-2">
                      <span className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                        <Cpu className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]" />
                        Tài nguyên cấu hình ({configuredResources.length})
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {configuredResources.map((res) => (
                          <span
                            key={res}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                          >
                            {res}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <span className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-[#2E90D9]" />
                        Tài nguyên đang sử dụng ({usedResources.length})
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {usedResources.map((res) => (
                          <span
                            key={res}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0]"
                          >
                            {res}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
