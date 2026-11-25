"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export interface LogoIconProps extends React.SVGProps<SVGSVGElement> {
  className?: string;
  playColorClass?: string;
}

/**
 * Biểu tượng Logo Vector (Vòng tròn đa sắc + Nút Play)
 * Bóc tách từ bộ nhận diện trong thư mục /logo, loại bỏ nền đặc,
 * hỗ trợ Dark/Light mode tự động và không bao giờ bị lỗi font.
 */
export function LogoIcon({
  className,
  playColorClass = "fill-[#1B2A5E] dark:fill-white",
  ...props
}: LogoIconProps) {
  return (
    <svg
      viewBox="0 0 240 240"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("w-full h-full shrink-0 select-none", className)}
      {...props}
    >
      {/* 5 cung tròn đa sắc gradient (Hồng, Vàng, Xanh lá, Xanh dương, Tím) */}
      <circle
        cx="120"
        cy="120"
        r="76"
        stroke="#FF88AA"
        strokeWidth="18"
        strokeLinecap="round"
        strokeDasharray="64 413.5"
        transform="matrix(0.104528 -0.994522 0.994522 0.104528 -11.886 226.799)"
      />
      <circle
        cx="120"
        cy="120"
        r="76"
        stroke="#FFD21A"
        strokeWidth="18"
        strokeLinecap="round"
        strokeDasharray="64 413.5"
        transform="matrix(0.978148 -0.207912 0.207912 0.978148 -22.3271 27.5717)"
      />
      <circle
        cx="120"
        cy="120"
        r="76"
        stroke="#84D15A"
        strokeWidth="18"
        strokeLinecap="round"
        strokeDasharray="64 413.5"
        transform="matrix(0.5 0.866025 -0.866025 0.5 163.923 -43.923)"
      />
      <circle
        cx="120"
        cy="120"
        r="76"
        stroke="#7FA8E6"
        strokeWidth="18"
        strokeLinecap="round"
        strokeDasharray="64 413.5"
        transform="matrix(-0.669131 0.743145 -0.743145 -0.669131 289.473 111.118)"
      />
      <circle
        cx="120"
        cy="120"
        r="76"
        stroke="#C75BFF"
        strokeWidth="18"
        strokeLinecap="round"
        strokeDasharray="64 413.5"
        transform="matrix(-0.913545 -0.406737 0.406737 -0.913545 180.817 278.434)"
      />
      {/* Nút tam giác Play ở giữa */}
      <path
        d="M106 96 L106 144 L148 120 Z"
        className={cn("transition-colors", playColorClass)}
      />
    </svg>
  );
}

export interface LogoProps {
  variant?: "icon" | "full";
  size?: "sm" | "md" | "lg";
  href?: string;
  subtitle?: string;
  badge?: string;
  className?: string;
}

/**
 * Component Logo hoàn chỉnh kết hợp Icon và Typography chuẩn "Rakushu"
 */
export function Logo({
  variant = "full",
  size = "md",
  href,
  subtitle = "Shadowing & Japanese",
  badge,
  className,
}: LogoProps) {
  const sizeMap = {
    sm: { icon: "w-8 h-8", title: "text-base", sub: "text-[9px]" },
    md: { icon: "w-10 h-10", title: "text-xl", sub: "text-[10px]" },
    lg: { icon: "w-12 h-12", title: "text-2xl", sub: "text-xs" },
  };

  const currentSize = sizeMap[size];

  const content = (
    <div className={cn("inline-flex items-center gap-2.5 group select-none", className)}>
      <div
        className={cn(
          "shrink-0 relative flex items-center justify-center transition-transform group-hover:scale-105",
          currentSize.icon
        )}
      >
        <LogoIcon />
      </div>
      {variant === "full" && (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                "font-extrabold text-[#5B8267] dark:text-emerald-400 tracking-tight leading-tight",
                currentSize.title
              )}
            >
              Rakushu
            </span>
            {badge && (
              <span className="px-1.5 py-0.5 rounded-full bg-[#E8A33D]/15 text-[#E8A33D] font-bold text-[9px]">
                {badge}
              </span>
            )}
          </div>
          {subtitle && (
            <span
              className={cn(
                "text-slate-400 dark:text-slate-500 font-medium tracking-wide uppercase",
                currentSize.sub
              )}
            >
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="inline-flex">
        {content}
      </Link>
    );
  }

  return content;
}
