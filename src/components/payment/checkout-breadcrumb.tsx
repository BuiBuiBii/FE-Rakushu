"use client";

import React from "react";
import {
  Package,
  CreditCard,
  QrCode,
  CheckCircle2,
  XCircle,
  ChevronRight,
} from "lucide-react";
import { motion } from "framer-motion";
import { PaymentStep } from "@/types/payment";
import { cn } from "@/lib/utils";

interface CheckoutBreadcrumbProps {
  currentStep: PaymentStep;
  resultStatus?: "success" | "failed" | "expired";
}

export function CheckoutBreadcrumb({
  currentStep,
  resultStatus = "success",
}: CheckoutBreadcrumbProps) {
  const isFailure = currentStep === "confirm" && resultStatus !== "success";

  const steps: {
    id: PaymentStep;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "plan", label: "CHỌN GÓI", icon: Package },
    { id: "payment", label: "THANH TOÁN", icon: CreditCard },
    {
      id: "confirm",
      label: "HOÀN TẤT",
      icon: isFailure ? XCircle : CheckCircle2,
    },
  ];

  const getStepIndex = (step: PaymentStep) => {
    switch (step) {
      case "plan":
        return 0;
      case "payment":
        return 1;
      case "confirm":
        return 2;
      default:
        return 1;
    }
  };

  const currentIndex = getStepIndex(currentStep);

  return (
    <div className="flex items-center justify-center gap-1 sm:gap-2.5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 font-sans select-none pointer-events-none">
      {steps.map((s, idx) => {
        const Icon = s.icon;
        const isActive = s.id === currentStep;
        const isCompleted = idx < currentIndex;

        // Dynamic styling for active step: Red for failure, Green for success
        const activeBg = isFailure
          ? "bg-rose-600 text-white font-bold shadow-sm ring-2 ring-rose-500/20"
          : "bg-[#5B8267] text-white font-bold shadow-sm ring-2 ring-[#5B8267]/20";

        const activePillColor = isFailure ? "bg-rose-600 ring-rose-500/20" : "bg-[#5B8267] ring-[#5B8267]/20";

        return (
          <React.Fragment key={s.id}>
            {idx > 0 && (
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-neutral-700 shrink-0" />
            )}
            <div
              className={cn(
                "relative inline-flex items-center gap-1.5 sm:gap-2 px-3.5 py-1.5 rounded-full text-xs font-sans cursor-default transition-all duration-200",
                isActive
                  ? activeBg
                  : isCompleted
                  ? "bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7da78c] font-bold"
                  : "bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-slate-400 font-semibold"
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="breadcrumbActivePill"
                  className={cn("absolute inset-0 rounded-full shadow-sm ring-2 pointer-events-none z-0", activePillColor)}
                  transition={{ type: "spring", stiffness: 450, damping: 32 }}
                />
              )}

              <span
                className={cn(
                  "w-5 h-5 rounded-full flex items-center justify-center text-[10px] relative z-10 transition-colors shrink-0",
                  isActive
                    ? "bg-white/20 text-white"
                    : isCompleted
                    ? "bg-[#5B8267] text-white"
                    : "bg-slate-200 dark:bg-neutral-700 text-slate-600 dark:text-slate-300"
                )}
              >
                <Icon className="w-3 h-3" />
              </span>
              <span className="text-[11px] sm:text-xs relative z-10 font-bold">
                {s.label}
              </span>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
}
