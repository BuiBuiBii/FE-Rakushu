"use client";

import React from "react";
import Link from "next/link";
import {
  Users,
  TrendingUp,
  GraduationCap,
  ArrowRight,
  Shield,
  Heart,
  UserPlus,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { UserDemographicsDto } from "@/types/admin-dashboard";
import { cn } from "@/lib/utils";

interface AdminUsersRowProps {
  users?: UserDemographicsDto;
  isLoading?: boolean;
}

export function AdminUsersRow({
  users,
  isLoading = false,
}: AdminUsersRowProps) {
  // JLPT level color accents
  const getJlptStyle = (level: string) => {
    switch (level.toUpperCase()) {
      case "N5":
        return {
          bg: "bg-emerald-500",
          text: "text-emerald-700 dark:text-emerald-300",
          badgeBg: "bg-emerald-100 dark:bg-emerald-950/50",
        };
      case "N4":
        return {
          bg: "bg-sky-500",
          text: "text-sky-700 dark:text-sky-300",
          badgeBg: "bg-sky-100 dark:bg-sky-950/50",
        };
      case "N3":
        return {
          bg: "bg-amber-500",
          text: "text-amber-700 dark:text-amber-300",
          badgeBg: "bg-amber-100 dark:bg-amber-950/50",
        };
      case "N2":
        return {
          bg: "bg-indigo-500",
          text: "text-indigo-700 dark:text-indigo-300",
          badgeBg: "bg-indigo-100 dark:bg-indigo-950/50",
        };
      case "N1":
        return {
          bg: "bg-rose-500",
          text: "text-rose-700 dark:text-rose-300",
          badgeBg: "bg-rose-100 dark:bg-rose-950/50",
        };
      default:
        return {
          bg: "bg-slate-500",
          text: "text-slate-700 dark:text-slate-300",
          badgeBg: "bg-slate-100 dark:bg-slate-800",
        };
    }
  };

  const trendData = users?.registrationTrend || [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* CỘT TRÁI (6 CỘT): TĂNG TRƯỞNG ĐĂNG KÝ MỚI */}
      <div className="lg:col-span-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#2E90D9]" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  Phần 2: Tăng trưởng Đăng ký Mới
                </h3>
              </div>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                Xu hướng tài khoản kích hoạt mới (+{users?.newInPeriod || 0} user trong kỳ)
              </p>
            </div>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#2E90D9] dark:bg-blue-950/40 dark:text-blue-400 flex items-center justify-center shrink-0">
              <UserPlus className="w-4 h-4" />
            </div>
          </div>

          {/* Smooth Line / Area Chart */}
          <div className="h-[180px] w-full my-2">
            {isLoading ? (
              <div className="h-full w-full bg-slate-50 dark:bg-slate-800/40 rounded-2xl animate-pulse" />
            ) : trendData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Chưa có dữ liệu xu hướng đăng ký.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <defs>
                    <linearGradient id="userGrowthGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2E90D9" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#2E90D9" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" opacity={0.5} />
                  <XAxis dataKey="date" stroke="#94A3B8" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload;
                        return (
                          <div className="bg-slate-900 text-white p-2 rounded-xl text-xs shadow-lg border border-slate-800">
                            <span className="text-slate-400">{d.date}: </span>
                            <span className="font-bold text-[#2E90D9]">+{d.count} tài khoản mới</span>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#2E90D9"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#userGrowthGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Cơ cấu Role Badge bar */}
          <div className="p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/60 mt-2">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-bold text-slate-700 dark:text-slate-300">Cơ cấu Vai trò:</span>
              <span className="text-slate-500 font-semibold">
                {users?.roles?.map((r) => `${r.percentage.toFixed(0)}% ${r.role}`).join(" · ")}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden flex">
              {users?.roles?.map((r, i) => (
                <div
                  key={r.role}
                  className={cn(
                    "h-full transition-all",
                    i === 0 ? "bg-[#2E90D9]" : i === 1 ? "bg-amber-500" : "bg-purple-600"
                  )}
                  style={{ width: `${r.percentage}%` }}
                  title={`${r.role}: ${r.count} (${r.percentage}%)`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* BOTTOM ACTION LINK */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs mt-3">
          <span className="text-slate-400">Tổng cộng {users?.totalCount || 0} tài khoản</span>
          <Link
            href="/admin/users"
            className="inline-flex items-center gap-1.5 font-semibold text-[#2E90D9] hover:underline"
          >
            <span>👉 Quản lý danh sách tài khoản</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* CỘT PHẢI (6 CỘT): PHÂN BỔ TRÌNH ĐỘ JLPT & SỞ THÍCH */}
      <div className="lg:col-span-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  Phân bổ Trình độ JLPT & Sở thích
                </h3>
              </div>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                Mục tiêu năng lực tiếng Nhật (N5 → N1) và chủ đề quan tâm hàng đầu
              </p>
            </div>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400 flex items-center justify-center shrink-0">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>

          {/* Horizontal Bar Chart for JLPT */}
          <div className="space-y-2.5 my-2">
            {isLoading ? (
              [1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-6 bg-slate-50 dark:bg-slate-800/40 rounded-lg animate-pulse" />
              ))
            ) : users?.jlptLevels?.length ? (
              users.jlptLevels.map((jlpt) => {
                const style = getJlptStyle(jlpt.level);
                return (
                  <div key={jlpt.level} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className={cn("px-1.5 py-0.2 rounded font-black text-[10px]", style.badgeBg, style.text)}>
                          {jlpt.level}
                        </span>
                        <span className="text-slate-600 dark:text-slate-400 font-medium">
                          {jlpt.count.toLocaleString("vi-VN")} bạn
                        </span>
                      </div>
                      <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                        {jlpt.percentage.toFixed(1)}%
                      </span>
                    </div>

                    <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={cn("h-full rounded-full transition-all duration-500", style.bg)}
                        style={{ width: `${Math.min(100, Math.max(0, jlpt.percentage))}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : null}
          </div>

          {/* Top Interests tag list */}
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800">
            <span className="text-[11px] font-bold text-slate-500 block mb-1.5">
              Top chủ đề sở thích:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {users?.topInterests?.slice(0, 4).map((interest) => (
                <span
                  key={interest.name}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/60"
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: interest.themeColor || "#5B8267" }}
                  />
                  <span>{interest.name}</span>
                  <strong className="text-slate-400">({interest.count})</strong>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* BOTTOM ACTION LINK */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs mt-3">
          <span className="text-slate-400">Hồ sơ người dùng chuẩn JLPT</span>
          <Link
            href="/admin/users"
            className="inline-flex items-center gap-1.5 font-semibold text-[#5B8267] dark:text-emerald-400 hover:underline"
          >
            <span>👉 Xem chi tiết phân bổ học viên</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
