"use client";

import React, { useState } from "react";
import { PieChart, Users, TrendingUp, Info } from "lucide-react";
import { PackageDistributionItem } from "@/types/admin-subscription";
import { cn } from "@/lib/utils";

interface PackageDistributionChartProps {
  distribution: PackageDistributionItem[];
  isLoading?: boolean;
}

export function PackageDistributionChart({
  distribution,
  isLoading = false,
}: PackageDistributionChartProps) {
  const [activeItem, setActiveItem] = useState<PackageDistributionItem | null>(null);

  const totalUsers = distribution.reduce((sum, item) => sum + item.count, 0);

  // SVG Donut calculation
  const size = 180;
  const strokeWidth = 26;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let accumulatedPercent = 0;

  return (
    <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80 mb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0]">
            <PieChart className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Tỷ lệ học viên theo gói
            </h3>
            <p className="text-[11px] text-slate-400">Phân bổ thị phần các gói dịch vụ</p>
          </div>
        </div>
        <span className="text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
          {new Intl.NumberFormat("vi-VN").format(totalUsers)} học viên
        </span>
      </div>

      {/* Circle / Donut Graph Section */}
      {isLoading ? (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-5 my-2 animate-pulse">
          <div className="w-[180px] h-[180px] rounded-full border-[18px] border-slate-100 dark:border-slate-800" />
          <div className="flex-1 w-full space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-8 bg-slate-100 dark:bg-slate-800 rounded-xl" />
            ))}
          </div>
        </div>
      ) : distribution.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-400">
          Chưa có dữ liệu phân bổ gói học.
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-5 my-2">
          {/* SVG Donut */}
          <div className="relative w-[180px] h-[180px] shrink-0 flex items-center justify-center">
            <svg width={size} height={size} className="transform -rotate-90">
              {/* Background ring */}
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="transparent"
                stroke="currentColor"
                strokeWidth={strokeWidth}
                className="text-slate-100 dark:text-slate-800/60"
              />

              {/* Donut Segments */}
              {distribution.map((item) => {
                const strokeDasharray = `${(item.percentage / 100) * circumference} ${circumference}`;
                const strokeDashoffset = -((accumulatedPercent / 100) * circumference);
                accumulatedPercent += item.percentage;

                const isHovered = activeItem?.tierId === item.tierId;

                return (
                  <circle
                    key={item.tierId}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="transparent"
                    stroke={item.color}
                    strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                    strokeDasharray={strokeDasharray}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    onMouseEnter={() => setActiveItem(item)}
                    onMouseLeave={() => setActiveItem(null)}
                    className="transition-all duration-200 cursor-pointer"
                    style={{
                      filter: isHovered ? "drop-shadow(0px 0px 6px rgba(0,0,0,0.2))" : "none",
                    }}
                  />
                );
              })}
            </svg>

            {/* Center Info in Donut */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
              {activeItem ? (
                <>
                  <span className="text-xl font-black font-mono text-slate-900 dark:text-white leading-tight">
                    {activeItem.percentage}%
                  </span>
                  <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 line-clamp-1 px-2">
                    {activeItem.name}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-lg font-black font-mono text-slate-900 dark:text-white leading-tight">
                    {new Intl.NumberFormat("vi-VN").format(totalUsers)}
                  </span>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                    Tổng học viên
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Mini Legend beside donut */}
          <div className="flex-1 w-full space-y-2">
            {distribution.map((item) => {
              const isHovered = activeItem?.tierId === item.tierId;
              return (
                <div
                  key={item.tierId}
                  onMouseEnter={() => setActiveItem(item)}
                  onMouseLeave={() => setActiveItem(null)}
                  className={cn(
                    "flex items-center justify-between p-2 rounded-xl transition-all cursor-pointer text-xs",
                    isHovered
                      ? "bg-slate-100 dark:bg-slate-800/80 font-bold"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate text-slate-700 dark:text-slate-300">
                      {item.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 font-mono">
                    <span className="text-slate-400 text-[11px]">
                      {new Intl.NumberFormat("vi-VN").format(item.count)}
                    </span>
                    <span
                      className="font-bold px-1.5 py-0.5 rounded text-[11px]"
                      style={{
                        color: item.color,
                        backgroundColor: `${item.color}15`,
                      }}
                    >
                      {item.percentage}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
