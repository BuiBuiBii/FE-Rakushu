"use client";

import React from "react";
import Link from "next/link";
import {
  Users,
  UserPlus,
  TrendingUp,
  Award,
  Sparkles,
  ExternalLink,
  GraduationCap,
  Shield,
  Heart,
} from "lucide-react";
import { UserDemographicsDto } from "@/types/admin-dashboard";
import { cn } from "@/lib/utils";

interface AdminUsersSectionProps {
  users?: UserDemographicsDto;
  isLoading?: boolean;
}

export function AdminUsersSection({
  users,
  isLoading = false,
}: AdminUsersSectionProps) {
  // JLPT level color accents
  const getJlptColor = (level: string) => {
    switch (level.toUpperCase()) {
      case "N5":
        return {
          bg: "bg-emerald-500",
          text: "text-emerald-700 dark:text-emerald-300",
          badgeBg: "bg-emerald-100 dark:bg-emerald-950/50",
          border: "border-emerald-200 dark:border-emerald-800",
        };
      case "N4":
        return {
          bg: "bg-sky-500",
          text: "text-sky-700 dark:text-sky-300",
          badgeBg: "bg-sky-100 dark:bg-sky-950/50",
          border: "border-sky-200 dark:border-sky-800",
        };
      case "N3":
        return {
          bg: "bg-amber-500",
          text: "text-amber-700 dark:text-amber-300",
          badgeBg: "bg-amber-100 dark:bg-amber-950/50",
          border: "border-amber-200 dark:border-amber-800",
        };
      case "N2":
        return {
          bg: "bg-indigo-500",
          text: "text-indigo-700 dark:text-indigo-300",
          badgeBg: "bg-indigo-100 dark:bg-indigo-950/50",
          border: "border-indigo-200 dark:border-indigo-800",
        };
      case "N1":
        return {
          bg: "bg-rose-500",
          text: "text-rose-700 dark:text-rose-300",
          badgeBg: "bg-rose-100 dark:bg-rose-950/50",
          border: "border-rose-200 dark:border-rose-800",
        };
      default:
        return {
          bg: "bg-slate-500",
          text: "text-slate-700 dark:text-slate-300",
          badgeBg: "bg-slate-100 dark:bg-slate-800",
          border: "border-slate-200 dark:border-slate-700",
        };
    }
  };

  return (
    <div className="space-y-4">
      {/* SECTION HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-[#2E90D9]" />
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              Khối 2: Tăng trưởng & Cơ cấu Người dùng JLPT
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Tốc độ đăng ký mới, phân bổ vai trò và biểu đồ phân bổ mục tiêu trình độ tiếng Nhật (N5 → N1)
          </p>
        </div>

        <Link
          href="/admin/users"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E90D9] hover:underline shrink-0"
        >
          <span>Quản lý Tài khoản</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 3 TOP KPI MINI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Users */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-slate-400 dark:text-slate-500 block">
              Tổng số tài khoản
            </span>
            <div className="text-2xl font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
              {isLoading ? (
                <div className="h-7 w-20 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
              ) : (
                users?.totalCount?.toLocaleString("vi-VN") || "0"
              )}
            </div>
            <span className="text-[11px] text-slate-400">Đã kích hoạt trên hệ thống</span>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-blue-50 text-[#2E90D9] dark:bg-blue-950/40 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>

        {/* New Users In Period */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-slate-400 dark:text-slate-500 block">
              Đăng ký mới kỳ này
            </span>
            <div className="text-2xl font-black text-[#5B8267] dark:text-emerald-400 tabular-nums mt-0.5">
              {isLoading ? (
                <div className="h-7 w-20 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
              ) : (
                `+${users?.newInPeriod?.toLocaleString("vi-VN") || "0"}`
              )}
            </div>
            <span className="text-[11px] text-slate-400">Học viên tham gia 30 ngày qua</span>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-[#5B8267] dark:bg-emerald-950/40 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <UserPlus className="w-5 h-5" />
          </div>
        </div>

        {/* User Growth Rate */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-slate-400 dark:text-slate-500 block">
              Tỷ lệ tăng trưởng user
            </span>
            <div className="text-2xl font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
              {isLoading ? (
                <div className="h-7 w-20 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
              ) : (
                `+${(users?.growthPercent ?? 0).toFixed(1)}%`
              )}
            </div>
            <span className="text-[11px] text-slate-400">So với chu kỳ trước đó</span>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 2 MAIN COLUMNS: JLPT Levels (Left 7) + Roles & Interests (Right 5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: JLPT Distribution Horizontal Bar Chart */}
        <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    Phân bổ Trình độ Tiếng Nhật (JLPT N5 → N1)
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400">
                    Mục tiêu học viên
                  </span>
                </div>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                  Tỷ lệ % học viên theo từng cấp độ năng lực tiếng Nhật trên sàn
                </p>
              </div>
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400 flex items-center justify-center">
                <GraduationCap className="w-4 h-4" />
              </div>
            </div>

            <div className="space-y-3.5 my-2">
              {isLoading ? (
                [1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-10 bg-slate-50 dark:bg-slate-800/40 rounded-xl animate-pulse" />
                ))
              ) : users?.jlptLevels?.length ? (
                users.jlptLevels.map((jlpt) => {
                  const style = getJlptColor(jlpt.level);
                  return (
                    <div key={jlpt.level} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className={cn("px-2 py-0.5 rounded font-black text-[11px] border", style.badgeBg, style.text, style.border)}>
                            {jlpt.level}
                          </span>
                          <span className="text-slate-600 dark:text-slate-300 font-medium">
                            {jlpt.count.toLocaleString("vi-VN")} học viên
                          </span>
                        </div>
                        <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                          {jlpt.percentage.toFixed(1)}%
                        </span>
                      </div>

                      {/* Bar */}
                      <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={cn("h-full rounded-full transition-all duration-500", style.bg)}
                          style={{ width: `${Math.min(100, Math.max(0, jlpt.percentage))}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-xs text-slate-400 py-6 text-center">
                  Chưa có dữ liệu phân bổ trình độ JLPT.
                </div>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Dữ liệu từ hồ sơ học tập và bài kiểm tra đầu vào</span>
            <span className="font-semibold text-slate-600 dark:text-slate-300">5 cấp độ chuẩn</span>
          </div>
        </div>

        {/* Right: Roles Breakdown + Top Interests */}
        <div className="lg:col-span-5 space-y-5">
          {/* 1. Roles Structure */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Cơ cấu Vai trò (Roles)
              </h3>
              <Shield className="w-4 h-4 text-slate-400" />
            </div>

            <div className="grid grid-cols-3 gap-2">
              {isLoading ? (
                [1, 2, 3].map((i) => (
                  <div key={i} className="h-16 bg-slate-50 dark:bg-slate-800/40 rounded-2xl animate-pulse" />
                ))
              ) : users?.roles?.length ? (
                users.roles.map((r) => (
                  <div
                    key={r.role}
                    className="p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/60 text-center"
                  >
                    <span className="text-[10px] font-semibold text-slate-400 uppercase block">
                      {r.role}
                    </span>
                    <span className="text-base font-black text-slate-900 dark:text-white tabular-nums block mt-0.5">
                      {r.count.toLocaleString("vi-VN")}
                    </span>
                    <span className="text-[11px] font-bold text-[#5B8267] dark:text-emerald-400">
                      {r.percentage.toFixed(1)}%
                    </span>
                  </div>
                ))
              ) : null}
            </div>
          </div>

          {/* 2. Top Interests Tags */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Chủ đề & Sở thích Hàng đầu
                </h3>
                <p className="text-[11px] text-slate-400">Chủ đề có nhiều học viên quan tâm nhất</p>
              </div>
              <Heart className="w-4 h-4 text-rose-500" />
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {isLoading ? (
                [1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-7 w-24 bg-slate-50 dark:bg-slate-800/40 rounded-full animate-pulse" />
                ))
              ) : users?.topInterests?.length ? (
                users.topInterests.map((interest) => (
                  <div
                    key={interest.name}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/60 shadow-2xs"
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: interest.themeColor || "#5B8267" }}
                    />
                    <span className="text-slate-800 dark:text-slate-200">{interest.name}</span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold tabular-nums">
                      {interest.count}
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-400 py-2">Chưa có dữ liệu chủ đề sở thích.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
