"use client";

import React, { useState } from "react";
import { X, Sparkles } from "lucide-react";
import { AiAssistantModal } from "./ai-assistant-modal";
import { AiAssistantOrb } from "./ai-assistant-orb";

interface AiAssistantWidgetProps {
  className?: string;
}

export function AiAssistantWidget({ className = "" }: AiAssistantWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* ── Floating AI Trigger Button at bottom-right corner ── */}
      <button
        type="button"
        aria-label="Mở trợ lý học tập AI"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`fixed bottom-6 right-20 z-50 group flex items-center justify-center p-1 rounded-full transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer shadow-xl ${className}`}
        title="Trợ lý học tập AI"
      >
        {/* Glowing backdrop ripple */}
        <span
          className="absolute inset-0 rounded-full blur-md opacity-75 group-hover:opacity-100 transition-opacity animate-pulse"
          style={{
            background:
              "conic-gradient(from 0deg, #FF88AA, #FFD21A, #84D15A, #7FA8E6, #C75BFF, #FF88AA)",
          }}
        />

        {/* Inner Button Content */}
        <div className="relative w-13 h-13 rounded-full overflow-hidden bg-white/90 dark:bg-slate-900/90 border border-white/80 dark:border-slate-700 flex items-center justify-center shadow-md backdrop-blur-sm">
          {isOpen ? (
            <X className="w-5 h-5 text-slate-700 dark:text-white" />
          ) : (
            <AiAssistantOrb size="sm" showReflection={false} />
          )}
        </div>
      </button>

      {/* ── AI Assistant Chat Popup Window ── */}
      <AiAssistantModal isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}

