"use client";

import React, { useState } from "react";
import { CreditCard, ArrowRight } from "lucide-react";
import { PaymentMethodType } from "@/types/payment";
import { PAYMENT_METHODS } from "@/services/payment-data";
import { cn } from "@/lib/utils";

interface CheckoutPaymentMethodsProps {
  selectedMethod: PaymentMethodType;
  onSelectMethod: (method: PaymentMethodType) => void;
  note?: string;
  onNoteChange?: (note: string) => void;
  onProceedToPayment?: () => void;
  onProceedToQR?: () => void;
  isLoading?: boolean;
  errorMessage?: string | null;
}

export function CheckoutPaymentMethods({
  selectedMethod,
  onSelectMethod,
  onProceedToPayment,
  onProceedToQR,
  isLoading = false,
  errorMessage,
}: CheckoutPaymentMethodsProps) {
  const handleNext = () => {
    if (isLoading) return;
    if (onProceedToPayment) {
      onProceedToPayment();
    } else if (onProceedToQR) {
      onProceedToQR();
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* SECTION 1: Chọn 1 trong 2 mục thanh toán */}
      <div className="bg-white dark:bg-[#1E2421] rounded-2xl border border-slate-200/90 dark:border-neutral-800 p-5 sm:p-7 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-neutral-800">
          <h3 className="text-base sm:text-lg font-bold text-[#2D3436] dark:text-neutral-100">
            Phương thức thanh toán
          </h3>
          <span className="text-xs text-slate-400">Chọn 1 trong 2 mục</span>
        </div>

        {/* 2 Payment Option Cards */}
        <div className="space-y-3">
          {PAYMENT_METHODS.map((method) => {
            const isSelected = selectedMethod === method.id;
            const isDisabled = Boolean(method.disabled);

            return (
              <div
                key={method.id}
                onClick={() => {
                  if (!isDisabled) {
                    onSelectMethod(method.id);
                  }
                }}
                className={cn(
                  "p-4 sm:p-5 rounded-2xl border transition-all relative flex items-start gap-4 select-none",
                  isDisabled
                    ? "opacity-60 bg-slate-100/70 dark:bg-neutral-800/40 border-slate-200 dark:border-neutral-800 cursor-not-allowed pointer-events-none"
                    : isSelected
                    ? "border-[#5B8267] bg-[#5B8267]/5 dark:bg-[#5B8267]/10 ring-1 ring-[#5B8267] shadow-xs cursor-pointer"
                    : "border-slate-200/90 dark:border-neutral-800 hover:border-slate-300 dark:hover:border-neutral-700 bg-white dark:bg-[#1E2421] cursor-pointer"
                )}
              >
                {/* Custom Radio Button */}
                <div className="mt-1">
                  <div
                    className={cn(
                      "w-5 h-5 rounded-full border flex items-center justify-center transition-colors",
                      isDisabled
                        ? "border-slate-300 dark:border-neutral-700 bg-slate-200/50 dark:bg-neutral-800"
                        : isSelected
                        ? "border-[#5B8267] bg-[#5B8267]"
                        : "border-slate-300 dark:border-neutral-600 bg-transparent"
                    )}
                  >
                    {!isDisabled && isSelected && (
                      <span className="w-2 h-2 rounded-full bg-white" />
                    )}
                  </div>
                </div>

                {/* Logo Box */}
                <div className="shrink-0 mt-0.5">
                  {method.id === "vnpay" ? (
                    <div className="w-14 h-9 sm:w-16 sm:h-10 rounded-xl bg-white border border-slate-200/80 dark:border-neutral-700 shadow-2xs flex items-center justify-center p-1.5 overflow-hidden">
                      <svg
                        viewBox="0 0 103.33 31.33"
                        className="w-full h-full object-contain"
                        aria-label="VNPAY Logo"
                      >
                        <path fill="#095da9" d="M22.54,10.22l-2.99,2.99-.15.15-.95.95-.7.71-.95.95-.15.14-.41.42-.15.14h0l-1.4,1.4h0l-.15.14c-.41.41-.87.76-1.37,1.04-.24.13-.49.25-.75.35-.58.22-1.19.36-1.81.4-.38.03-.75.03-1.13,0-.82-.09-1.61-.34-2.33-.75-.33-.17-.63-.38-.9-.63h0l-.17-.17L.65,12.94l-.11-.11c-.1-.1-.18-.22-.25-.34C.1,12.17,0,11.81,0,11.44c0-.06,0-.11,0-.17v-.36H0c.07-.27.2-.53.37-.75.05-.06.1-.11.15-.16l.1-.1,5.86-5.79h0l3.51-3.5c.77-.78,2.02-.82,2.85-.1l9.7,9.7Z"/>
                        <path fill="#ec2227" d="M11.99,23.24c-.47,0-.94-.11-1.37-.31l-1.11-1.11-.28-.27-.04-.05-.52-.52-2.59-2.62.17.17c.27.25.58.46.9.63.72.4,1.51.66,2.33.75.38.03.75.03,1.13,0,.62-.04,1.23-.17,1.81-.4.26-.1.51-.22.75-.35.5-.28.97-.63,1.37-1.04l.15-.14h0l1.4-1.4h0l.15-.14.41-.42.15-.14.95-.95.7-.71.97-.9.15-.15,6.01-5.97,2.46-2.74h0l.13-.13c.76-.75,1.98-.75,2.74,0l1.36,1.36h.04c-.62-.03-1.22.2-1.66.63l-4.59,4.48-.04.05-7.98,7.95h0l-2.95,2.89h0l-.18.19c-.4.39-.86.71-1.37.96-.28.14-.58.24-.88.3-.17.04-.35.06-.53.07h-.16Z"/>
                        <path fill="#ec2227" d="M39.64,15.81l-.15.15-6.5,6.6-6.85,6.94c-.21.21-.44.41-.69.59h0l-.1.07h0c-2.46,1.75-5.81,1.52-8-.56h0l-.18-.1-1.17-1.17-3.31-3.31-1.11-1.11-.15-.16c.18.03.36.04.54.04h.16c.21,0,.42-.04.63-.08.35-.07.69-.18,1.01-.34.55-.27,1.05-.63,1.49-1.06l.2-.22,2.54-2.49h0l8.73-8.59.04-.06,4.29-4.15c.57-.55,1.45-.63,2.11-.19l1,1.01h0l5.45,5.46s.09.1.13.15c.63.77.57,1.89-.13,2.59Z"/>
                        <path fill="#0b9eda" d="M18.57,8.58c-.16.15-.41.15-.57,0-2.58-2.6-6.78-2.61-9.37-.03s-2.61,6.78-.03,9.37l2.02,2.03s0,.03,0,.04h0c-.37.03-.73.03-1.1,0l-1.49-1.49c-2.89-2.91-2.87-7.61.04-10.49,2.91-2.89,7.61-2.87,10.49.04h0c.14.15.15.38.01.53Z"/>
                        <path fill="#095da9" d="M94.6,15.91l-4.62-6.62-.46-.43h4.57l3.08,5,.25-.2,1.86-2.77c.49-.63.37-1.53-.25-2.02h4.29l-4.97,7.03v5.11l.87,1.05h-5.36l.75-1.03c0-1.7-.06-3.42,0-5.12h-.01ZM82.08,8.86c.3.31.48.7.52,1.13.03.25,0,.51-.1.75l-3.43,9.95c-.23.5-.56.94-.98,1.3h3.73c-.27-.22-.46-.54-.52-.89-.07-.24-.07-.5,0-.75l.75-2.36h4.35l.68,1.82c.07.18.11.37.13.57.09.63-.18,1.26-.69,1.64h5.86c-.58-.47-1.05-1.04-1.4-1.7l-4.29-11.49-4.62.04ZM85.81,16.33h-3.11l1.49-4.3,1.61,4.3h.01ZM70.2,8.87h6.53c1.97,0,3.57,1.6,3.58,3.58v.44c-.02,1.95-1.61,3.53-3.56,3.54l-1.64.05c1.26-.69,1.94-2.09,1.7-3.5-.13-1.11-.69-2.17-1.64-2.19h-.6v9.79c0,.16.04.31.13.44.18.28.38.55.6.8l.17.21h-5.08l.22-.29c.16-.21.29-.44.4-.68.07-.14.1-.29.1-.45v-10.54c-.02-.55-.57-.87-.9-1.2Z"/>
                        <path fill="#ec2227" d="M42.68,8.8h4.1l3.44,9.86,2.92-8.17c.05-.24.01-.49-.12-.69-.16-.34-.33-.66-.49-.99h3.06c-.18.66-.45,1.4-.68,2.07l-3.96,11.52c-1.19-.19-2.3-.71-3.21-1.49-.61-.66-1.06-1.46-1.29-2.32l-3.31-8.8c-.13-.34-.29-.66-.46-.98ZM59.05,13.44v7.05c0,.28.07.34.25.57l.81,1.05h-3.86l.65-.99c.16-.19.24-.44.24-.69v-9.86l-1.08-1.76h4l6.47,8.37v-6.65c0-.25-.07-.5-.23-.69-.22-.34-.45-.66-.66-.99h3.82l-.75,1.02c-.18.22-.25.28-.25.57v11.96c-1.58-.08-3.05-.85-4.03-2.1l-5.38-6.86Z"/>
                      </svg>
                    </div>
                  ) : (
                    <div className="w-14 h-9 sm:w-16 sm:h-10 rounded-xl bg-slate-200/60 dark:bg-neutral-800 border border-slate-300/70 dark:border-neutral-700 shadow-2xs flex items-center justify-center p-1.5 overflow-hidden">
                      <span className="font-black text-xs sm:text-sm tracking-tight text-slate-500 dark:text-neutral-400">
                        SePay
                      </span>
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={cn(
                          "font-bold text-sm",
                          isDisabled
                            ? "text-slate-500 dark:text-neutral-400"
                            : "text-[#2D3436] dark:text-neutral-100"
                        )}
                      >
                        {method.title}
                      </span>
                      {method.badge && (
                        <span
                          className={cn(
                            "text-[10px] font-bold px-2 py-0.5 rounded-full",
                            method.badge === "Sắp tới" || isDisabled
                              ? "bg-slate-200 text-slate-600 dark:bg-neutral-800 dark:text-neutral-400 border border-slate-300/60 dark:border-neutral-700"
                              : method.badgeType === "success"
                              ? "bg-emerald-100 text-[#5B8267] dark:bg-emerald-950 dark:text-emerald-300"
                              : "bg-amber-100 text-[#E8A33D] dark:bg-amber-950 dark:text-amber-300"
                          )}
                        >
                          {method.badge}
                        </span>
                      )}
                    </div>

                    <span
                      className={cn(
                        "text-xs font-bold shrink-0",
                        isDisabled
                          ? "text-slate-400 dark:text-neutral-500"
                          : "text-[#5B8267]"
                      )}
                    >
                      {method.feeLabel}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {method.subtitle}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 2: Nút Thanh toán */}
      <div className="pt-2 space-y-2">
        {errorMessage && (
          <div className="p-3.5 text-xs text-rose-600 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl font-medium">
            {errorMessage}
          </div>
        )}

        <button
          type="button"
          onClick={handleNext}
          disabled={isLoading}
          className="w-full py-4 px-6 rounded-2xl bg-[#5B8267] hover:bg-[#476852] disabled:opacity-60 text-white font-bold text-sm sm:text-base shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer group"
        >
          {isLoading ? (
            <>
              <span className="w-5 h-5 border-2 border-white/60 border-t-white rounded-full animate-spin" />
              <span>Đang kết nối cổng VNPay...</span>
            </>
          ) : (
            <>
              <CreditCard className="w-5 h-5 group-hover:scale-105 transition-transform" />
              <span>
                {selectedMethod === "vnpay" ? "THANH TOÁN QUA VNPAY" : "THANH TOÁN"}
              </span>
              <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </button>
        <p className="text-center text-[11px] text-slate-400 mt-2">
          {selectedMethod === "vnpay"
            ? "Tự động chuyển tiếp đến cổng thanh toán VNPay Sandbox"
            : "Bấm để tiếp tục thanh toán"}
        </p>
      </div>
    </div>
  );
}
