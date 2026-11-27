"use client";

import React from "react";
import Link from "next/link";
import { Upload } from "lucide-react";
import { cn } from "@/lib/utils";

interface ImportVideoButtonProps {
  className?: string;
  onClick?: () => void;
  label?: string;
}

export function ImportVideoButton({
  className,
  onClick,
  label = "Nhập video mới",
}: ImportVideoButtonProps) {
  const commonClasses = cn(
    "inline-flex items-center gap-2 px-4 py-2 sm:px-5 sm:py-2.5 rounded-full bg-[#5B8267] hover:bg-[#4a6b54] dark:bg-[#5B8267] dark:hover:bg-[#6b9678] dark:ring-1 dark:ring-[#a3c4ad]/40 text-white text-xs sm:text-sm font-bold shadow-md shadow-[#5B8267]/20 dark:shadow-[#5B8267]/30 transition-all duration-200 active:scale-95 whitespace-nowrap cursor-pointer",
    className
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={commonClasses}>
        <Upload className="w-4 h-4 stroke-[2.5]" />
        <span>{label}</span>
      </button>
    );
  }

  return (
    <Link href="/upload" className={commonClasses}>
      <Upload className="w-4 h-4 stroke-[2.5]" />
      <span>{label}</span>
    </Link>
  );
}
