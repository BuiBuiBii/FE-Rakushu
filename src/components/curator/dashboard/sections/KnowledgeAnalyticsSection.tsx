"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  BookOpen,
  Search,
  ArrowUpRight,
  Inbox,
  BarChart3,
  CheckCircle2,
  FolderTree,
} from "lucide-react";
import { CuratorKnowledgeAnalytics } from "@/types/curator-dashboard";
import { KnowledgeCollectionDto } from "@/types/knowledge-collection";
import { cn } from "@/lib/utils";

interface KnowledgeAnalyticsSectionProps {
  analytics: CuratorKnowledgeAnalytics;
  collections: KnowledgeCollectionDto[];
}

const COLLECTION_TYPE_LABELS: Record<string, string> = {
  Mixed: "Hỗn hợp",
  Word: "Từ vựng đơn",
  Terminology: "Thuật ngữ",
  Collocation: "Cụm từ",
  Grammar: "Ngữ pháp",
  ProperNoun: "Danh từ riêng",
};

const COLLECTION_SCOPE_LABELS: Record<string, string> = {
  Domain: "Chuyên ngành",
  General: "Phổ thông",
  Franchise: "Văn hóa / Phim ảnh",
  Custom: "Tùy chỉnh",
};

export function KnowledgeAnalyticsSection({
  analytics,
  collections,
}: KnowledgeAnalyticsSectionProps) {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const pageSize = 5;

  const filteredCollections = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return collections;
    return collections.filter(
      (c) =>
        c.name?.toLowerCase().includes(q) ||
        c.code?.toLowerCase().includes(q) ||
        c.collectionType?.toLowerCase().includes(q) ||
        c.scope?.toLowerCase().includes(q) ||
        c.description?.toLowerCase().includes(q)
    );
  }, [collections, searchQuery]);

  const totalPages = Math.ceil(filteredCollections.length / pageSize) || 1;
  const paginatedCollections = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredCollections.slice(start, start + pageSize);
  }, [filteredCollections, page, pageSize]);

  return (
    <div className="space-y-2.5">
      {/* ── Tiêu đề Phần 4: Trung tâm Tri thức & Kho từ điển ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-0.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold shrink-0">
            <BookOpen className="w-4.5 h-4.5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              Trung tâm Tri thức & Kho từ điển
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Quản lý các bộ sưu tập tri thức tổng quan và kho từ điển chuyên ngành cho toàn bộ hệ thống
            </p>
          </div>
        </div>

        <Link
          href="/curator/knowledge?tab=dictionary"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold transition-all shadow-2xs self-start sm:self-auto cursor-pointer"
        >
          <span>Mở Kho từ điển</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* ── 2 THẺ TÁCH RỜI: TRÁI 60% (lg:col-span-6) + PHẢI 40% (lg:col-span-4) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-3.5 sm:gap-4 items-stretch">
        {/* ========================================================================= */}
        {/* THẺ TRÁI (TỶ LỆ 6/10 = 60%): BẢNG TỔNG QUAN BỘ SƯU TẬP TRI THỨC (GỌN GÀNG)*/}
        {/* ========================================================================= */}
        <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            {/* Header Thẻ Trái */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#5B8267] dark:text-emerald-400 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Tổng quan bộ sưu tập tri thức
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {analytics.isMockData && (
                  <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/80 px-2 py-0.5 rounded-full">
                    Dữ liệu mẫu test
                  </span>
                )}
                <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full">
                  Tổng: {analytics.totalCollections} bộ sưu tập
                </span>
              </div>
            </div>

            {/* 1. Ba ô tóm tắt quy mô trực quan */}
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Bộ sưu tập Master</span>
                <span className="text-xl font-black font-mono text-purple-600 dark:text-purple-400 block my-0.5">
                  {analytics.totalCollections}
                </span>
                <span className="text-[11px] text-slate-400">bộ sưu tập</span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Đang hoạt động</span>
                <span className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400 block my-0.5">
                  {analytics.activeCollectionsCount}
                </span>
                <span className="text-[11px] text-slate-400">khả dụng</span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Mục trong từ điển</span>
                <span className="text-xl font-black font-mono text-slate-800 dark:text-slate-200 block my-0.5">
                  {analytics.totalKnowledgeUnits}
                </span>
                <span className="text-[11px] text-slate-400">từ vựng / tri thức</span>
              </div>
            </div>

            {/* 2. Phân loại theo Kiểu nội dung */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                Phân loại theo Kiểu nội dung:
              </span>
              <div className="flex flex-wrap gap-1.5">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60 text-slate-700 dark:text-slate-300 font-medium">
                  <span>Hỗn hợp:</span>
                  <strong className="font-mono font-bold text-purple-600 dark:text-purple-400">{analytics.typeDistribution.mixedCount}</strong>
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60 text-slate-700 dark:text-slate-300 font-medium">
                  <span>Từ vựng đơn:</span>
                  <strong className="font-mono font-bold text-sky-600 dark:text-sky-400">{analytics.typeDistribution.wordCount}</strong>
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60 text-slate-700 dark:text-slate-300 font-medium">
                  <span>Thuật ngữ:</span>
                  <strong className="font-mono font-bold text-amber-600 dark:text-amber-400">{analytics.typeDistribution.terminologyCount}</strong>
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60 text-slate-700 dark:text-slate-300 font-medium">
                  <span>Cụm từ &amp; Ngữ pháp:</span>
                  <strong className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {analytics.typeDistribution.collocationCount + analytics.typeDistribution.grammarCount}
                  </strong>
                </span>
              </div>
            </div>

            {/* 3. Phạm vi quản lý */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400">
                Phạm vi: <strong className="text-slate-900 dark:text-white font-bold">{analytics.scopeDistribution.domainCount} bộ Chuyên ngành</strong> • <strong className="text-slate-900 dark:text-white font-bold">{analytics.scopeDistribution.generalCount} bộ Phổ thông</strong>
              </span>
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                {analytics.activePercentage}% khả dụng
              </span>
            </div>
          </div>

          {/* Footer Thẻ Trái */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500">
            <span>Tình trạng kho:</span>
            <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
              {analytics.activeCollectionsCount} / {analytics.totalCollections} bộ sưu tập đang hoạt động
            </span>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* THẺ PHẢI (TỶ LỆ 4/10 = 40%): DỮ LIỆU THỰC TẾ CHỨNG MINH                  */}
        {/* ========================================================================= */}
        <section className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            {/* Header Thẻ Phải */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#5B8267] dark:text-emerald-400 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Dữ liệu thực tế chứng minh
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                {filteredCollections.length} bản ghi
              </span>
            </div>

            {/* Ô tìm kiếm */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Tìm theo tên bộ sưu tập, kiểu nội dung, phạm vi..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#5B8267] transition-colors"
              />
            </div>

            {/* Danh sách bộ sưu tập dạng thẻ con compact */}
            {filteredCollections.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-center p-3">
                <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-2">
                  <Inbox className="w-4.5 h-4.5" />
                </div>
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                  Không tìm thấy bộ sưu tập nào
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {searchQuery
                    ? `Không có kết quả khớp với "${searchQuery}".`
                    : "Chưa có bộ sưu tập tri thức nào được khởi tạo."}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {paginatedCollections.map((col) => (
                  <div
                    key={col.id}
                    className="rounded-xl border p-2.5 transition-all text-xs flex flex-col justify-between gap-1.5 bg-slate-50/60 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800/70"
                  >
                    {/* Dòng 1: Tên bộ sưu tập + Trạng thái badge + Nút xem kho */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={cn(
                            "px-1.5 py-0.2 rounded-full text-[10px] font-bold shrink-0",
                            col.isActive !== false
                              ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-200/70"
                              : "bg-slate-100 text-slate-500 dark:bg-slate-800 border border-slate-200"
                          )}
                        >
                          {col.isActive !== false ? "Hoạt động" : "Tạm dừng"}
                        </span>
                        <span className="font-bold text-slate-800 dark:text-slate-200 text-xs truncate">
                          {col.name || "Bộ sưu tập không tên"}
                        </span>
                      </div>

                      <Link
                        href="/curator/knowledge?tab=dictionary"
                        className="inline-flex items-center gap-1 text-[#5B8267] dark:text-[#7da78c] hover:underline font-bold text-[11px] shrink-0"
                      >
                        <span>Xem kho</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </Link>
                    </div>

                    {/* Dòng 2: Kiểu nội dung & Phạm vi hiển thị tiếng Việt rõ ràng, loại bỏ mã kỹ thuật thô */}
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                      <span className="px-1.5 py-0.5 rounded font-semibold bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 border border-purple-200/60 dark:border-purple-800/60">
                        Kiểu: {COLLECTION_TYPE_LABELS[col.collectionType] || col.collectionType || "Hỗn hợp"}
                      </span>
                      <span className="px-1.5 py-0.5 rounded font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60">
                        Phạm vi: {COLLECTION_SCOPE_LABELS[col.scope] || col.scope || "Chuyên ngành"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Phân trang Thẻ Phải */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80">
              <span className="text-[11px] text-slate-400">
                Trang {page} / {totalPages}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  Trước
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  Sau
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
