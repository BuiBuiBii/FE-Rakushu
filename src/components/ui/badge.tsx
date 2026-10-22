import React from "react";
import { TagTheme } from "@/types/discovery";
import { cn } from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  theme?: TagTheme;
  className?: string;
}

export function TagBadge({ children, theme = "green", className }: BadgeProps) {
  const themeStyles: Record<TagTheme, string> = {
    green: "bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border-emerald-200/60 dark:border-emerald-800/60",
    blue: "bg-sky-50 dark:bg-sky-950/80 text-sky-700 dark:text-sky-300 border-sky-200/60 dark:border-sky-800/60",
    amber: "bg-amber-50 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 border-amber-200/60 dark:border-amber-800/60",
    red: "bg-rose-50 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border-rose-200/60 dark:border-rose-800/60",
    cyan: "bg-teal-50 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 border-teal-200/60 dark:border-teal-800/60",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border",
        themeStyles[theme],
        className
      )}
    >
      {children}
    </span>
  );
}

