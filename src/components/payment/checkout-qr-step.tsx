"use client";

import React, { useState, useEffect } from "react";
import {
  Check,
  Copy,
  Clock,
  Sparkles,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";
import { PaymentMethodType } from "@/types/payment";
import { BANK_DETAILS, formatVND } from "@/services/payment-data";

interface CheckoutQRStepProps {
  selectedMethod: PaymentMethodType;
  orderCode: string;
  finalTotal: number;
  onBackToMethods: () => void;
  onConfirmDone: () => void;
}

export function CheckoutQRStep({
  selectedMethod,
  orderCode,
  finalTotal,
  onBackToMethods,
  onConfirmDone,
}: CheckoutQRStepProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Countdown timer (15 minutes = 900s)
  const [timeLeft, setTimeLeft] = useState(900);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formattedTime = `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;

  const transferContent = `RAK2026 ${orderCode}`;

  const handleCopy = (field: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  return (
    <div className="bg-white dark:bg-[#1E2421] rounded-2xl border border-slate-200/90 dark:border-neutral-800 p-6 sm:p-7 shadow-xs space-y-6 animate-in fade-in duration-300 font-sans">
      {/* Header of QR Box */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-neutral-800">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#5B8267] dark:text-[#7da78c] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#E8A33D]" />
            {selectedMethod === "vietqr"
              ? "Mã VietQR 24/7 đã sẵn sàng"
              : "Mã Ví MoMo đã sẵn sàng"}
          </span>
          <h4 className="text-base sm:text-lg font-bold text-[#2D3436] dark:text-neutral-100 mt-0.5">
            Quét mã để hoàn tất thanh toán
          </h4>
        </div>

        {/* Countdown timer */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-[#E8A33D] dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-mono font-bold">
          <Clock className="w-3.5 h-3.5" />
          <span>Thời gian giữ đơn: {formattedTime}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Visual QR Code Display */}
        <div className="md:col-span-5 flex flex-col items-center">
          <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col items-center">
            {/* Header */}
            <div className="w-full flex items-center justify-between pb-2 mb-2 border-b border-slate-100 text-[10px] font-bold text-slate-700">
              <span className="text-[#005a9c]">Vietcombank</span>
              <span className="text-[#5B8267]">Napas247</span>
            </div>

            {/* SVG QR Code Pattern */}
            <div className="w-44 h-44 bg-white p-2 flex items-center justify-center relative">
              <svg
                viewBox="0 0 200 200"
                className="w-full h-full text-[#2D3436] fill-current"
              >
                {/* Top Left Marker */}
                <rect x="10" y="10" width="50" height="50" rx="6" />
                <rect x="20" y="20" width="30" height="30" fill="white" />
                <rect x="27" y="27" width="16" height="16" />

                {/* Top Right Marker */}
                <rect x="140" y="10" width="50" height="50" rx="6" />
                <rect x="150" y="20" width="30" height="30" fill="white" />
                <rect x="157" y="27" width="16" height="16" />

                {/* Bottom Left Marker */}
                <rect x="10" y="140" width="50" height="50" rx="6" />
                <rect x="20" y="150" width="30" height="30" fill="white" />
                <rect x="27" y="157" width="16" height="16" />

                {/* Center decorative pattern */}
                <rect x="75" y="20" width="10" height="10" />
                <rect x="95" y="15" width="15" height="10" />
                <rect x="115" y="25" width="10" height="15" />

                <rect x="70" y="70" width="15" height="15" />
                <rect x="95" y="65" width="10" height="20" />
                <rect x="115" y="70" width="15" height="15" />

                <rect x="20" y="75" width="15" height="10" />
                <rect x="40" y="80" width="10" height="20" />
                <rect x="15" y="105" width="20" height="10" />

                <rect x="145" y="75" width="20" height="10" />
                <rect x="170" y="90" width="15" height="15" />
                <rect x="140" y="110" width="10" height="15" />

                <rect x="70" y="145" width="15" height="15" />
                <rect x="95" y="140" width="20" height="10" />
                <rect x="120" y="150" width="10" height="15" />

                <rect x="75" y="170" width="15" height="15" />
                <rect x="100" y="165" width="10" height="20" />
                <rect x="145" y="145" width="15" height="15" />
                <rect x="170" y="165" width="15" height="15" />
              </svg>

              {/* Logo Center */}
              <div className="absolute inset-0 m-auto w-10 h-10 rounded-xl bg-white shadow-sm border border-slate-200 flex items-center justify-center font-japanese font-bold text-base text-[#5B8267]">
                楽
              </div>
            </div>

            <div className="mt-2 text-center">
              <span className="text-[10px] text-slate-500 font-medium block">
                {selectedMethod === "vietqr"
                  ? "Mở app ngân hàng để quét mã QR"
                  : "Mở app MoMo để quét mã QR"}
              </span>
            </div>
          </div>
        </div>

        {/* Transfer Details Rows */}
        <div className="md:col-span-7 space-y-2.5 text-xs">
          {/* Ngân hàng */}
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-neutral-800/60 flex items-center justify-between">
            <div>
              <span className="text-slate-400 block text-[10px]">
                Ngân hàng thụ hưởng
              </span>
              <span className="font-bold text-[#2D3436] dark:text-neutral-100">
                {BANK_DETAILS.shortBank} (Chi nhánh Hội sở)
              </span>
            </div>
          </div>

          {/* Số tài khoản */}
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-neutral-800/60 flex items-center justify-between">
            <div>
              <span className="text-slate-400 block text-[10px]">
                Số tài khoản
              </span>
              <span className="font-mono font-bold text-sm text-[#2D3436] dark:text-neutral-100">
                {BANK_DETAILS.accountNumber}
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                handleCopy("account", BANK_DETAILS.accountNumber.replace(/\s/g, ""))
              }
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-700 border border-slate-200 dark:border-neutral-600 font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 flex items-center gap-1 cursor-pointer transition-colors"
            >
              {copiedField === "account" ? (
                <Check className="w-3.5 h-3.5 text-[#5B8267]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>Sao chép</span>
            </button>
          </div>

          {/* Tên chủ tài khoản */}
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-neutral-800/60 flex items-center justify-between">
            <div>
              <span className="text-slate-400 block text-[10px]">
                Tên chủ tài khoản
              </span>
              <span className="font-bold text-[#2D3436] dark:text-neutral-100 uppercase">
                {BANK_DETAILS.accountName}
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleCopy("name", BANK_DETAILS.accountName)}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-700 border border-slate-200 dark:border-neutral-600 font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 flex items-center gap-1 cursor-pointer transition-colors"
            >
              {copiedField === "name" ? (
                <Check className="w-3.5 h-3.5 text-[#5B8267]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>Sao chép</span>
            </button>
          </div>

          {/* Số tiền */}
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-neutral-800/60 flex items-center justify-between">
            <div>
              <span className="text-slate-400 block text-[10px]">
                Số tiền chính xác
              </span>
              <span className="font-bold text-sm text-[#5B8267] dark:text-[#7da78c]">
                {formatVND(finalTotal)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleCopy("amount", finalTotal.toString())}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-700 border border-slate-200 dark:border-neutral-600 font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 flex items-center gap-1 cursor-pointer transition-colors"
            >
              {copiedField === "amount" ? (
                <Check className="w-3.5 h-3.5 text-[#5B8267]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>Sao chép</span>
            </button>
          </div>

          {/* Nội dung chuyển khoản */}
          <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between">
            <div>
              <span className="text-emerald-800 dark:text-emerald-300 block text-[10px] font-bold">
                Nội dung chuyển khoản (bắt buộc)
              </span>
              <span className="font-mono font-bold text-sm text-[#5B8267] dark:text-emerald-200">
                {transferContent}
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleCopy("memo", transferContent)}
              className="px-2.5 py-1 rounded-lg bg-[#5B8267] text-white font-medium hover:bg-[#476852] flex items-center gap-1 cursor-pointer transition-colors"
            >
              {copiedField === "memo" ? (
                <Check className="w-3.5 h-3.5 text-white" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>Sao chép</span>
            </button>
          </div>
        </div>
      </div>

      {/* Action to Finish or Back */}
      <div className="pt-2 border-t border-slate-100 dark:border-neutral-800 space-y-3">
        <button
          type="button"
          onClick={onConfirmDone}
          className="w-full py-4 px-6 rounded-2xl bg-[#5B8267] hover:bg-[#476852] text-white font-bold text-sm sm:text-base shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <Check className="w-5 h-5" />
          <span>TÔI ĐÃ CHUYỂN KHOẢN XONG (XÁC NHẬN)</span>
        </button>

        <div className="flex items-center justify-between text-xs text-slate-400">
          <button
            type="button"
            onClick={onBackToMethods}
            className="inline-flex items-center gap-1 hover:text-[#5B8267] transition-colors cursor-pointer font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Đổi phương thức thanh toán</span>
          </button>
          <span>Tự động kích hoạt sau 5 - 15 giây</span>
        </div>
      </div>
    </div>
  );
}
