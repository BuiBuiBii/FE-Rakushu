"use client";

import React from "react";
import { SM2Grade, SM2Option } from "@/types/srs";
import { cn } from "@/lib/utils";

interface Sm2RatingBarProps {
  options: SM2Option[];
  onRate: (grade: SM2Grade) => void;
  disabled?: boolean;
}

export function Sm2RatingBar({
  options,
  onRate,
  disabled = false,
}: Sm2RatingBarProps) {
  const getButtonStyles = (variant: SM2Option["variant"]) => {
    switch (variant) {
      case "rose":
        return "bg-rose-50/90 border-rose-200 hover:bg-rose-100 text-rose-700 focus:ring-rose-300";
      case "amber":
        return "bg-amber-50/90 border-amber-200 hover:bg-amber-100 text-amber-800 focus:ring-amber-300";
      case "emerald":
        return "bg-emerald-50/90 border-emerald-200 hover:bg-emerald-100 text-emerald-800 focus:ring-emerald-300";
      case "sky":
        return "bg-sky-50/90 border-sky-200 hover:bg-sky-100 text-sky-800 focus:ring-sky-300";
      default:
        return "bg-slate-50 border-slate-200 text-slate-800";
    }
  };

  const getSubLabelStyles = (variant: SM2Option["variant"]) => {
    switch (variant) {
      case "rose":
        return "text-rose-500";
      case "amber":
        return "text-amber-600";
      case "emerald":
        return "text-emerald-600";
      case "sky":
        return "text-sky-600";
      default:
        return "text-slate-500";
    }
  };

  return (
    <div className="w-full bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm space-y-3">
      <p className="text-xs font-bold text-slate-500 text-center">
        Đánh giá độ ghi nhớ theo thuật toán SM-2:
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {options.map((opt) => (
          <button
            key={opt.grade}
            disabled={disabled}
            onClick={() => onRate(opt.grade)}
            className={cn(
              "p-3 rounded-2xl border flex flex-col items-center justify-center transition-all duration-200 focus:outline-none focus:ring-2 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none",
              getButtonStyles(opt.variant)
            )}
          >
            <span className="text-sm font-extrabold tracking-tight">
              {opt.label}
            </span>
            <span
              className={cn(
                "text-xs font-semibold mt-0.5",
                getSubLabelStyles(opt.variant)
              )}
            >
              {opt.interval}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

