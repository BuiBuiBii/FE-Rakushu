"use client";

import React, { useState } from "react";
import { QrCode, ArrowRight } from "lucide-react";
import { PaymentMethodType } from "@/types/payment";
import { PAYMENT_METHODS } from "@/services/payment-data";
import { cn } from "@/lib/utils";

interface CheckoutPaymentMethodsProps {
  selectedMethod: PaymentMethodType;
  onSelectMethod: (method: PaymentMethodType) => void;
  note: string;
  onNoteChange: (note: string) => void;
  onProceedToQR: () => void;
}

export function CheckoutPaymentMethods({
  selectedMethod,
  onSelectMethod,
  note,
  onNoteChange,
  onProceedToQR,
}: CheckoutPaymentMethodsProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleNext = () => {
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      onProceedToQR();
    }, 200);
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

            return (
              <div
                key={method.id}
                onClick={() => onSelectMethod(method.id)}
                className={cn(
                  "p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer relative flex items-start gap-4",
                  isSelected
                    ? "border-[#5B8267] bg-[#5B8267]/5 dark:bg-[#5B8267]/10 ring-1 ring-[#5B8267] shadow-xs"
                    : "border-slate-200/90 dark:border-neutral-800 hover:border-slate-300 dark:hover:border-neutral-700 bg-white dark:bg-[#1E2421]"
                )}
              >
                {/* Custom Radio Button */}
                <div className="mt-0.5">
                  <div
                    className={cn(
                      "w-5 h-5 rounded-full border flex items-center justify-center transition-colors",
                      isSelected
                        ? "border-[#5B8267] bg-[#5B8267]"
                        : "border-slate-300 dark:border-neutral-600 bg-transparent"
                    )}
                  >
                    {isSelected && (
                      <span className="w-2 h-2 rounded-full bg-white" />
                    )}
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[#2D3436] dark:text-neutral-100">
                        {method.title}
                      </span>
                      {method.badge && (
                        <span
                          className={cn(
                            "text-[10px] font-bold px-2 py-0.5 rounded-full",
                            method.badgeType === "success"
                              ? "bg-emerald-100 text-[#5B8267] dark:bg-emerald-950 dark:text-emerald-300"
                              : "bg-amber-100 text-[#E8A33D] dark:bg-amber-950 dark:text-amber-300"
                          )}
                        >
                          {method.badge}
                        </span>
                      )}
                    </div>

                    <span className="text-xs text-[#5B8267] font-bold shrink-0">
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

      {/* SECTION 2: Ghi chú đơn hàng (Bảng thông tin tài khoản nhận bản quyền đã được bỏ theo yêu cầu) */}
      <div className="bg-white dark:bg-[#1E2421] rounded-2xl border border-slate-200/90 dark:border-neutral-800 p-5 sm:p-7 shadow-xs space-y-3">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
          Thông tin ghi chú đơn hàng (VD: Kích hoạt tặng bạn bè, yêu cầu xuất hóa đơn...)
        </label>
        <textarea
          rows={3}
          value={note}
          onChange={(e) => onNoteChange(e.target.value)}
          placeholder='Nếu không có nội dung thì ghi "không cần" vào ô'
          className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800/60 text-xs text-[#2D3436] dark:text-neutral-100 font-normal focus:outline-none focus:ring-1 focus:ring-[#5B8267] resize-none placeholder:text-slate-400"
        />
      </div>

      {/* SECTION 3: Nút chuyển sang bước nhận mã QR */}
      <div className="pt-2">
        <button
          type="button"
          onClick={handleNext}
          disabled={isSubmitting}
          className="w-full py-4 px-6 rounded-2xl bg-[#5B8267] hover:bg-[#476852] text-white font-bold text-sm sm:text-base shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer group"
        >
          {isSubmitting ? (
            <>
              <span className="w-5 h-5 border-2 border-white/60 border-t-white rounded-full animate-spin" />
              <span>Đang chuẩn bị mã thanh toán...</span>
            </>
          ) : (
            <>
              <QrCode className="w-5 h-5 group-hover:scale-105 transition-transform" />
              <span>LẤY MÃ THANH TOÁN QR</span>
              <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </button>
        <p className="text-center text-[11px] text-slate-400 mt-2">
          Bấm để chuyển sang bước quét mã QR & thông tin chuyển khoản tương ứng
        </p>
      </div>
    </div>
  );
}
