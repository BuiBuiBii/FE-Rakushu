"use client";

import React from "react";
import { Package, CreditCard, QrCode, CheckCircle2, ChevronRight } from "lucide-react";
import { PaymentStep } from "@/types/payment";
import { cn } from "@/lib/utils";

interface CheckoutBreadcrumbProps {
  currentStep: PaymentStep;
}

export function CheckoutBreadcrumb({ currentStep }: CheckoutBreadcrumbProps) {
  const steps: {
    id: PaymentStep;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "plan", label: "CHỌN GÓI", icon: Package },
    { id: "payment", label: "THANH TOÁN", icon: CreditCard },
    { id: "qr", label: "LẤY MÃ QR", icon: QrCode },
    { id: "confirm", label: "XÁC NHẬN", icon: CheckCircle2 },
  ];

  const getStepIndex = (step: PaymentStep) => {
    switch (step) {
      case "plan":
        return 0;
      case "payment":
        return 1;
      case "qr":
        return 2;
      case "confirm":
        return 3;
    }
  };

  const currentIndex = getStepIndex(currentStep);

  return (
    <div className="flex items-center justify-center gap-1 sm:gap-2.5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 font-sans select-none pointer-events-none">
      {steps.map((s, idx) => {
        const Icon = s.icon;
        const isActive = s.id === currentStep;
        const isCompleted = idx < currentIndex;

        return (
          <React.Fragment key={s.id}>
            {idx > 0 && (
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-neutral-700 shrink-0" />
            )}
            <div
              className={cn(
                "inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 rounded-full text-xs font-medium font-sans cursor-default transition-colors",
                isActive
                  ? "bg-[#5B8267] text-white shadow-sm font-bold ring-2 ring-[#5B8267]/20"
                  : isCompleted
                  ? "text-[#5B8267] dark:text-[#7da78c] bg-[#5B8267]/10 font-bold"
                  : "text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-neutral-800"
              )}
            >
              <span
                className={cn(
                  "w-5 h-5 rounded-full flex items-center justify-center text-[10px]",
                  isActive
                    ? "bg-white/20 text-white"
                    : isCompleted
                    ? "bg-[#5B8267] text-white"
                    : "bg-slate-200 dark:bg-neutral-700 text-slate-400"
                )}
              >
                <Icon className="w-3 h-3" />
              </span>
              <span className="text-[11px] sm:text-xs">{s.label}</span>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
}
