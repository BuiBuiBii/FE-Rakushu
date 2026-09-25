"use client";

import React from "react";
import { Check, Trash2, X } from "lucide-react";

interface OovBulkActionsProps {
  selectedCount: number;
  onApproveSelected: () => void;
  onRejectSelected: () => void;
  onClearSelection: () => void;
}

export function OovBulkActions({
  selectedCount,
  onApproveSelected,
  onRejectSelected,
  onClearSelection,
}: OovBulkActionsProps) {
  if (selectedCount === 0) return null;

  return (
    <div
      role="toolbar"
      aria-label="Thao tác hàng loạt"
      className="flex flex-wrap items-center justify-between gap-3 p-3.5 px-4 bg-slate-900 text-white rounded-2xl shadow-xl shadow-slate-950/20 border border-slate-700/80 transition-all duration-200 animate-in fade-in slide-in-from-top-2"
    >
      {/* Left: Selected counter */}
      <div className="flex items-center gap-2.5">
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#5B8267] text-white text-xs font-bold">
          {selectedCount}
        </span>
        <span className="text-xs sm:text-sm font-semibold text-slate-200">
          từ vựng được chọn
        </span>
      </div>

      {/* Right: Action buttons */}
      <div className="flex items-center gap-2">
        <button
          onClick={onApproveSelected}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-semibold shadow-sm transition-colors min-h-[40px]"
          title="Duyệt tất cả các từ đã chọn và nạp vào từ điển"
        >
          <Check className="w-3.5 h-3.5" />
          <span>Duyệt nhanh ({selectedCount})</span>
        </button>

        <button
          onClick={onRejectSelected}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600/90 hover:bg-rose-700 text-white text-xs font-semibold shadow-sm transition-colors min-h-[40px]"
          title="Đánh dấu các từ đã chọn là lỗi nhận diện Whisper ASR"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Loại bỏ (Lỗi ASR)</span>
        </button>

        <div className="h-4 w-px bg-slate-700 mx-1 hidden sm:block" />

        <button
          onClick={onClearSelection}
          className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 text-xs font-medium transition-colors min-h-[40px]"
          title="Hủy chọn"
        >
          <X className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Bỏ chọn</span>
        </button>
      </div>
    </div>
  );
}
