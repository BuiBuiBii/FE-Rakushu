"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";

export interface CustomFilterOption {
  value: string;
  label: string;
  description?: string;
  badge?: string;
  dotClassName?: string;
}

interface CustomFilterSelectProps {
  value: string;
  options: CustomFilterOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  title?: string;
  className?: string;
  menuClassName?: string;
  menuAlign?: "left" | "right";
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyText?: string;
}

export function CustomFilterSelect({
  value,
  options,
  onChange,
  placeholder = "Chọn...",
  icon,
  disabled = false,
  title,
  className = "",
  menuClassName = "",
  menuAlign = "left",
  searchable = false,
  searchPlaceholder = "Tìm nhanh...",
  emptyText = "Không có lựa chọn phù hợp",
}: CustomFilterSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) || null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.description && opt.description.toLowerCase().includes(q)) ||
        (opt.badge && opt.badge.toLowerCase().includes(q))
    );
  }, [options, query]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setQuery("");
    }
  }, [isOpen]);

  const isActive = Boolean(value);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        title={title}
        onClick={() => {
          if (!disabled) setIsOpen((prev) => !prev);
        }}
        className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
          disabled
            ? "border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-[#0e161e]/60 text-slate-400 opacity-55 cursor-not-allowed"
            : isOpen
              ? "border-[#5B8267] ring-2 ring-[#5B8267]/25 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white cursor-pointer"
              : isActive
                ? "border-[#5B8267]/50 bg-[#5B8267]/[0.07] dark:bg-[#5B8267]/15 text-slate-800 dark:text-slate-100 hover:border-[#5B8267] cursor-pointer"
                : "border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-[#0e161e] text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 cursor-pointer"
        }`}
      >
        <span className="flex items-center gap-1.5 min-w-0">
          {icon && (
            <span
              className={`shrink-0 ${
                isActive
                  ? "text-[#5B8267] dark:text-[#b5dec0]"
                  : "text-slate-400"
              }`}
            >
              {icon}
            </span>
          )}
          {selectedOption?.dotClassName && (
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${selectedOption.dotClassName}`}
            />
          )}
          <span className="truncate">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 text-slate-400 transition-transform duration-150 ${
            isOpen ? "rotate-180 text-[#5B8267]" : ""
          }`}
        />
      </button>

      {isOpen && !disabled && (
        <div
          className={`absolute top-full mt-1.5 z-50 min-w-full w-64 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] shadow-xl overflow-hidden ${
            menuAlign === "right" ? "right-0" : "left-0"
          } ${menuClassName}`}
        >
          {searchable && options.length > 5 && (
            <div className="p-2 border-b border-slate-100 dark:border-slate-800">
              <div className="relative">
                <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  autoFocus
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] pl-7 pr-2.5 py-1.5 text-[11px] text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-[#5B8267]"
                />
              </div>
            </div>
          )}

          <div className="max-h-64 overflow-y-auto p-1 space-y-0.5">
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-4 text-center text-[11px] text-slate-400">
                {emptyText}
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value || "__empty__"}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left flex items-start justify-between gap-2 px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] font-semibold"
                        : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        {opt.dotClassName && (
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${opt.dotClassName}`}
                          />
                        )}
                        <span className="truncate">{opt.label}</span>
                        {opt.badge && (
                          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0">
                            {opt.badge}
                          </span>
                        )}
                      </div>
                      {opt.description && (
                        <p className="text-[10px] text-slate-400 dark:text-slate-400 truncate mt-0.5">
                          {opt.description}
                        </p>
                      )}
                    </div>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 shrink-0 text-[#5B8267] dark:text-[#b5dec0] mt-0.5" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
