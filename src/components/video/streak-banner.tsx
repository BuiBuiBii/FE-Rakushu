"use client";

import React from "react";
import { Flame, Check, Lightbulb, CalendarCheck } from "lucide-react";
import { DetailedStreakData } from "@/types/discovery";
import { cn } from "@/lib/utils";

interface StreakBannerProps {
  data: DetailedStreakData;
}

export function StreakBanner({ data }: StreakBannerProps) {
  const getDotColor = (color: "blue" | "green" | "amber") => {
    switch (color) {
      case "blue":
        return "bg-sky-500";
      case "green":
        return "bg-emerald-500";
      case "amber":
        return "bg-amber-500";
      default:
        return "bg-slate-400";
    }
  };

  const completedDaysCount = data.daysList.filter((d) => d.completed).length;

  return (
    <div className="w-full h-full bg-white border border-slate-200/90 rounded-3xl p-5 md:p-6 shadow-sm flex flex-col justify-between gap-5 transition-all">
      {/* 1. Top Header: Flame, Days, Active Badge */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-500 shrink-0 shadow-sm shadow-sky-100">
            <Flame className="w-6 h-6 fill-sky-500 text-sky-500" />
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#2d3436]">
                {data.days}{" "}
                <span className="text-base font-bold text-slate-500">
                  days
                </span>
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase bg-sky-100 text-sky-700 border border-sky-200">
                ACTIVE STREAK
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium mt-0.5">
              Chuỗi tương tác học sâu (Hỏi AI • Lưu từ • Ôn Flashcard)
            </p>
          </div>
        </div>

        {/* Weekly Completion Pill on Top Right to balance the header */}

      </div>

      {/* 2. Three Interactive Task Stats (Balanced Card Layout) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-2xl bg-slate-50/80 border border-slate-100">
        {data.tasks.map((task, idx) => (
          <div
            key={idx}
            className="flex flex-col gap-1 p-2.5 rounded-xl bg-white/80 border border-slate-100 shadow-2xs"
          >
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "w-2 h-2 rounded-full shrink-0",
                  getDotColor(task.dotColor)
                )}
              />
              <span className="text-[11px] font-medium text-slate-500 truncate">
                {task.label}
              </span>
            </div>
            <p className="text-xs font-extrabold text-[#2d3436] pl-4">
              {task.count}{" "}
              <span className="text-slate-400 font-medium text-[11px]">
                ({task.percentage})
              </span>
            </p>
          </div>
        ))}
      </div>

      {/* 3. Weekday Calendar Checkmarks (Mon - Sun) */}
      <div className="py-1">
        <div className="flex items-center justify-between px-1">
          {data.daysList.map((day) => (
            <div key={day.key} className="flex flex-col items-center gap-1.5">
              <div
                className={cn(
                  "w-8 h-8 md:w-9 md:h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all",
                  day.completed
                    ? "bg-rose-500 text-white shadow-sm shadow-rose-200"
                    : "bg-slate-100 border border-slate-200/80 text-slate-400"
                )}
              >
                {day.completed ? (
                  <Check className="w-4 h-4 stroke-[3]" />
                ) : null}
              </div>
              <span className="text-[11px] font-semibold text-slate-400">
                {day.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Footer Learning Tip */}
      <div className="pt-3 border-t border-slate-100 flex items-center gap-2 text-[11px] text-amber-700/90 font-medium">
        <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0" />
        <p className="truncate sm:whitespace-normal">{data.footerTip}</p>
      </div>
    </div>
  );
}
