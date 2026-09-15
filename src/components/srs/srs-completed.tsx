"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, RotateCcw, ArrowRight } from "lucide-react";

interface SrsCompletedProps {
  totalReviewed: number;
  onRestart: () => void;
}

export function SrsCompleted({ totalReviewed, onRestart }: SrsCompletedProps) {
  return (
    <div className="w-full bg-white rounded-3xl border border-slate-200/90 p-8 sm:p-12 text-center shadow-sm space-y-6 my-auto">
      <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
        <CheckCircle2 className="w-9 h-9 stroke-[2.5]" />
      </div>

      <div className="space-y-2 max-w-md mx-auto">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2d3436]">
          Hoàn thành phiên ôn tập!
        </h2>
        <p className="text-sm text-slate-500">
          Bạn đã hoàn thành xuất sắc {totalReviewed} thẻ từ vựng hôm nay. Lịch
          ôn tập tiếp theo đã được cập nhật tự động theo thuật toán SM-2.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
        <button
          onClick={onRestart}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold transition-all"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Ôn tập lại từ đầu</span>
        </button>

        <Link
          href="/video_library"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#5B8267] hover:bg-[#476852] text-white text-sm font-bold shadow-md shadow-[#5B8267]/20 transition-all"
        >
          <span>Về kho Video</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}

