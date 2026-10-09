"use client";

import React, { useState, useEffect } from "react";
import { Clock, CheckCircle2, Flame, Sparkles, Tv, BookOpen, Mic, Info } from "lucide-react";
import { DailySessionData, DailySessionActivity } from "@/types/profile";
import { MOCK_DAILY_SESSION } from "@/services/profile-data";
import { cn } from "@/lib/utils";

interface DailyLearningSessionProps {
  data?: DailySessionData;
}

export const DailyLearningSession: React.FC<DailyLearningSessionProps> = ({
  data = MOCK_DAILY_SESSION,
}) => {
  const [activeActivityId, setActiveActivityId] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoaded(true);
    }, 120);
    return () => clearTimeout(timer);
  }, []);

  // Tính toán góc cho SVG Pie / Donut Chart
  let cumulativeAngle = 0;
  const radius = 64;
  const strokeWidth = 24;
  const circumference = 2 * Math.PI * radius;

  const activeActivity =
    data.activities.find((a) => a.id === activeActivityId) || null;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-300 dark:border-slate-800 p-6 md:p-7 shadow-sm transition-all hover:shadow-md animate-in fade-in slide-in-from-bottom-3 duration-500">
      {/* 1. Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#2E90D9]/15 text-[#2E90D9] dark:text-sky-400 flex items-center justify-center font-bold shadow-sm">
              <Clock className="w-4 h-4 animate-spin-slow" />
            </div>
            <h3 className="text-base md:text-lg font-black tracking-tight text-slate-900 dark:text-white uppercase">
              Phiên học hôm nay (Daily Session)
            </h3>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/30 animate-pulse">
              <CheckCircle2 className="w-3 h-3" /> Đạt 100% mục tiêu
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 pl-10.5">
            {data.date} • Tổng thời gian đắm chìm: {data.totalMinutes} phút ({data.completedSessions} phiên)
          </p>
        </div>

        {/* Badge tổng thời gian lớn */}
        <div className="flex items-center gap-2 self-start sm:self-auto bg-slate-50 dark:bg-slate-800/80 px-3.5 py-1.5 rounded-2xl border border-slate-200 dark:border-slate-700">
          <Flame className="w-4 h-4 text-[#E8A33D] fill-[#E8A33D] animate-bounce duration-1000" />
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Hôm nay:</span>
          <span className="text-sm font-black text-slate-900 dark:text-white">{data.totalMinutes} phút</span>
        </div>
      </div>

      {/* 2. Main Content: Pie Chart bên trái + Chi tiết hoạt động bên phải (theo đúng phác thảo) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
        {/* Cột trái: Donut / Circle Graph (như phác thảo hình tròn chia các góc) */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center p-4 bg-slate-50/70 dark:bg-slate-800/40 rounded-2xl border border-slate-200/80 dark:border-slate-700/60">
          <div className="relative w-48 h-48 flex items-center justify-center">
            {/* SVG Donut Chart có Animation */}
            <svg className="w-full h-full -rotate-90 transform transition-transform duration-700" viewBox="0 0 160 160">
              {/* Background Circle */}
              <circle
                cx="80"
                cy="80"
                r={radius}
                className="stroke-slate-200 dark:stroke-slate-700"
                strokeWidth={strokeWidth}
                fill="transparent"
              />

              {/* Activity Segments with animated stroke-dashoffset */}
              {data.activities.map((act) => {
                const strokeDasharray = `${(act.percentage / 100) * circumference} ${circumference}`;
                const targetOffset = -((cumulativeAngle / 100) * circumference);
                cumulativeAngle += act.percentage;

                const isHovered = activeActivityId === act.id;
                // Khi chưa load: offset đặt bằng circumference để tạo hiệu ứng vẽ vòng tròn từ 0
                const currentOffset = isLoaded ? targetOffset : circumference;

                return (
                  <circle
                    key={act.id}
                    cx="80"
                    cy="80"
                    r={radius}
                    stroke={act.color}
                    strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                    strokeDasharray={strokeDasharray}
                    strokeDashoffset={currentOffset}
                    strokeLinecap="round"
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setActiveActivityId(act.id)}
                    onMouseLeave={() => setActiveActivityId(null)}
                    style={{
                      transformOrigin: "center",
                      transition: "stroke-dashoffset 1.3s cubic-bezier(0.16, 1, 0.3, 1), stroke-width 0.25s ease, opacity 0.25s ease",
                      opacity: activeActivityId && !isHovered ? 0.45 : 1,
                    }}
                  />
                );
              })}
            </svg>

            {/* Tâm vòng tròn: Hiển thị 60 phút hoặc thông tin phân khúc */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4 transition-all duration-300">
              {activeActivity ? (
                <div className="animate-in zoom-in-75 fade-in duration-200 flex flex-col items-center">
                  <span
                    className="text-xl font-black leading-tight"
                    style={{ color: activeActivity.color }}
                  >
                    {activeActivity.minutes}p
                  </span>
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 line-clamp-1">
                    {activeActivity.name}
                  </span>
                  <span className="text-[9px] font-semibold text-slate-400">
                    {activeActivity.percentage}%
                  </span>
                </div>
              ) : (
                <div className="animate-in fade-in duration-300 flex flex-col items-center">
                  <span className="text-2xl font-black text-slate-900 dark:text-white leading-tight">
                    {data.totalMinutes}p
                  </span>
                  <span className="text-[10px] font-extrabold text-[#5B8267] uppercase tracking-wider">
                    Hoàn thành
                  </span>
                  <span className="text-[9px] text-slate-400">Mục tiêu 60p</span>
                </div>
              )}
            </div>
          </div>

          <p className="text-[11px] text-slate-400 mt-3 font-medium text-center">
            Di chuột hoặc chạm vào các phần của biểu đồ để xem chi tiết
          </p>
        </div>

        {/* Cột phải: Danh sách các phân khúc hoạt động (Video session 10p, SRS, Shadowing) */}
        <div className="lg:col-span-7 space-y-3.5">
          {data.activities.map((act, index) => {
            const isHovered = activeActivityId === act.id;
            return (
              <div
                key={act.id}
                onMouseEnter={() => setActiveActivityId(act.id)}
                onMouseLeave={() => setActiveActivityId(null)}
                className={cn(
                  "p-4 rounded-2xl border-2 transition-all duration-300 cursor-pointer flex flex-col gap-2.5",
                  isHovered
                    ? "border-slate-400 dark:border-slate-500 bg-white dark:bg-slate-800 shadow-md scale-[1.01]"
                    : "border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800"
                )}
                style={{
                  transitionDelay: `${index * 50}ms`,
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-3 h-3 rounded-full shrink-0 shadow-2xs transition-transform duration-300"
                      style={{
                        backgroundColor: act.color,
                        transform: isHovered ? "scale(1.4)" : "scale(1)",
                      }}
                    />
                    <div>
                      <h4 className="text-xs md:text-sm font-black text-slate-900 dark:text-white">
                        {act.name}
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {act.details}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className="text-sm md:text-base font-black transition-transform duration-200 inline-block"
                      style={{
                        color: act.color,
                        transform: isHovered ? "scale(1.05)" : "scale(1)",
                      }}
                    >
                      {act.minutes} phút
                    </span>
                    <span className="block text-[10px] font-bold text-slate-400">
                      {act.percentage}% phiên học
                    </span>
                  </div>
                </div>

                {/* Thanh tiến độ con với Animation chạy chiều rộng */}
                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden shadow-inner">
                  <div
                    className="h-full rounded-full transition-all duration-1000 ease-out"
                    style={{
                      width: isLoaded ? `${act.percentage}%` : "0%",
                      backgroundColor: act.color,
                      transitionDelay: `${index * 150}ms`,
                    }}
                  />
                </div>
              </div>
            );
          })}

          {/* Quick Metrics KPI Cards */}
          <div className="grid grid-cols-3 gap-2.5 pt-1">
            <div className="bg-white dark:bg-slate-850 p-3 rounded-xl border border-slate-200 dark:border-slate-750 text-center transition-transform hover:-translate-y-0.5 duration-200">
              <span className="text-[10px] font-bold text-slate-400 block">Số phiên</span>
              <span className="text-xs sm:text-sm font-black text-slate-800 dark:text-white">
                {data.completedSessions} phiên
              </span>
            </div>
            <div className="bg-white dark:bg-slate-850 p-3 rounded-xl border border-slate-200 dark:border-slate-750 text-center transition-transform hover:-translate-y-0.5 duration-200">
              <span className="text-[10px] font-bold text-slate-400 block">Video học</span>
              <span className="text-xs sm:text-sm font-black text-[#2E90D9]">
                2 video (10p)
              </span>
            </div>
            <div className="bg-white dark:bg-slate-850 p-3 rounded-xl border border-slate-200 dark:border-slate-750 text-center transition-transform hover:-translate-y-0.5 duration-200">
              <span className="text-[10px] font-bold text-slate-400 block">Từ vựng mới</span>
              <span className="text-xs sm:text-sm font-black text-[#5B8267]">
                +{data.wordsLearned} từ
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
