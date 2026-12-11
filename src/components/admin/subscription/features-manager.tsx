"use client";

import React, { useState, useMemo } from "react";
import {
  Sparkles,
  Plus,
  Search,
  Edit2,
  Trash2,
  ShieldCheck,
  ShieldAlert,
  Code2,
  Layers,
  Loader2,
} from "lucide-react";
import { PlanFeature } from "@/types/plan";
import { FeatureEditModal } from "./feature-edit-modal";
import { cn } from "@/lib/utils";

interface FeaturesManagerProps {
  features: PlanFeature[];
  isLoading: boolean;
  onRefresh: () => Promise<void>;
  onCreateFeature: (payload: any) => Promise<void>;
  onUpdateFeature: (id: string, payload: any) => Promise<void>;
  onDeleteFeature: (feature: PlanFeature) => Promise<void>;
  onToggleActiveFeature: (feature: PlanFeature) => Promise<void>;
}

export function FeaturesManager({
  features,
  isLoading,
  onRefresh,
  onCreateFeature,
  onUpdateFeature,
  onDeleteFeature,
  onToggleActiveFeature,
}: FeaturesManagerProps) {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [selectedFeatureForEdit, setSelectedFeatureForEdit] = useState<PlanFeature | null>(null);
  const [togglingFeatureId, setTogglingFeatureId] = useState<string | null>(null);

  // Statistics
  const totalFeatures = features.length;
  const activeFeaturesCount = features.filter((f) => f.isActive).length;
  const inactiveFeaturesCount = totalFeatures - activeFeaturesCount;

  // Filtered features
  const filteredFeatures = useMemo(() => {
    return features.filter((f) => {
      if (statusFilter === "active" && !f.isActive) return false;
      if (statusFilter === "inactive" && f.isActive) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchCode = f.code?.toLowerCase().includes(q);
        const matchName = f.name?.toLowerCase().includes(q);
        const matchDesc = f.description?.toLowerCase().includes(q);
        if (!matchCode && !matchName && !matchDesc) return false;
      }

      return true;
    });
  }, [features, searchQuery, statusFilter]);

  const handleOpenCreateModal = () => {
    setSelectedFeatureForEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (feature: PlanFeature) => {
    setSelectedFeatureForEdit(feature);
    setIsModalOpen(true);
  };

  const handleSaveModal = async (payload: any, featureId?: string) => {
    if (featureId) {
      await onUpdateFeature(featureId, payload);
    } else {
      await onCreateFeature(payload);
    }
  };

  const handleToggleClick = async (feature: PlanFeature) => {
    try {
      setTogglingFeatureId(feature.id);
      await onToggleActiveFeature(feature);
    } finally {
      setTogglingFeatureId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Features */}
        <div className="bg-white dark:bg-[#151f2b] p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Tổng số tính năng
            </p>
            <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              {totalFeatures}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        {/* Active Features */}
        <div className="bg-white dark:bg-[#151f2b] p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Đang hoạt động
            </p>
            <p className="text-2xl font-black text-[#5B8267] dark:text-[#b5dec0] mt-1">
              {activeFeaturesCount}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] flex items-center justify-center border border-[#5B8267]/25 dark:border-[#7da78c]/45">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        {/* Inactive Features */}
        <div className="bg-white dark:bg-[#151f2b] p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Tạm vô hiệu hóa
            </p>
            <p className="text-2xl font-black text-slate-600 dark:text-slate-400 mt-1">
              {inactiveFeaturesCount}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter & Search Bar + Add Button */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-[#151f2b] p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Tìm theo mã code, tên tính năng hoặc mô tả..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-700/80 rounded-xl text-sm text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] transition-all"
          />
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center bg-slate-100 dark:bg-[#111923] p-1 rounded-xl border border-slate-200/80 dark:border-slate-800 shrink-0">
          {(
            [
              { label: "Tất cả", value: "all" },
              { label: "Đang bật", value: "active" },
              { label: "Đã tắt", value: "inactive" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.value}
              onClick={() => setStatusFilter(tab.value)}
              className={cn(
                "px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap",
                statusFilter === tab.value
                  ? "bg-white dark:bg-[#24322b] text-[#5B8267] dark:text-[#c7dccd] dark:border dark:border-[#7da78c]/45 font-bold shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Create Button */}
        <button
          onClick={handleOpenCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#5B8267] hover:bg-[#476852] shadow-sm transition-all shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm tính năng</span>
        </button>
      </div>

      {/* Feature Table / List */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#5B8267]" />
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            Đang tải danh sách tính năng từ máy chủ...
          </p>
        </div>
      ) : filteredFeatures.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <p className="font-bold text-slate-700 dark:text-slate-300">
              Không tìm thấy tính năng nào
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {searchQuery ? "Thử thay đổi từ khóa hoặc bộ lọc trạng thái" : "Bắt đầu bằng việc định nghĩa tính năng đầu tiên cho hệ thống"}
            </p>
          </div>
          {!searchQuery && (
            <button
              onClick={handleOpenCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#5B8267] hover:bg-[#476852] transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo tính năng đầu tiên</span>
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          {/* Table Header */}
          <div className="grid grid-cols-12 bg-slate-50 dark:bg-[#111923] px-5 py-3 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
            <div className="col-span-12 sm:col-span-3">Mã tính năng</div>
            <div className="col-span-12 sm:col-span-5">Tên tính năng & Mô tả</div>
            <div className="col-span-6 sm:col-span-2 text-center">Trạng thái</div>
            <div className="col-span-6 sm:col-span-2 text-right">Thao tác</div>
          </div>

          {/* Table Rows */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {filteredFeatures.map((f) => {
              const isToggling = togglingFeatureId === f.id;

              return (
                <div
                  key={f.id}
                  className={cn(
                    "grid grid-cols-12 px-5 py-4 items-center hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors gap-y-3 sm:gap-y-0",
                    !f.isActive && "opacity-60 bg-slate-50/40 dark:bg-slate-900/30"
                  )}
                >
                  {/* Code */}
                  <div className="col-span-12 sm:col-span-3 flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] flex items-center justify-center shrink-0">
                      <Code2 className="w-4 h-4" />
                    </div>
                    <span className="font-mono font-bold text-xs px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                      {f.code}
                    </span>
                  </div>

                  {/* Name & Description */}
                  <div className="col-span-12 sm:col-span-5 pr-4">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {f.name}
                    </h4>
                    {f.description ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                        {f.description}
                      </p>
                    ) : (
                      <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 italic">
                        Chưa có mô tả chi tiết.
                      </p>
                    )}
                  </div>

                  {/* Status Toggle */}
                  <div className="col-span-6 sm:col-span-2 flex items-center justify-center">
                    <button
                      onClick={() => handleToggleClick(f)}
                      disabled={isToggling}
                      title={f.isActive ? "Nhấn để tạm tắt tính năng" : "Nhấn để kích hoạt"}
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border",
                        f.isActive
                          ? "bg-[#5B8267]/12 text-[#3d654a] border-[#5B8267]/25 dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/50 hover:bg-[#5B8267]/20"
                          : "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700 hover:bg-slate-200"
                      )}
                    >
                      {isToggling ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-500" />
                      ) : f.isActive ? (
                        <ShieldCheck className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]" />
                      ) : (
                        <ShieldAlert className="w-3.5 h-3.5 text-slate-400" />
                      )}
                      <span>{f.isActive ? "Đang bật" : "Đã tắt"}</span>
                    </button>
                  </div>

                  {/* Actions */}
                  <div className="col-span-6 sm:col-span-2 flex items-center justify-end gap-2">
                    <button
                      onClick={() => handleOpenEditModal(f)}
                      title="Chỉnh sửa tính năng"
                      className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-[#5B8267] dark:hover:text-[#b5dec0] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => onDeleteFeature(f)}
                      title="Xóa tính năng"
                      className="p-2 rounded-xl border border-rose-200 dark:border-rose-900/50 text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      <FeatureEditModal
        isOpen={isModalOpen}
        feature={selectedFeatureForEdit}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveModal}
      />
    </div>
  );
}
