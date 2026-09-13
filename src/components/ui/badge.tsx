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
    green: "bg-emerald-50 text-emerald-700 border-emerald-200/60",
    blue: "bg-sky-50 text-sky-700 border-sky-200/60",
    amber: "bg-amber-50 text-amber-700 border-amber-200/60",
    red: "bg-rose-50 text-rose-700 border-rose-200/60",
    cyan: "bg-teal-50 text-teal-700 border-teal-200/60",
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

