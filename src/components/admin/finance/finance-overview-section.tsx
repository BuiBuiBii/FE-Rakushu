"use client";

import React, { useMemo, useState } from "react";
import {
  ComposedChart,
  Bar,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import {
  BarChart3,
  ArrowUpDown,
  ChevronRight,
  Layers,
  Calendar,
  Cloud,
  TrendingUp,
} from "lucide-react";
import {
  ExternalServiceName,
  FinanceSummaryDto,
  MonthlyFinanceDto,
  ServiceExpenseDto,
} from "@/types/finance-analytics";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { FinanceKpiCards } from "@/components/admin/finance/finance-kpi-cards";
import { FinanceDetailTableCompact } from "@/components/admin/finance/finance-detail-table-compact";
import {
  formatOriginalCurrency,
  formatVnd,
  formatVndShort,
  matchExpenseToServiceKey,
} from "./finance-constants";
import { cn } from "@/lib/utils";

type HeroSeriesKey = "revenue" | "expenses" | "netProfit" | "profitMargin";
type ArchitectureSeriesKey =
  | "profitMargin"
  | "awsExpenses"
  | "azureExpenses"
  | "retainedProfit";
type RangeSeriesKey = "completedPayments" | "revenue" | "expenses";

interface ChartSortToggleButtonProps {
  sortByProfitAscending: boolean;
  onToggle: () => void;
}

function ChartSortToggleButton({
  sortByProfitAscending,
  onToggle,
}: ChartSortToggleButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer",
        sortByProfitAscending
          ? "bg-[#5B8267] text-white border-[#5B8267]"
          : "bg-[#5B8267]/10 dark:bg-[#5B8267]/20 text-[#3d654a] dark:text-[#b5dec0] border-[#5B8267]/35 dark:border-[#7da78c]/45 hover:bg-[#5B8267]/20"
      )}
      title="Đổi thứ tự sắp xếp dữ liệu theo lợi nhuận ròng tăng dần"
    >
      <ArrowUpDown className="w-3 h-3" />
      <span>{sortByProfitAscending ? "Lãi tăng dần" : "Theo tháng"}</span>
    </button>
  );
}

interface LegendSeriesButtonProps {
  hidden: boolean;
  onToggle: () => void;
  swatchClassName: string;
  label: string;
}

function LegendSeriesButton({
  hidden,
  onToggle,
  swatchClassName,
  label,
}: LegendSeriesButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={!hidden}
      className={cn(
        "inline-flex items-center gap-1.5 transition-opacity cursor-pointer",
        hidden ? "opacity-40" : "text-slate-800 dark:text-slate-100"
      )}
    >
      <span className={cn("w-6 h-2.5 rounded-sm inline-block", swatchClassName)} />
      <span>{label}</span>
    </button>
  );
}

function sortChartPoints<T extends { month: number; netProfit: number }>(
  points: T[],
  sortByProfitAscending: boolean
): T[] {
  return [...points].sort((a, b) =>
    sortByProfitAscending
      ? a.netProfit - b.netProfit || a.month - b.month
      : a.month - b.month
  );
}

export function hasMonthlyFinanceData(m: MonthlyFinanceDto): boolean {
  return (
    (m.revenue || 0) !== 0 ||
    (m.expenses || 0) !== 0 ||
    (m.awsExpenses || 0) !== 0 ||
    (m.azureExpenses || 0) !== 0 ||
    (m.netProfit || 0) !== 0 ||
    (m.completedPayments || 0) > 0 ||
    (Array.isArray(m.expensesByService) && m.expensesByService.length > 0)
  );
}

function buildFinanceChartPoints(monthlyBreakdown: MonthlyFinanceDto[]) {
  return monthlyBreakdown.filter(hasMonthlyFinanceData).map((item) => ({
    monthLabel: `Th${item.month}`,
    month: item.month,
    revenue: item.revenue || 0,
    expenses: item.expenses || 0,
    awsExpenses: item.awsExpenses || 0,
    azureExpenses: item.azureExpenses || 0,
    netProfit: item.netProfit || 0,
    retainedProfit: Math.max(0, item.netProfit || 0),
    profitMargin: Number((item.profitMargin || 0).toFixed(1)),
    completedPayments: item.completedPayments || 0,
  }));
}

