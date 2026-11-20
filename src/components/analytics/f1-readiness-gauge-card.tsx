"use client";

import React from "react";
import Link from "next/link";
import { Headphones, Sparkles, ArrowRight, CheckCircle2 } from "lucide-react";
import { F1ComprehensionReadinessDto } from "@/types/learner-analytics";
import { cn } from "@/lib/utils";

interface F1ReadinessGaugeCardProps {
  comprehensionReadiness: F1ComprehensionReadinessDto;
}

export function F1ReadinessGaugeCard({
  comprehensionReadiness,
}: F1ReadinessGaugeCardProps) {
  const {
    targetLevelCode = "N4",
    targetLevelName = "Sơ trung cấp",
    knownWordsInLevel = 0,
    totalWordsInReadyVideos = 0,
    readinessPercentage = 0,
  } = comprehensionReadiness;

  // SVG Circular Gauge calculation
  const radius = 54;
  const strokeWidth = 9;
  const circumference = 2 * Math.PI * radius;
  const validPercentage = Math.min(100, Math.max(0, readinessPercentage));
  const strokeDashoffset = circumference - (validPercentage / 100) * circumference;

  const isHighReadiness = validPercentage >= 70;

  return (
    <section className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between gap-4 h-full">
      <div className="space-y-4">
        {/* Header */}
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-[#5B8267]/10 dark:bg-emerald-950/60 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Headphones className="w-3.5 h-3.5" />
            </span>
            <h2 className="text-base font-bold text-[#2D3436] dark:text-slate-100">
              Độ sẵn sàng nghe hiểu Video
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tương thích từ vựng đã thành thạo với video cấp độ {targetLevelCode}
          </p>
        </div>

        {/* Circular Gauge & Key Ratio */}
        <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-4 py-1">
          {/* SVG Radial Gauge */}
          <div className="sm:col-span-5 flex items-center justify-center relative">
            <div className="relative w-[130px] h-[130px] flex items-center justify-center">
              <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 130 130">
                {/* Background Ring */}
                <circle
                  cx="65"
                  cy="65"
                  r={radius}
                  className="stroke-slate-100 dark:stroke-slate-800"
                  strokeWidth={strokeWidth}
                  fill="transparent"
                />
                {/* Progress Ring */}
                <circle
                  cx="65"
                  cy="65"
                  r={radius}
                  stroke={isHighReadiness ? "#5B8267" : "#2E90D9"}
                  strokeWidth={strokeWidth}
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="transparent"
                  className="transition-all duration-1000 ease-out"
                />
              </svg>

              {/* Center Content */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="text-2xl font-black text-[#2D3436] dark:text-white tabular-nums leading-none">
                  {validPercentage.toFixed(0)}%
                </span>
                <span className="text-[10px] font-semibold text-slate-400 mt-1 uppercase tracking-wider">
                  Bao phủ
                </span>
              </div>
            </div>
          </div>

          {/* Breakdown Stats */}
          <div className="sm:col-span-7 space-y-2.5 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px]">
                <span>Trình độ mục tiêu:</span>
                <span className="font-bold text-slate-700 dark:text-slate-200">
                  {targetLevelName} ({targetLevelCode})
                </span>
              </div>
              <div className="flex items-center justify-between tabular-nums">
                <span className="text-slate-500 dark:text-slate-400 text-[11px]">Từ vựng thành thạo:</span>
                <span className="font-extrabold text-[#5B8267] dark:text-emerald-400">
                  {knownWordsInLevel}
                  <span className="text-slate-400 font-normal">/{totalWordsInReadyVideos} từ</span>
                </span>
              </div>
            </div>

            <p className="text-[11.5px] leading-relaxed text-slate-600 dark:text-slate-300">
              {isHighReadiness ? (
                <span>
                  Vốn từ của bạn bao phủ <strong className="text-[#5B8267] dark:text-emerald-400">{validPercentage.toFixed(0)}%</strong> từ vựng trong video {targetLevelCode}. Tự tin xem và nghe hiểu tốt!
                </span>
              ) : (
                <span>
                  Vốn từ của bạn đang bao phủ <strong className="text-[#2E90D9] dark:text-sky-400">{validPercentage.toFixed(0)}%</strong> video {targetLevelCode}. Hãy tiếp tục ôn luyện để phản xạ nhanh hơn!
                </span>
              )}
            </p>
          </div>
        </div>

        {/* CTA Button */}
        <Link
          href={`/library?level=${targetLevelCode}`}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 hover:bg-[#5B8267]/10 dark:bg-slate-800 dark:hover:bg-[#5B8267]/20 text-[#2D3436] hover:text-[#5B8267] dark:text-slate-200 dark:hover:text-emerald-300 border border-slate-200 dark:border-slate-700 text-xs font-bold transition-all group"
        >
          <span>Khám phá video cấp độ {targetLevelCode}</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>

      {/* Footer Hint */}
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
        <span>Cập nhật theo chu kỳ SRS &gt;= 21 ngày</span>
        <span className="font-medium text-[#5B8267] dark:text-emerald-400">JLPT Aligned</span>
      </div>
    </section>
  );
}
