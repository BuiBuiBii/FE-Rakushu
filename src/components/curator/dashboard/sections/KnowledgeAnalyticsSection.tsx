"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  BookOpen,
  ArrowUpRight,
  ArrowRight,
  Inbox,
  BarChart3,
  CheckCircle2,
  Layers,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Cell,
} from "recharts";
import { CuratorKnowledgeAnalyticsDto } from "@/types/curator-dashboard";
import { cn } from "@/lib/utils";

interface KnowledgeAnalyticsSectionProps {
  analytics: CuratorKnowledgeAnalyticsDto;
  periodDays: number;
}

const COLLECTION_TYPE_META: Record<
  string,
  { label: string; color: string; description: string }
> = {
  Mixed: {
    label: "Hỗn hợp",
    color: "#8B5CF6",
    description: "Bao gồm cả từ đơn, cụm từ, ngữ pháp & thuật ngữ",
  },
  Word: {
    label: "Từ đơn",
    color: "#0284C7",
    description: "Từ vựng đơn lẻ phân theo trình độ JLPT & chủ đề",
  },
  Terminology: {
    label: "Thuật ngữ",
    color: "#F59E0B",
    description: "Thuật ngữ chuyên ngành IT, Kinh tế thương mại, Y khoa",
  },
  Collocation: {
    label: "Cụm từ",
    color: "#7da78c",
    description: "Các quán dụng ngữ, cụm từ cố định thường gặp",
  },
  Grammar: {
    label: "Ngữ pháp",
    color: "#5B8267",
    description: "Mẫu câu liên kết và cấu trúc ngữ pháp",
  },
  ProperNoun: {
    label: "Danh từ riêng",
    color: "#EC4899",
    description: "Tên riêng nhân vật, địa danh, tổ chức và thương hiệu",
  },
};

const COLLECTION_SCOPE_LABELS: Record<string, string> = {
  Domain: "Chuyên ngành",
  General: "Phổ thông",
  Franchise: "Văn hóa / Phim ảnh",
  Custom: "Tùy chỉnh",
};

