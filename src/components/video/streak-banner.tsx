"use client";

import React from "react";
import { Flame, Check } from "lucide-react";
import { DetailedStreakData } from "@/types/discovery";
import { cn } from "@/lib/utils";

interface StreakBannerProps {
  data: DetailedStreakData;
}

export function StreakBanner({ data }: StreakBannerProps) {
  const getTaskColors = (color: "blue" | "green" | "amber") => {
    switch (color) {
      case "blue":
        return {
          stroke: "stroke-sky-500",
          text: "text-sky-600",
          bg: "bg-sky-50/60",
        };
      case "green":
        return {
          stroke: "stroke-emerald-500",
          text: "text-emerald-600",
          bg: "bg-emerald-50/60",
        };
      case "amber":
        return {
          stroke: "stroke-amber-500",
          text: "text-amber-600",
          bg: "bg-amber-50/60",
        };
      default:
        return {
          stroke: "stroke-slate-500",
          text: "text-slate-600",
          bg: "bg-slate-50",
        };
    }
  };

  return (
    <div className="w-full h-full bg-white border border-slate-200/90 rounded-3xl p-5 md:p-6 shadow-sm flex flex-col justify-between gap-5 transition-all">
      {/* 1. Top Header: Flame + 142 days on the left, Mon-Sun circles on the right */}
      <div className="flex items-center justify-between gap-4 flex-wrap sm:flex-nowrap">
        <div className="flex items-center gap-3.5 shrink-0">
          <div className="w-11 h-11 md:w-12 md:h-12 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-500 shrink-0 shadow-sm shadow-sky-100">
            <Flame className="w-6 h-6 fill-sky-500 text-sky-500" />
          </div>

          <div>
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#2d3436]">
              {data.days}{" "}
              <span className="text-base font-bold text-slate-500">
                days
              </span>
            </h2>
          </div>
        </div>

        {/* Weekday Calendar Checkmarks (Mon - Sun) - Giãn đều rộng rãi, thoáng mắt */}
        <div className="flex-1 max-w-[340px] sm:max-w-[400px] md:max-w-[430px] flex items-center justify-between ml-auto">
          {data.daysList.map((day) => (
            <div key={day.key} className="flex flex-col items-center gap-1.5 flex-1 min-w-0">
              <div
                className={cn(
                  "w-8 h-8 md:w-9 md:h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all shrink-0",
                  day.completed
                    ? "bg-rose-500 text-white shadow-sm shadow-rose-200"
                    : "bg-slate-100 border border-slate-200/80 text-slate-400"
                )}
              >
                {day.completed ? (
                  <Check className="w-4 h-4 stroke-[3]" />
                ) : null}
              </div>
              <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 tracking-tight text-center">
                {day.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Three Interactive Task Stats (Enlarged Circle Graph showing 3/3 câu, 5/5 từ, 12/15 thẻ) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 p-3 rounded-2xl bg-slate-50/70 border border-slate-100">
        {data.tasks.map((task, idx) => {
          const colors = getTaskColors(task.dotColor);
          const percent = Math.min(
            100,
            Math.max(0, parseInt(task.percentage.replace("%", ""), 10) || 0)
          );
          const radius = 18;
          const circumference = 2 * Math.PI * radius;
          const strokeDashoffset =
            circumference - (percent / 100) * circumference;

          // Split count into number and unit (e.g. "3/3 câu" -> "3/3", "câu")
          const countParts = task.count.trim().split(/\s+/);
          const numPart = countParts[0] || task.count;
          const unitPart = countParts.slice(1).join(" ");

          return (
            <div
              key={idx}
              className="flex items-center gap-3.5 p-3 sm:p-3.5 rounded-xl bg-white border border-slate-100 shadow-2xs hover:shadow-xs transition-all"
            >
              {/* Enlarged Circle Graph with Count inside */}
              <div className="relative w-13 h-13 sm:w-14 sm:h-14 shrink-0 flex items-center justify-center">
                <svg className="w-13 h-13 sm:w-14 sm:h-14 -rotate-90" viewBox="0 0 44 44">
                  <circle
                    cx="22"
                    cy="22"
                    r={radius}
                    fill="none"
                    className="stroke-slate-100"
                    strokeWidth="3.6"
                  />
                  <circle
                    cx="22"
                    cy="22"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.6"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    className={cn(
                      colors.stroke,
                      "transition-all duration-700 ease-out"
                    )}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-xs sm:text-[13px] font-black tracking-tight leading-none text-[#2d3436]">
                    {numPart}
                  </span>
                  {unitPart ? (
                    <span className="text-[10px] font-bold text-slate-400 leading-none mt-0.5">
                      {unitPart}
                    </span>
                  ) : null}
                </div>
              </div>

              {/* Task Title & Percentage */}
              <div className="min-w-0 flex-1 flex flex-col justify-center">
                <p
                  className="text-xs sm:text-[13px] font-extrabold text-slate-700 truncate"
                  title={task.label}
                >
                  {task.label}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className={cn("text-[11px] font-black", colors.text)}>
                    {task.percentage}
                  </span>
                  <span className="text-[10px] font-medium text-slate-400">
                    hoàn thành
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