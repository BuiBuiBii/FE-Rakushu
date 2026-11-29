"use client";

import React from "react";
import { AmbientVideoWall } from "@/components/landing/ambient-video-wall";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/utils";

interface AuthCardLayoutProps {
  children: React.ReactNode;
  logoBadge?: string;
  maxWidthClassName?: string;
}

/**
 * Bố cục card căn giữa dùng chung cho các trang xác thực (/login, /register, /forgot-password, /verify-email),
 * kết hợp nền ảnh tĩnh kế thừa từ trang Landing.
 */
export function AuthCardLayout({
  children,
  logoBadge,
  maxWidthClassName = "max-w-[460px]",
}: AuthCardLayoutProps) {
  return (
    <div className="relative min-h-screen w-full overflow-hidden flex items-center justify-center p-4 sm:p-8 bg-[#f8fafc] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <AmbientVideoWall variant="hero" animated={false} />

      <div
        className={cn(
          "relative z-10 w-full rounded-3xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 shadow-2xl p-8 sm:p-10",
          maxWidthClassName
        )}
      >
        <div className="mb-8">
          <Logo href="/" badge={logoBadge} size="lg" />
        </div>
        {children}
      </div>

      <ThemeToggle />
    </div>
  );
}