export function KnowledgeAnalyticsSection({
  analytics,
  periodDays,
}: KnowledgeAnalyticsSectionProps) {
  const [isMounted, setIsMounted] = useState<boolean>(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const topCollections = useMemo(() => {
    return (analytics.featuredCollections ?? []).slice(0, 4);
  }, [analytics.featuredCollections]);

  // All 6 KnowledgeCollectionType values (including ProperNoun) from BE aggregation
  const typeChartData = useMemo(() => {
    const total = analytics.totalCollections || 1;
    const dist = analytics.collectionTypeDistribution ?? [];

    return dist.map((item) => {
      const meta = COLLECTION_TYPE_META[item.collectionType] ?? {
        label: item.collectionType,
        color: "#64748B",
        description: item.collectionType,
      };
      return {
        name: meta.label,
        code: item.collectionType,
        count: item.totalCount,
        activeCount: item.activeCount,
        percent:
          typeof item.percentage === "number"
            ? Number(item.percentage.toFixed(1))
            : analytics.totalCollections > 0
            ? Number(((item.totalCount / total) * 100).toFixed(1))
            : 0,
        color: meta.color,
        description: meta.description,
      };
    });
  }, [analytics.collectionTypeDistribution, analytics.totalCollections]);

  const maxY = useMemo(() => {
    const m = Math.max(...typeChartData.map((d) => d.count), 3);
    return m < 5 ? 5 : m + 2;
  }, [typeChartData]);

  return (
    <div className="space-y-2.5">
      {/* Tiêu đề Phần 4 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-0.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold shrink-0">
            <BookOpen className="w-4.5 h-4.5" />
          </div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            Trung tâm Tri thức &amp; Kho từ điển
          </h2>
        </div>
      </div>

      {/* 2 THẺ TÁCH RỜI: TRÁI 60% + PHẢI 40% */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-3.5 sm:gap-4 items-stretch">
        {/* THẺ TRÁI (60%) */}
        <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800/80 flex-wrap">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Tổng quan bộ sưu tập tri thức
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {analytics.pendingOovUnitsCount > 0 && (
                  <span className="text-[11px] font-mono font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-900/40 px-2 py-0.5 rounded-full">
                    OOV chờ duyệt: {analytics.pendingOovUnitsCount}
                  </span>
                )}
                <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full">
                  Tổng: {analytics.totalCollections} bộ sưu tập
                </span>
              </div>
            </div>

            {/* 1. Ba ô tóm tắt quy mô */}
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e]/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Tổng số bộ sưu tập</span>
                <span className="text-xl font-black font-mono text-purple-600 dark:text-purple-400 block my-0.5">
                  {analytics.totalCollections}
                </span>
                <span className="text-[11px] text-slate-400">
                  {analytics.activeCollectionsCount} hoạt động • {analytics.inactiveCollectionsCount} tạm dừng
                </span>
              </div>

              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e]/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Mục từ điển hoạt động</span>
                <span className="text-xl font-black font-mono text-[#5B8267] dark:text-[#b5dec0] block my-0.5">
                  {analytics.activeUnitsCount}
                </span>
                <span className="text-[11px] text-slate-400">
                  Toàn kho có {analytics.periodNewUnitsCount} mục mới trong {periodDays} ngày
                </span>
              </div>

              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e]/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Đơn vị kiến thức chờ kích hoạt</span>
                <span className="text-xl font-black font-mono text-amber-600 dark:text-amber-400 block my-0.5">
                  {analytics.pendingUnitsCount}
                </span>
                <span className="text-[11px] text-slate-400">
                  Có {analytics.lowConfidenceLearningUnitsCount} đơn vị học tập trong video cần kiểm tra (độ tin cậy &lt;70%)
                </span>
              </div>
            </div>

            {/* 2. BIỂU ĐỒ CỘT PHÂN BỔ ĐỦ 6 LOẠI BỘ SƯU TẬP (GỒM PROPERNOUN) */}
            <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-[#0e161e]/60 border border-slate-200/60 dark:border-slate-800/60 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Phân bổ {analytics.totalCollections} Bộ sưu tập theo Kiểu nội dung
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">
                  Đủ 6 nhóm phân loại Master
                </span>
              </div>

              <div className="w-full h-48 sm:h-56 pt-1">
                {!isMounted ? (
                  <div className="w-full h-full bg-slate-100 dark:bg-slate-800/40 rounded-lg animate-pulse" />
                ) : analytics.totalCollections === 0 ? (
                  <div className="h-full w-full flex flex-col items-center justify-center text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0e161e]/30 px-4">
                    <Inbox className="w-7 h-7 text-slate-300 dark:text-slate-600 mb-2" />
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Chưa có bộ sưu tập tri thức nào
                    </p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={typeChartData}
                      margin={{ top: 12, right: 16, left: 0, bottom: 4 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#94A3B8"
                        opacity={0.15}
                        vertical={false}
                      />

                      <XAxis
                        dataKey="name"
                        stroke="#94A3B8"
                        fontSize={10}
                        tickLine={false}
                        axisLine={{ stroke: "#94A3B8", opacity: 0.2 }}
                        interval={0}
                      />

                      <YAxis
                        stroke="#94A3B8"
                        fontSize={10}
                        tickLine={false}
                        axisLine={{ stroke: "#94A3B8", opacity: 0.2 }}
                        domain={[0, maxY]}
                        allowDecimals={false}
                        width={36}
                      />

                      <RechartsTooltip
                        cursor={false}
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const item = payload[0].payload;
                            return (
                              <div className="rounded-xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-2.5 shadow-lg text-xs space-y-1.5 z-50 max-w-[240px]">
                                <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
                                  <span
                                    className="w-2.5 h-2.5 rounded-full shrink-0"
                                    style={{ backgroundColor: item.color }}
                                  />
                                  <span>{item.name}</span>
                                </div>
                                <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                                  <span>Số bộ sưu tập:</span>
                                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                                    {item.count} bộ ({item.activeCount} hoạt động)
                                  </span>
                                </div>
                                <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                                  <span>Tỷ trọng:</span>
                                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                                    {item.percent}%
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                                  {item.description}
                                </p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />

                      <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={42}>
                        {typeChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* THẺ PHẢI (40%): BỘ SƯU TẬP NỔI BẬT */}
        <section className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Bộ sưu tập tri thức nổi bật
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                {analytics.totalKnowledgeUnits} mục từ
              </span>
            </div>

            {topCollections.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-center p-3">
                <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-2">
                  <Inbox className="w-4.5 h-4.5" />
                </div>
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                  Không tìm thấy bộ sưu tập nào
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Chưa có bộ sưu tập tri thức nào được khởi tạo.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {topCollections.map((col) => {
                  const typeLabel =
                    COLLECTION_TYPE_META[col.collectionType]?.label || col.collectionType;
                  const scopeLabel = COLLECTION_SCOPE_LABELS[col.scope] || col.scope;

                  return (
                    <div
                      key={col.id}
                      className="rounded-xl border p-2.5 transition-all text-xs flex flex-col justify-between gap-1.5 bg-slate-50/60 dark:bg-[#0e161e]/40 border-slate-200/70 dark:border-slate-800/70"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={cn(
                              "px-1.5 py-0.5 rounded-full text-[10px] font-bold shrink-0",
                              col.isActive
                                ? "bg-[#5B8267]/12 text-[#3d654a] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/50"
                                : "bg-slate-100 text-slate-500 dark:bg-slate-800 border border-slate-200"
                            )}
                          >
                            {col.isActive ? "Hoạt động" : "Tạm dừng"}
                          </span>
                          <span className="font-bold text-slate-800 dark:text-slate-200 text-xs truncate">
                            {col.name}
                          </span>
                        </div>

                        <Link
                          href={`/curator/knowledge?tab=dictionary&collectionId=${encodeURIComponent(
                            col.id
                          )}&collectionName=${encodeURIComponent(
                            col.name
                          )}&collectionCode=${encodeURIComponent(
                            col.code
                          )}&collectionType=${encodeURIComponent(col.collectionType)}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#5B8267] hover:bg-[#476852] text-white font-bold text-[11px] shadow-2xs transition-colors shrink-0"
                        >
                          <span>Xem kho</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>

                      <div className="flex items-center justify-between gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                          <span className="px-1.5 py-0.5 rounded font-semibold bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 border border-purple-200/60 dark:border-purple-800/60">
                            {typeLabel}
                          </span>
                          <span className="px-1.5 py-0.5 rounded font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60">
                            {scopeLabel}
                          </span>
                        </div>
                        <span className="font-mono font-bold text-slate-600 dark:text-slate-300 shrink-0">
                          {col.itemsCount} mục
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
            <Link
              href="/curator/knowledge?tab=dictionary"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold transition-all shadow-2xs cursor-pointer"
            >
              <span>Mở Kho từ điển</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