interface FinanceHeroChartProps {
  summary: FinanceSummaryDto | null;
  isLoading: boolean;
  sortByProfitAscending: boolean;
  onToggleSortByProfit: () => void;
  operatingProfitOnly?: boolean;
}

export function FinanceHeroChart({
  summary,
  isLoading,
  sortByProfitAscending,
  onToggleSortByProfit,
  operatingProfitOnly = false,
}: FinanceHeroChartProps) {
  const [hiddenHeroSeries, setHiddenHeroSeries] = useState<
    Record<HeroSeriesKey, boolean>
  >({
    revenue: false,
    expenses: false,
    netProfit: false,
    profitMargin: false,
  });

  const toggleHeroSeries = (key: HeroSeriesKey) => {
    setHiddenHeroSeries((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const chartData = useMemo(
    () => buildFinanceChartPoints(summary?.monthlyBreakdown || []),
    [summary]
  );

  const heroChartConfig = {
    revenue: {
      label: "Doanh thu (VND)",
      color: "#5B8267",
    },
    expenses: {
      label: "Tổng chi phí (VND)",
      color: "#f59e0b",
    },
    netProfit: {
      label: "Lợi nhuận ròng (VND)",
      color: "#2E90D9",
    },
    profitMargin: {
      label: "Biên lợi nhuận (%)",
      color: "#9ad1ab",
    },
  };

  return (
    <div className="h-full rounded-3xl bg-white dark:bg-[#111924] border border-slate-300/90 dark:border-slate-700/80 p-4 shadow-sm flex flex-col justify-between gap-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#5B8267] dark:text-[#b5dec0]" />
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
              {operatingProfitOnly ? "Chi phí vận hành & Lợi nhuận" : "Biểu đồ Quản trị Tài chính"}
            </h2>
          </div>

          <ChartSortToggleButton
            sortByProfitAscending={sortByProfitAscending}
            onToggle={onToggleSortByProfit}
          />
        </div>

        <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#5B8267]/12 dark:bg-[#5B8267]/20 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/30 dark:border-[#7da78c]/45 self-start sm:self-auto">
          Năm {summary?.year || new Date().getFullYear()}
        </span>
      </div>

      <FinanceKpiCards summary={summary} isLoading={isLoading} />

      <>
      {/* Framed Pill Legend Controls */}
      <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-semibold">
         <LegendSeriesButton
          hidden={hiddenHeroSeries.netProfit}
          onToggle={() => toggleHeroSeries("netProfit")}
          swatchClassName="border-2 border-[#2E90D9] bg-[#2E90D9]/25"
          label="Lợi nhuận ròng"
          />
         <LegendSeriesButton
          hidden={hiddenHeroSeries.expenses}
          onToggle={() => toggleHeroSeries("expenses")}
          swatchClassName="border border-amber-500 bg-amber-500/45"
          label="Tổng chi phí"
        />
         <LegendSeriesButton
          hidden={hiddenHeroSeries.profitMargin}
          onToggle={() => toggleHeroSeries("profitMargin")}
          swatchClassName="border-2 border-dashed border-[#7da78c] dark:border-[#b5dec0] bg-[#5B8267]/10"
          label="Biên LN (%)"
        />
         {!operatingProfitOnly && <LegendSeriesButton
          hidden={hiddenHeroSeries.revenue}
          onToggle={() => toggleHeroSeries("revenue")}
          swatchClassName="border border-[#7da78c] bg-[#5B8267]/45"
          label="Doanh thu"
         />}
      </div>

      {isLoading ? (
        <div className="h-[340px] min-h-[340px] w-full flex-none rounded-2xl bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
      ) : chartData.length === 0 ? (
        <div className="h-[340px] min-h-[340px] w-full flex flex-none flex-col items-center justify-center text-center p-6 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            Chưa có tháng nào phát sinh dữ liệu
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Thử chọn năm hoặc bộ lọc tháng khác.
          </p>
        </div>
      ) : (
        <div className="w-full h-[340px] min-h-[340px] flex-none">
          <ChartContainer
            config={heroChartConfig}
            className="h-full w-full [&_.recharts-cartesian-axis-tick_text]:fill-slate-700 dark:[&_.recharts-cartesian-axis-tick_text]:fill-slate-200"
          >
            <ComposedChart
              data={chartData}
              barGap={6}
              margin={{ top: 8, right: 8, left: 2, bottom: 4 }}
            >
              <defs>
                <linearGradient id="netProfitAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2E90D9" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="#2E90D9" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="revenueBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#5B8267" stopOpacity={0.58} />
                  <stop offset="100%" stopColor="#5B8267" stopOpacity={0.22} />
                </linearGradient>
                <linearGradient id="expenseBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.58} />
                  <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.22} />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="2 3"
                stroke="#94a3b8"
                opacity={0.25}
              />
              <XAxis
                dataKey="monthLabel"
                tickLine={false}
                axisLine={{ stroke: "#475569", strokeOpacity: 0.4 }}
                tickMargin={8}
                fontSize={11}
                fontWeight={600}
              />
              <YAxis
                yAxisId="vnd"
                tickLine={false}
                axisLine={false}
                fontSize={11}
                width={56}
                tickFormatter={(v) => formatVndShort(Number(v)).replace(" ₫", "")}
              />
              <YAxis
                yAxisId="pct"
                orientation="right"
                tickLine={false}
                axisLine={false}
                fontSize={11}
                width={44}
                tickFormatter={(v) => `${v}%`}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(label) =>
                      `Tháng ${String(label).replace(/^Th/, "")}`
                    }
                    valueFormatter={(value, item) =>
                      item.dataKey === "profitMargin"
                        ? `${Number(value).toFixed(1)}%`
                        : formatVnd(Number(value))
                    }
                  />
                }
              />

              {!operatingProfitOnly && !hiddenHeroSeries.revenue && (
                <Bar
                  yAxisId="vnd"
                  dataKey="revenue"
                  name="Doanh thu"
                  fill="url(#revenueBarGrad)"
                  stroke="#7da78c"
                  strokeWidth={1.25}
                  radius={[4, 4, 0, 0]}
                  barSize={22}
                />
              )}

              {!hiddenHeroSeries.expenses && (
                <Bar
                  yAxisId="vnd"
                  dataKey="expenses"
                  name="Tổng chi phí"
                  fill="url(#expenseBarGrad)"
                  stroke="#f59e0b"
                  strokeWidth={1.25}
                  radius={[4, 4, 0, 0]}
                  barSize={22}
                />
              )}

              {!hiddenHeroSeries.netProfit && (
                <Area
                  yAxisId="vnd"
                  type="monotone"
                  dataKey="netProfit"
                  name="Lợi nhuận ròng"
                  stroke="#2E90D9"
                  strokeWidth={2.5}
                  fill="url(#netProfitAreaGrad)"
                  dot={{
                    r: 3.5,
                    fill: "#2E90D9",
                    stroke: "#ffffff",
                    strokeWidth: 1.2,
                  }}
                  activeDot={{ r: 5.5, fill: "#2E90D9" }}
                />
              )}

              {!hiddenHeroSeries.profitMargin && (
                <Line
                  yAxisId="pct"
                  type="monotone"
                  dataKey="profitMargin"
                  name="Biên LN (%)"
                  stroke="#9ad1ab"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 2.5, fill: "#9ad1ab" }}
                />
              )}
            </ComposedChart>
          </ChartContainer>
        </div>
      )}
      </>
    </div>
  );
}

