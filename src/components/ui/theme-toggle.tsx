"use client";

import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

interface ThemeToggleProps {
  className?: string;
  variant?: "floating" | "inline";
}

export function ThemeToggle({
  className = "",
  variant = "floating",
}: ThemeToggleProps) {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const updateThemeState = () => {
      if (typeof window !== "undefined") {
        const isDarkMode = document.documentElement.classList.contains("dark");
        setIsDark(isDarkMode);
      }
    };

    updateThemeState();

    window.addEventListener("rakushu_theme_change", updateThemeState);
    window.addEventListener("storage", updateThemeState);
    return () => {
      window.removeEventListener("rakushu_theme_change", updateThemeState);
      window.removeEventListener("storage", updateThemeState);
    };
  }, []);

  const toggleDarkMode = () => {
    if (typeof window === "undefined") return;
    const root = document.documentElement;
    const willBeDark = !root.classList.contains("dark");

    if (willBeDark) {
      root.classList.remove("light");
      root.classList.add("dark");
      localStorage.setItem("rakushu_theme", "dark");
    } else {
      root.classList.remove("dark");
      root.classList.add("light");
      localStorage.setItem("rakushu_theme", "light");
    }

    setIsDark(willBeDark);
    window.dispatchEvent(new Event("rakushu_theme_change"));
  };

  if (!mounted) {
    if (variant === "inline") {
      return <span className={`w-11 h-6 shrink-0 inline-block ${className}`} aria-hidden="true" />;
    }
    return null;
  }

  if (variant === "inline") {
    return (
      <button
        type="button"
        role="switch"
        aria-checked={isDark}
        aria-label="Chuyển đổi giao diện sáng tối"
        title={isDark ? "Đang bật chế độ tối — Bấm để chuyển sáng" : "Đang bật chế độ sáng — Bấm để chuyển tối"}
        onClick={(e) => {
          e.stopPropagation();
          toggleDarkMode();
        }}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B8267]/50 ${
          isDark
            ? "bg-[#5B8267]/25 border-[#7da78c]/45 hover:bg-[#5B8267]/35"
            : "bg-slate-200/85 border-slate-300/80 hover:bg-slate-200"
        } ${className}`}
      >
        <Sun
          className={`pointer-events-none absolute left-1.5 w-2.5 h-2.5 transition-opacity duration-200 ${
            isDark ? "text-amber-300/55 opacity-100" : "opacity-0"
          }`}
        />
        <Moon
          className={`pointer-events-none absolute right-1.5 w-2.5 h-2.5 transition-opacity duration-200 ${
            isDark ? "opacity-0" : "text-slate-500/70 opacity-100"
          }`}
        />
        <span
          className={`pointer-events-none flex h-[18px] w-[18px] items-center justify-center rounded-full shadow-sm transition-transform duration-200 ${
            isDark
              ? "translate-x-[22px] bg-[#16222e] border border-[#7da78c]/45"
              : "translate-x-[2px] bg-white border border-slate-200/70"
          }`}
        >
          {isDark ? (
            <Moon className="w-2.5 h-2.5 text-amber-300" />
          ) : (
            <Sun className="w-2.5 h-2.5 text-amber-500" />
          )}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      aria-label="Chuyển đổi giao diện sáng tối"
      onClick={toggleDarkMode}
      className={`fixed bottom-6 right-6 p-3 bg-white dark:bg-slate-800 rounded-full shadow-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:scale-105 active:scale-95 transition-all z-50 flex items-center justify-center cursor-pointer ${className}`}
    >
      {isDark ? (
        <Sun className="w-5 h-5 text-amber-400" />
      ) : (
        <Moon className="w-5 h-5 text-slate-600 dark:text-slate-300" />
      )}
    </button>
  );
}
