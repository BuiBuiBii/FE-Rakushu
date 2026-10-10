"use client";

import React from "react";
import { Bot, Check } from "lucide-react";
import { DetailedStreakData } from "@/types/discovery";
import { cn } from "@/lib/utils";

interface StreakBannerProps {
  data?: DetailedStreakData;
}

const AI_QUOTA_ITEMS = [
  {
    id: "ai-explanation",
    title: "Hỏi Trợ lý AI",
    subTitle: "Giải thích câu & ngữ cảnh",
    valueText: "82/100",
    unitText: "lượt",
    used: 82,
    total: 100,
    percentage: 82,
    color: "#5B8267", // 🟢 Xanh matcha
    remainingText: "Còn 18 lượt",
  },
  {
    id: "ai-video",
    title: "Nạp video AI",
    subTitle: "Xử lý & bóc tách phụ đề",
    valueText: "6/10",
    unitText: "video",
    used: 6,
    total: 10,
    percentage: 60,
    color: "#2E90D9", // 🔵 Xanh trời
    remainingText: "Còn 4 video",
  },
  {
    id: "ai-shadowing",
    title: "Phát âm & Shadowing",
    subTitle: "Chấm điểm phát âm đa vai",
    valueText: "45/60",
    unitText: "phút",
    used: 45,
    total: 60,
    percentage: 75,
    color: "#E8A33D", // 🟠 Cam mật ong
    remainingText: "Còn 15 phút",
  },
];

const DEFAULT_DAYS_LIST = [
  { key: "mon", label: "Mon", completed: true },
  { key: "tue", label: "Tue", completed: true },
  { key: "wed", label: "Wed", completed: true },
  { key: "thu", label: "Thu", completed: true },
  { key: "fri", label: "Fri", completed: false },
  { key: "sat", label: "Sat", completed: false },
  { key: "sun", label: "Sun", completed: false },
];

export function StreakBanner({ data }: StreakBannerProps) {
  const daysList = data?.daysList || DEFAULT_DAYS_LIST;

  return (
    <div className="w-full h-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 md:p-6 shadow-sm flex flex-col justify-between gap-5 transition-all">
      {/* 1. Top Header: AI Usage Track on the left, Mon-Sun circles on the right */}
      <div className="flex items-center justify-between gap-4 flex-wrap sm:flex-nowrap">
        {/* Bên trái: Icon Bot + AI Usage Track (Đã bỏ chữ chu kỳ và làm mới sau mấy ngày theo yêu cầu) */}
        <div className="flex items-center gap-3.5 shrink-0">
          <div className="w-11 h-11 md:w-12 md:h-12 rounded-2xl bg-[#5B8267]/15 border border-[#5B8267]/30 flex items-center justify-center text-[#5B8267] shrink-0 shadow-sm shadow-[#5B8267]/10">
            <Bot className="w-6 h-6 text-[#5B8267]" />
          </div>

          <div>
            <h2 className="text-xl md:text-2xl font-black tracking-tight text-[#2d3436] dark:text-white">
              AI Usage Track
            </h2>
            <p className="text-[11px] text-slate-400 font-medium mt-0.5">
              Hạn mức tháng 10/2026
            </p>
          </div>
        </div>

        {/* Weekday Calendar Checkmarks (Mon - Sun) - Kéo dài sang bên trái, giãn đều cân đối đẹp mắt */}
        <div className="flex-1 max-w-full sm:max-w-xl md:max-w-2xl flex items-center justify-between ml-4 sm:ml-8 md:ml-12">
          {daysList.map((day) => (
            <div key={day.key} className="flex flex-col items-center gap-1.5 flex-1 min-w-0">
              <div
                className={cn(
                  "w-8.5 h-8.5 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center text-xs font-bold transition-all shrink-0 select-none",
                  day.completed
                    ? "bg-rose-500 text-white shadow-xs shadow-rose-200 dark:shadow-none hover:scale-105"
                    : "bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-400"
                )}
                title={day.completed ? `Đã hoàn thành ${day.label}` : `Chưa hoàn thành ${day.label}`}
              >
                {day.completed ? (
                  <Check className="w-4 h-4 md:w-4.5 md:h-4.5 stroke-[3]" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                )}
              </div>
              <span className="text-[10px] sm:text-[11px] md:text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-tight text-center">
                {day.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Three AI Quotas Circle Graphs (To hơn, thoáng chữ, không bị tràn text) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
        {AI_QUOTA_ITEMS.map((quota) => {
          const radius = 23;
          const circumference = 2 * Math.PI * radius;
          const strokeDashoffset =
            circumference - (quota.percentage / 100) * circumference;

          return (
            <div
              key={quota.id}
              className="flex items-center gap-3.5 p-3.5 sm:p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-2xs hover:shadow-xs transition-all"
            >
              {/* Enlarged Circle Graph (size 58x58 rộng rãi, số và chữ không bị chạm viền) */}
              <div className="relative w-15 h-15 sm:w-16 sm:h-16 shrink-0 flex items-center justify-center">
                <svg className="w-15 h-15 sm:w-16 sm:h-16 -rotate-90 transform" viewBox="0 0 56 56">
                  <circle
                    cx="28"
                    cy="28"
                    r={radius}
                    fill="none"
                    className="stroke-slate-100 dark:stroke-slate-800"
                    strokeWidth="4.2"
                  />
                  <circle
                    cx="28"
                    cy="28"
                    r={radius}
                    fill="none"
                    stroke={quota.color}
                    strokeWidth="4.2"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    className="transition-all duration-700 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none">
                  <span className="text-xs sm:text-[13px] font-black tracking-tight leading-none text-[#2d3436] dark:text-white">
                    {quota.valueText}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400 leading-none mt-1">
                    {quota.unitText}
                  </span>
                </div>
              </div>

              {/* Quota Title & Percentage (Không dùng truncate gượng ép, hiển thị đầy đủ và thoáng mắt) */}
              <div className="min-w-0 flex-1 flex flex-col justify-center">
                <h4
                  className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 leading-snug"
                  title={quota.title}
                >
                  {quota.title}
                </h4>
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-1 text-[11px]">
                  <span
                    className="font-black"
                    style={{ color: quota.color }}
                  >
                    {quota.percentage}%
                  </span>
                  <span className="text-slate-400 font-medium">
                    đã dùng · {quota.remainingText}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}