interface FinanceOverviewSectionProps {
  summary: FinanceSummaryDto | null;
  isLoading: boolean;
  onSelectService: (service: ExternalServiceName) => void;
}

export function FinanceOverviewSection({
  summary,
  isLoading,
  onSelectService,
}: FinanceOverviewSectionProps) {
  const [archSortByProfit, setArchSortByProfit] = useState(false);
  const [rangeSortByProfit, setRangeSortByProfit] = useState(false);

  const [hiddenArchSeries, setHiddenArchSeries] = useState<
    Record<ArchitectureSeriesKey, boolean>
  >({
    profitMargin: false,
    awsExpenses: false,
    azureExpenses: false,
    retainedProfit: false,
  });

  const [hiddenRangeSeries, setHiddenRangeSeries] = useState<
    Record<RangeSeriesKey, boolean>
  >({
    completedPayments: false,
    revenue: false,
    expenses: false,
  });

  const toggleArchSeries = (key: ArchitectureSeriesKey) => {
    setHiddenArchSeries((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleRangeSeries = (key: RangeSeriesKey) => {
    setHiddenRangeSeries((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const activeMonthlyRows: MonthlyFinanceDto[] = useMemo(
    () => (summary?.monthlyBreakdown || []).filter(hasMonthlyFinanceData),
    [summary]
  );

  const expensesByService: ServiceExpenseDto[] = useMemo(() => {
    const list = summary?.expensesByService || [];
    return [...list].sort((a, b) => (b.cost || 0) - (a.cost || 0));
  }, [summary]);

  const baseChartData = useMemo(
    () => buildFinanceChartPoints(summary?.monthlyBreakdown || []),
    [summary]
  );

  const archChartData = useMemo(
    () => sortChartPoints(baseChartData, archSortByProfit),
    [baseChartData, archSortByProfit]
  );

  const rangeChartData = useMemo(
    () => sortChartPoints(baseChartData, rangeSortByProfit),
    [baseChartData, rangeSortByProfit]
  );

  const architectureChartConfig = {
    awsExpenses: {
      label: "Chi phí AWS (VND)",
      color: "#f59e0b",
    },
    azureExpenses: {
      label: "Chi phí Azure (VND)",
      color: "#2E90D9",
    },
    retainedProfit: {
      label: "Lợi nhuận giữ lại (VND)",
      color: "#5B8267",
    },
    profitMargin: {
      label: "Biên lợi nhuận (%)",
      color: "#b5dec0",
    },
  };

  const rangeChartConfig = {
    revenue: {
      label: "Doanh thu (VND)",
      color: "#5B8267",
    },
    expenses: {
      label: "Chi phí (VND)",
      color: "#2E90D9",
    },
    completedPayments: {
      label: "Đơn hoàn tất",
      color: "#f59e0b",
    },
  };

  const totalExpenses = summary?.totalExpenses || 0;
  const awsShare =
    totalExpenses > 0 ? ((summary?.awsExpenses || 0) / totalExpenses) * 100 : 0;
  const azureShare =
    totalExpenses > 0 ? ((summary?.azureExpenses || 0) / totalExpenses) * 100 : 0;

  return (
    <div className="space-y-6">
      {false && (<>
      {/* SECTION DIVIDER */}
      <div className="flex items-center gap-3 pt-1">
        <span className="text-xs font-extrabold uppercase tracking-widest text-slate-700 dark:text-slate-200 shrink-0">
          Cấu trúc Dòng tiền &amp; Phân tích Hạ tầng
        </span>
        <div className="h-px flex-1 bg-slate-300 dark:bg-slate-700/80" />
      </div>

      {/* TWO SIDE-BY-SIDE TELEMETRY CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Graph (6 cols): Stacked Bar Architecture + Margin Curve */}
        <div className="lg:col-span-6 rounded-3xl bg-white dark:bg-[#111924] border border-slate-300/90 dark:border-slate-700/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Cloud className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0]" />
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  Cấu trúc Chi phí Cloud &amp; Lợi nhuận
                </h3>
                <ChartSortToggleButton
                  sortByProfitAscending={archSortByProfit}
                  onToggle={() => setArchSortByProfit((prev) => !prev)}
                />
              </div>
              <span className="inline-block mt-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-[#5B8267]/12 dark:bg-[#5B8267]/20 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/30 dark:border-[#7da78c]/45">
                AWS · Azure · Lợi nhuận giữ lại &amp; Biên LN %
              </span>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300/80 dark:border-slate-700">
              AWS {awsShare.toFixed(0)}% · Azure {azureShare.toFixed(0)}%
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-xs font-semibold pt-1">
            <LegendSeriesButton
              hidden={hiddenArchSeries.profitMargin}
              onToggle={() => toggleArchSeries("profitMargin")}
              swatchClassName="border-2 border-[#7da78c] dark:border-[#b5dec0] bg-[#b5dec0]/35"
              label="Biên LN (%)"
            />
            <LegendSeriesButton
              hidden={hiddenArchSeries.awsExpenses}
              onToggle={() => toggleArchSeries("awsExpenses")}
              swatchClassName="border border-amber-500 bg-amber-500/75"
              label="AWS"
            />
            <LegendSeriesButton
              hidden={hiddenArchSeries.azureExpenses}
              onToggle={() => toggleArchSeries("azureExpenses")}
              swatchClassName="border border-[#2E90D9] bg-[#2E90D9]/75"
              label="Azure"
            />
            <LegendSeriesButton
              hidden={hiddenArchSeries.retainedProfit}
              onToggle={() => toggleArchSeries("retainedProfit")}
              swatchClassName="border border-[#5B8267] bg-[#5B8267]/75"
              label="Lợi nhuận"
            />
          </div>

          {isLoading ? (
            <div className="h-64 w-full rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ) : archChartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs font-medium text-slate-500 dark:text-slate-400">
              Chưa có tháng nào phát sinh dữ liệu
            </div>
          ) : (
            <div className="h-64 w-full">
              <ChartContainer
                config={architectureChartConfig}
                className="h-full w-full [&_.recharts-cartesian-axis-tick_text]:fill-slate-700 dark:[&_.recharts-cartesian-axis-tick_text]:fill-slate-200"
              >
                <ComposedChart
                  data={archChartData}
                  margin={{ top: 8, right: 8, left: 2, bottom: 6 }}
                >
                  <CartesianGrid
                    strokeDasharray="2 3"
                    vertical={false}
                    stroke="#94a3b8"
                    opacity={0.25}
                  />
                  <XAxis
                    dataKey="monthLabel"
                    tickLine={false}
                    axisLine={{ stroke: "#475569", strokeOpacity: 0.4 }}
                    tickMargin={8}
                    fontSize={11}
                    fontWeight={600}
                  />
                  <YAxis
                    yAxisId="vnd"
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                    width={54}
                    tickFormatter={(v) => formatVndShort(Number(v)).replace(" ₫", "")}
                    label={{
                      value: "VND",
                      angle: -90,
                      position: "insideLeft",
                      offset: 4,
                      style: { fill: "#94a3b8", fontSize: 10, fontWeight: 700 },
                    }}
                  />
                  <YAxis
                    yAxisId="margin"
                    orientation="right"
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                    width={42}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        labelFormatter={(label) =>
                          `Tháng ${String(label).replace(/^Th/, "")}`
                        }
                        valueFormatter={(value, item) =>
                          item.dataKey === "profitMargin"
                            ? `${Number(value).toFixed(1)}%`
                            : formatVnd(Number(value))
                        }
                      />
                    }
                  />
                  {!hiddenArchSeries.awsExpenses && (
                    <Bar
                      yAxisId="vnd"
                      dataKey="awsExpenses"
                      stackId="stack"
                      name="AWS"
                      fill="#f59e0b"
                      radius={
                        hiddenArchSeries.azureExpenses &&
                        hiddenArchSeries.retainedProfit
                          ? [4, 4, 0, 0]
                          : undefined
                      }
                      barSize={26}
                    />
                  )}
                  {!hiddenArchSeries.azureExpenses && (
                    <Bar
                      yAxisId="vnd"
                      dataKey="azureExpenses"
                      stackId="stack"
                      name="Azure"
                      fill="#2E90D9"
                      radius={
                        hiddenArchSeries.retainedProfit ? [4, 4, 0, 0] : undefined
                      }
                      barSize={26}
                    />
                  )}
                  {!hiddenArchSeries.retainedProfit && (
                    <Bar
                      yAxisId="vnd"
                      dataKey="retainedProfit"
                      stackId="stack"
                      name="Lợi nhuận"
                      fill="#5B8267"
                      radius={[4, 4, 0, 0]}
                      barSize={26}
                    />
                  )}
                  {!hiddenArchSeries.profitMargin && (
                    <Line
                      yAxisId="margin"
                      type="monotone"
                      dataKey="profitMargin"
                      name="Biên LN (%)"
                      stroke="#b5dec0"
                      strokeWidth={2.2}
                      dot={{
                        r: 3.5,
                        fill: "#b5dec0",
                        stroke: "#3d654a",
                        strokeWidth: 1.5,
                      }}
                    />
                  )}
                </ComposedChart>
              </ChartContainer>
            </div>
          )}
        </div>

        {/* Right Graph (6 cols): Paired Range Bars (Doanh thu vs Chi phí) + Orders Line */}
        <div className="lg:col-span-6 rounded-3xl bg-white dark:bg-[#111924] border border-slate-300/90 dark:border-slate-700/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#2E90D9]" />
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  Biên độ Thu – Chi &amp; Đơn hàng
                </h3>
                <ChartSortToggleButton
                  sortByProfitAscending={rangeSortByProfit}
                  onToggle={() => setRangeSortByProfit((prev) => !prev)}
                />
              </div>
              <span className="inline-block mt-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-[#2E90D9]/12 text-[#2E90D9] border border-[#2E90D9]/30">
                So sánh Doanh thu vs Chi phí &amp; Giao dịch hoàn tất
              </span>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300/80 dark:border-slate-700">
              {(summary?.completedPayments ?? 0).toLocaleString("vi-VN")} đơn
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-semibold pt-1">
            <LegendSeriesButton
              hidden={hiddenRangeSeries.completedPayments}
              onToggle={() => toggleRangeSeries("completedPayments")}
              swatchClassName="border-2 border-amber-500 bg-amber-500/25"
              label="Đơn hoàn tất"
            />
            <LegendSeriesButton
              hidden={hiddenRangeSeries.revenue}
              onToggle={() => toggleRangeSeries("revenue")}
              swatchClassName="border border-[#5B8267] bg-[#5B8267]/75"
              label="Doanh thu"
            />
            <LegendSeriesButton
              hidden={hiddenRangeSeries.expenses}
              onToggle={() => toggleRangeSeries("expenses")}
              swatchClassName="border border-[#2E90D9] bg-[#2E90D9]/75"
              label="Chi phí"
            />
          </div>

          {isLoading ? (
            <div className="h-64 w-full rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ) : rangeChartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs font-medium text-slate-500 dark:text-slate-400">
              Chưa có tháng nào phát sinh dữ liệu
            </div>
          ) : (
            <div className="h-64 w-full">
              <ChartContainer
                config={rangeChartConfig}
                className="h-full w-full [&_.recharts-cartesian-axis-tick_text]:fill-slate-700 dark:[&_.recharts-cartesian-axis-tick_text]:fill-slate-200"
              >
                <ComposedChart
                  data={rangeChartData}
                  barGap={4}
                  margin={{ top: 8, right: 8, left: 2, bottom: 6 }}
                >
                  <CartesianGrid
                    strokeDasharray="2 3"
                    vertical={false}
                    stroke="#94a3b8"
                    opacity={0.25}
                  />
                  <XAxis
                    dataKey="monthLabel"
                    tickLine={false}
                    axisLine={{ stroke: "#475569", strokeOpacity: 0.4 }}
                    tickMargin={8}
                    fontSize={11}
                    fontWeight={600}
                  />
                  <YAxis
                    yAxisId="vnd"
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                    width={54}
                    tickFormatter={(v) => formatVndShort(Number(v)).replace(" ₫", "")}
                    label={{
                      value: "VND",
                      angle: -90,
                      position: "insideLeft",
                      offset: 4,
                      style: { fill: "#94a3b8", fontSize: 10, fontWeight: 700 },
                    }}
                  />
                  <YAxis
                    yAxisId="orders"
                    orientation="right"
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                    width={36}
                  />
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        labelFormatter={(label) =>
                          `Tháng ${String(label).replace(/^Th/, "")}`
                        }
                        valueFormatter={(value, item) =>
                          item.dataKey === "completedPayments"
                            ? `${Number(value).toLocaleString("vi-VN")} đơn`
                            : formatVnd(Number(value))
                        }
                      />
                    }
                  />
                  {!hiddenRangeSeries.revenue && (
                    <Bar
                      yAxisId="vnd"
                      dataKey="revenue"
                      name="Doanh thu"
                      fill="#5B8267"
                      radius={[3, 3, 0, 0]}
                      barSize={14}
                    />
                  )}
                  {!hiddenRangeSeries.expenses && (
                    <Bar
                      yAxisId="vnd"
                      dataKey="expenses"
                      name="Chi phí"
                      fill="#2E90D9"
                      radius={[3, 3, 0, 0]}
                      barSize={14}
                    />
                  )}
                  {!hiddenRangeSeries.completedPayments && (
                    <Line
                      yAxisId="orders"
                      type="monotone"
                      dataKey="completedPayments"
                      name="Đơn hoàn tất"
                      stroke="#f59e0b"
                      strokeWidth={2.5}
                      dot={{
                        r: 3.5,
                        fill: "#f59e0b",
                        stroke: "#111924",
                        strokeWidth: 1.2,
                      }}
                      activeDot={{ r: 5.5 }}
                    />
                  )}
                </ComposedChart>
              </ChartContainer>
            </div>
          )}
        </div>
      </div>

      </>)}

      <FinanceDetailTableCompact
        expensesByService={expensesByService}
        monthlyRows={activeMonthlyRows}
        totalExpenses={totalExpenses}
        isLoading={isLoading}
        onSelectService={onSelectService}
      />

      {false && (<>
      {/* SECTION DIVIDER */}
      <div className="flex items-center gap-3 pt-1">
        <span className="text-xs font-extrabold uppercase tracking-widest text-slate-700 dark:text-slate-200 shrink-0">
          Chi tiết Dịch vụ &amp; Bảng tổng hợp tháng
        </span>
        <div className="h-px flex-1 bg-slate-300 dark:bg-slate-700/80" />
      </div>

      {/* BOTTOM SECTION: Clickable Services List (4 cols) + Monthly Table (8 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Clickable Service Breakdown */}
        <div className="lg:col-span-4 rounded-3xl bg-white dark:bg-[#111924] border border-slate-300/90 dark:border-slate-700/80 p-5 shadow-sm flex flex-col justify-between gap-4">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cloud className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0]" />
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  AWS &amp; Azure · Chi phí theo dịch vụ
                </h3>
              </div>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                {expensesByService.length} dịch vụ
              </span>
            </div>

            <div className="space-y-2 max-h-[330px] overflow-y-auto pr-1">
              {isLoading ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse"
                  />
                ))
              ) : expensesByService.length === 0 ? (
                <div className="py-10 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
                  Không có phát sinh chi phí dịch vụ ngoài.
                </div>
              ) : (
                expensesByService.map((item, idx) => {
                  const matchedKey = matchExpenseToServiceKey(item);
                  const share =
                    totalExpenses > 0 ? ((item.cost || 0) / totalExpenses) * 100 : 0;

                  return (
                    <button
                      key={`${item.serviceName || "svc"}-${idx}`}
                      type="button"
                      disabled={!matchedKey}
                      onClick={() => matchedKey && onSelectService(matchedKey)}
                      className={cn(
                        "w-full text-left p-3 rounded-2xl border transition-all flex items-center justify-between gap-2.5",
                        matchedKey
                          ? "cursor-pointer border-slate-300/80 dark:border-slate-700/80 hover:border-[#5B8267] dark:hover:border-[#7da78c] hover:bg-[#5B8267]/8 dark:hover:bg-[#5B8267]/20 bg-slate-50 dark:bg-slate-800/50"
                          : "cursor-default opacity-80 border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/35"
                      )}
                      title={
                        matchedKey
                          ? "Bấm để mở trang chi tiết dịch vụ này"
                          : undefined
                      }
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              "px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase shrink-0",
                              (item.provider || "").toLowerCase().includes("azure")
                                ? "bg-sky-100 dark:bg-sky-950/70 text-sky-800 dark:text-sky-300"
                                : "bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300"
                            )}
                          >
                            {item.provider || "Cloud"}
                          </span>
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {item.serviceName || "Dịch vụ ngoài"}
                          </span>
                        </div>
                        <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                          {formatOriginalCurrency(item.originalCost, item.originalCurrency)}{" "}
                          · {share.toFixed(1)}%
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-xs font-black text-slate-950 dark:text-white tabular-nums">
                          {formatVnd(item.cost)}
                        </span>
                        {matchedKey && (
                          <ChevronRight className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0]" />
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-800">
            <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
              Bấm dịch vụ để xem chi tiết.
            </p>
            <button
              type="button"
              onClick={() => {
                const firstMatched = expensesByService
                  .map((e) => matchExpenseToServiceKey(e))
                  .find(Boolean);
                onSelectService(firstMatched || "AwsBedrock");
              }}
              className="text-xs font-bold text-[#496b53] dark:text-[#b5dec0] hover:underline cursor-pointer shrink-0"
            >
              Chi tiết dịch vụ →
            </button>
          </div>
        </div>

        {/* Monthly Breakdown Table (chỉ hiển thị tháng có dữ liệu) */}
        <div className="lg:col-span-8 rounded-3xl bg-white dark:bg-[#111924] border border-slate-300/90 dark:border-slate-700/80 shadow-sm overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0]" />
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              Chi tiết doanh thu, chi phí &amp; lợi nhuận theo tháng
            </h3>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100/90 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-[11px] font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  <th className="px-4 py-3">Tháng</th>
                  <th className="px-3 py-3 text-right">Doanh thu</th>
                  <th className="px-3 py-3 text-right">AWS</th>
                  <th className="px-3 py-3 text-right">Azure</th>
                  <th className="px-3 py-3 text-right">Tổng chi</th>
                  <th className="px-3 py-3 text-right">Lợi nhuận</th>
                  <th className="px-3 py-3 text-right">Biên LN</th>
                  <th className="px-4 py-3 text-right">Đơn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800 text-xs">
                {isLoading ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-5 py-10 text-center text-slate-500 dark:text-slate-300 font-medium"
                    >
                      Đang tải dữ liệu tài chính...
                    </td>
                  </tr>
                ) : activeMonthlyRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-5 py-10 text-center text-slate-500 dark:text-slate-300 font-medium"
                    >
                      Không có tháng nào phát sinh dữ liệu.
                    </td>
                  </tr>
                ) : (
                  activeMonthlyRows.map((m) => (
                    <tr
                      key={m.month}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="px-4 py-2.5 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        Tháng {m.month}
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold text-[#3d654a] dark:text-[#b5dec0] tabular-nums whitespace-nowrap">
                        {formatVnd(m.revenue)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold text-amber-700 dark:text-amber-300 tabular-nums whitespace-nowrap">
                        {formatVnd(m.awsExpenses)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold text-sky-700 dark:text-sky-300 tabular-nums whitespace-nowrap">
                        {formatVnd(m.azureExpenses)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold text-slate-800 dark:text-slate-100 tabular-nums whitespace-nowrap">
                        {formatVnd(m.expenses)}
                      </td>
                      <td
                        className={cn(
                          "px-3 py-2.5 text-right font-extrabold tabular-nums whitespace-nowrap",
                          m.netProfit >= 0
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        )}
                      >
                        {formatVnd(m.netProfit)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums whitespace-nowrap">
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-full text-[11px] font-bold border",
                            m.profitMargin >= 0
                              ? "bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border-[#5B8267]/30 dark:border-[#7da78c]/45"
                              : "bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/50"
                          )}
                        >
                          {m.profitMargin.toFixed(1)}%
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                        {m.completedPayments.toLocaleString("vi-VN")}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      </>)}
    </div>
  );
}
