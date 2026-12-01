"use client";

import React from "react";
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
  }[] = [
    { id: "plan", label: "Chọn gói" },
    { id: "payment", label: "Thanh toán" },
    { id: "confirm", label: "Hoàn tất" },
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
    <div className="flex items-center justify-start md:justify-end gap-1.5 sm:gap-2 py-1 text-xs font-semibold text-slate-500 font-sans select-none pointer-events-none flex-wrap">
      {steps.map((s, idx) => {
        const isActive = s.id === currentStep;
        const isCompleted = idx < currentIndex;

        const activeBg = isFailure
          ? "bg-rose-600 text-white font-bold shadow-sm ring-2 ring-rose-500/20"
          : "bg-[#5B8267] text-white font-bold shadow-sm ring-2 ring-[#5B8267]/20";

        const activePillColor = isFailure ? "bg-rose-600 ring-rose-500/20" : "bg-[#5B8267] ring-[#5B8267]/20";

        return (
          <React.Fragment key={s.id}>
            {idx > 0 && (
              <span className="text-slate-300 dark:text-slate-700 text-sm leading-none px-0.5">
                &rsaquo;
              </span>
            )}
            <div
              className={cn(
                "relative inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-sans cursor-default transition-all duration-200",
                isActive
                  ? activeBg
                  : isCompleted
                  ? "bg-[#5B8267]/12 text-[#5B8267] dark:text-[#b5dec0] font-semibold"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-semibold"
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
                  "w-1.5 h-1.5 rounded-full relative z-10 shrink-0",
                  isActive
                    ? "bg-white"
                    : isCompleted
                    ? "bg-[#5B8267] dark:bg-[#7da78c]"
                    : "bg-slate-400 dark:bg-slate-500"
                )}
              />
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
