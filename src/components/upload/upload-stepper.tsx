"use client";

import React from "react";
import { Check, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface UploadStepperProps {
  activeStep: 1 | 2 | 3;
  selectedFile: File | null;
  videoKey: string;
  onSelectStep: (step: 1 | 2 | 3) => void;
}

export function UploadStepper({
  activeStep,
  selectedFile,
  videoKey,
  onSelectStep,
}: UploadStepperProps) {
  const steps = [
    { id: 1, label: "1. Chọn video" },
    { id: 2, label: "2. Điền thông tin video" },
    { id: 3, label: "3. Xác nhận & Gửi video kiểm duyệt" },
  ] as const;

  return (
    <div className="w-full bg-slate-50/70 border border-slate-200/80 rounded-2xl p-1.5 sm:p-2 my-2.5 sm:my-3">
      <div className="flex items-center justify-between gap-1 sm:gap-2">
        {steps.map((st, idx) => {
          const isDone = st.id < activeStep;
          const isCurrent = st.id === activeStep;
          const isAccessible =
            st.id === 1 || (st.id === 2 && (selectedFile || videoKey)) || (st.id === 3 && (selectedFile || videoKey));

          return (
            <React.Fragment key={st.id}>
              <button
                type="button"
                disabled={!isAccessible}
                onClick={() => isAccessible && onSelectStep(st.id as 1 | 2 | 3)}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-2 px-2 sm:px-3 rounded-xl text-xs sm:text-sm font-bold transition-all text-center",
                  isCurrent && "bg-white text-slate-900 shadow-xs border border-slate-200/80",
                  isDone && "text-[#5B8267] hover:bg-white/80 cursor-pointer",
                  !isCurrent && !isDone && "text-slate-400 cursor-not-allowed opacity-75"
                )}
              >
                <span
                  className={cn(
                    "w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 transition-colors",
                    isDone && "bg-[#5B8267] text-white",
                    isCurrent && "bg-[#5B8267] text-white",
                    !isDone && !isCurrent && "bg-slate-200 text-slate-500"
                  )}
                >
                  {isDone ? <Check className="w-3 h-3 stroke-[3]" /> : st.id}
                </span>
                <span className="truncate">{st.label}</span>
              </button>

              {idx < steps.length - 1 && (
                <ChevronRight className="w-4 h-4 text-slate-300 shrink-0 hidden sm:block" />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
