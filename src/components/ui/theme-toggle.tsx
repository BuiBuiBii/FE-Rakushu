"use client";

import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle({ className = "" }: { className?: string }) {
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
    return null;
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
