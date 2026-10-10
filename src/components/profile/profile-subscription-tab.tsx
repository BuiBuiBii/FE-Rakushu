"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Bot,
  Video,
  Mic,
  RotateCw,
  ChevronRight,
  ShieldCheck,
  Receipt,
  X,
  CheckCircle2,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ProfileSubscriptionTabProps {
  onToast?: (message: string) => void;
  streakDays?: number;
  targetLevel?: string;
}

interface BillingOrder {
  id: string;
  orderCode: string;
  planName: string;
  date: string;
  amount: string;
  method: string;
  status: "success" | "pending" | "failed";
}

const MOCK_BILLING_ORDERS: BillingOrder[] = [
  {
    id: "ord-1",
    orderCode: "RAK-2026-9012",
    planName: "Gói Immersion Pro (1 tháng)",
    date: "25/09/2026 14:32",
    amount: "490.000 ₫",
    method: "Ví MoMo •••• 9012",
    status: "success",
  },
  {
    id: "ord-2",
    orderCode: "RAK-2026-7734",
    planName: "Gói Immersion Pro (1 tháng)",
    date: "25/08/2026 09:15",
    amount: "490.000 ₫",
    method: "VNPay QR",
    status: "success",
  },
  {
    id: "ord-3",
    orderCode: "RAK-2026-5120",
    planName: "Gói Cơ Bản (1 tháng)",
    date: "25/07/2026 19:40",
    amount: "190.000 ₫",
    method: "Thẻ Visa •••• 4242",
    status: "success",
  },
];

export const ProfileSubscriptionTab: React.FC<ProfileSubscriptionTabProps> = ({
  onToast,
}) => {
  // Modal states
  const [showBenefitsModal, setShowBenefitsModal] = useState(false);
  const [showInvoicesModal, setShowInvoicesModal] = useState(false);

  // AI Quota items matching the 3 core brand colors from DESIGN.md:
  // 1. 🟢 Xanh matcha (#5B8267)
  // 2. 🔵 Xanh trời (#2E90D9)
  // 3. 🟠 Cam mật ong (#E8A33D)
  const aiQuotas = [
    {
      id: "ai-explanation",
      title: "Giải thích câu & ngữ cảnh",
      used: 82,
      total: 100,
      unit: "lượt",
      remainingText: "Còn 18 lượt",
      icon: Bot,
      percentage: 82,
      color: "#5B8267",
    },
    {
      id: "ai-video",
      title: "Nạp & xử lý video bằng AI",
      used: 6,
      total: 10,
      unit: "video",
      remainingText: "Còn 4 video",
      icon: Video,
      percentage: 60,
      color: "#2E90D9",
    },
    {
      id: "ai-shadowing",
      title: "Phát âm & Shadowing",
      used: 45,
      total: 60,
      unit: "phút",
      remainingText: "Còn 15 phút",
      icon: Mic,
      percentage: 75,
      color: "#E8A33D",
    },
  ];

  return (
    <div className="w-full space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300 font-sans">
      {/* 1. Header Title */}
      <div className="space-y-1">
        <h2 className="text-2xl sm:text-3xl font-black text-[#2D3436] dark:text-neutral-100 tracking-tight">
          AI &amp; Gói đăng ký
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Gói học, hạn mức AI và thông tin thanh toán của bạn.
        </p>
      </div>

      {/* 2. CARD 1: Gói hiện tại */}
      <div className="bg-white dark:bg-[#1E2421] rounded-2xl border border-slate-200/90 dark:border-neutral-800 p-6 sm:p-7 shadow-xs">
        {/* Top Row: Plan Name + Status + Button Quản lý gói */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-400 dark:text-slate-500 mb-1 font-normal">
              Gói hiện tại
            </div>
            <div className="flex items-center gap-3">
              <h3 className="text-xl sm:text-2xl font-bold text-[#2D3436] dark:text-white tracking-tight">
                Immersion Pro
              </h3>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span className="w-2 h-2 rounded-full bg-[#5B8267] shrink-0" />
                <span>Đang hoạt động</span>
              </span>
            </div>
          </div>

          <Link
            href="/subscription"
            className="inline-flex items-center gap-1 self-start sm:self-auto px-4 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 hover:border-[#5B8267]/60 dark:hover:border-[#5B8267]/60 bg-white dark:bg-neutral-800 text-xs font-semibold text-[#2D3436] dark:text-slate-200 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-all shadow-2xs group"
          >
            <span>Quản lý gói</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#5B8267] group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {/* Divider */}
        <div className="border-t border-slate-100 dark:border-neutral-800 my-6" />

        {/* Bottom Row: 3 columns information */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs">
          {/* Col 1: Thanh toán hàng tháng */}
          <div>
            <span className="text-slate-400 dark:text-slate-500 block">
              Thanh toán hàng tháng
            </span>
            <div className="flex items-baseline gap-1 mt-1.5">
              <span className="text-2xl sm:text-3xl font-bold text-[#2D3436] dark:text-white">
                490.000 đ
              </span>
              <span className="text-slate-400 font-normal">/ tháng</span>
            </div>
          </div>

          {/* Col 2: Gia hạn tiếp theo */}
          <div>
            <span className="text-slate-400 dark:text-slate-500 block">
              Gia hạn tiếp theo
            </span>
            <div className="text-base font-bold text-[#2D3436] dark:text-white mt-1.5">
              25/10/2026
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Tự động gia hạn đang bật
            </p>
          </div>

          {/* Col 3: Phương thức thanh toán */}
          <div>
            <span className="text-slate-400 dark:text-slate-500 block">
              Phương thức thanh toán
            </span>
            <div className="text-base font-bold text-[#2D3436] dark:text-white mt-1.5">
              Ví MoMo •••• 9012
            </div>
          </div>
        </div>
      </div>

      {/* 3. CARD 2: Hạn mức AI */}
      <div className="bg-white dark:bg-[#1E2421] rounded-2xl border border-slate-200/90 dark:border-neutral-800 p-6 sm:p-7 shadow-xs space-y-6">
        {/* Header of Card 2 */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#2D3436] dark:text-white">
              Hạn mức AI
            </h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
              Chu kỳ tháng 10/2026
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium shrink-0">
            <RotateCw className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#7ba989]" />
            <span>
              Làm mới sau <strong className="text-[#2D3436] dark:text-white font-bold">15 ngày</strong>
            </span>
          </div>
        </div>

        {/* Table layout of AI limits */}
        <div className="overflow-x-auto">
          <div className="min-w-[620px]">
            {/* Table Header */}
            <div className="grid grid-cols-12 gap-4 pb-3 border-b border-slate-100 dark:border-neutral-800 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              <div className="col-span-5 sm:col-span-4">Tính năng</div>
              <div className="col-span-3 text-right">Đã dùng / Hạn mức</div>
              <div className="col-span-2 sm:col-span-3">Mức sử dụng</div>
              <div className="col-span-2 text-right">Còn lại</div>
            </div>

            {/* Table Rows */}
            <div className="divide-y divide-slate-100 dark:divide-neutral-800/80">
              {aiQuotas.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.id}
                    className="grid grid-cols-12 gap-4 py-4 items-center text-xs"
                  >
                    {/* Col 1: Tên tính năng + Icon tinh gọn (Không bọc khối hộp theo DESIGN.md) */}
                    <div className="col-span-5 sm:col-span-4 flex items-center gap-2.5">
                      <Icon
                        className="w-4 h-4 shrink-0 transition-colors"
                        style={{ color: item.color }}
                      />
                      <span className="font-bold text-[#2D3436] dark:text-neutral-100">
                        {item.title}
                      </span>
                    </div>

                    {/* Col 2: Đã dùng / Hạn mức */}
                    <div className="col-span-3 text-right font-medium text-slate-500 dark:text-slate-400">
                      <strong className="text-[#2D3436] dark:text-white font-bold">
                        {item.used}
                      </strong>{" "}
                      / {item.total} {item.unit}
                    </div>

                    {/* Col 3: Mức sử dụng (Progress bar sử dụng 3 màu chủ đạo cốt lõi từ DESIGN.md) */}
                    <div className="col-span-2 sm:col-span-3 flex items-center">
                      <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-neutral-800 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{
                            backgroundColor: item.color,
                            width: `${item.percentage}%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Col 4: Còn lại */}
                    <div className="col-span-2 text-right font-medium text-slate-500 dark:text-slate-400">
                      {item.remainingText}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer info note of Card 2 */}
        <div className="pt-4 border-t border-slate-100 dark:border-neutral-800 text-xs text-slate-400 leading-relaxed space-y-0.5">
          <p>Hạn mức được cấp mới lúc 00:00 ngày 01 mỗi tháng.</p>
          <p>Khi hết hạn mức, bạn vẫn có thể xem video và học từ điển bình thường.</p>
        </div>
      </div>

      {/* 4. CARD 3: Action Links (Quyền lợi & Hóa đơn - Thiết kế không hộp bo góc nổi theo DESIGN.md) */}
      <div className="bg-white dark:bg-[#1E2421] rounded-2xl border border-slate-200/90 dark:border-neutral-800 divide-y divide-slate-100 dark:divide-neutral-800 shadow-xs overflow-hidden">
        {/* Row 1: Quyền lợi Immersion Pro */}
        <button
          type="button"
          onClick={() => setShowBenefitsModal(true)}
          className="w-full p-5 sm:p-6 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 dark:hover:bg-neutral-800/40 transition-colors group cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <ShieldCheck className="w-5 h-5 text-slate-500 dark:text-slate-400 group-hover:text-[#5B8267] dark:group-hover:text-[#7ba989] transition-colors shrink-0" />
            <div>
              <h4 className="text-sm font-bold text-[#2D3436] dark:text-white group-hover:text-[#5B8267] dark:group-hover:text-[#7ba989] transition-colors">
                Quyền lợi Immersion Pro
              </h4>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                Video không giới hạn · AI theo ngữ cảnh · Shadowing đa vai
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 group-hover:text-[#5B8267] dark:group-hover:text-[#7ba989] transition-colors shrink-0">
            <span>Xem quyền lợi</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#5B8267] group-hover:translate-x-0.5 transition-transform" />
          </div>
        </button>

        {/* Row 2: Hóa đơn & giao dịch */}
        <button
          type="button"
          onClick={() => setShowInvoicesModal(true)}
          className="w-full p-5 sm:p-6 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 dark:hover:bg-neutral-800/40 transition-colors group cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <Receipt className="w-5 h-5 text-slate-500 dark:text-slate-400 group-hover:text-[#2E90D9] dark:group-hover:text-[#5ab1ed] transition-colors shrink-0" />
            <div>
              <h4 className="text-sm font-bold text-[#2D3436] dark:text-white group-hover:text-[#2E90D9] dark:group-hover:text-[#5ab1ed] transition-colors">
                Hóa đơn &amp; giao dịch
              </h4>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                Xem chi tiết thanh toán và hóa đơn của bạn.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 group-hover:text-[#2E90D9] dark:group-hover:text-[#5ab1ed] transition-colors shrink-0">
            <span>Xem hóa đơn</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#2E90D9] group-hover:translate-x-0.5 transition-transform" />
          </div>
        </button>
      </div>

      {/* 5. MODAL: XEM QUYỀN LỢI IMMERSION PRO */}
      {showBenefitsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#1E2421] border border-slate-200 dark:border-neutral-800 p-6 sm:p-7 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-neutral-800 pb-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#5B8267]" />
                <h3 className="text-base font-bold text-[#2D3436] dark:text-white">
                  Đặc quyền gói Immersion Pro
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowBenefitsModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ul className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
              {[
                "Xem và tương tác phụ đề không giới hạn video (Anime, Tin tức, Vlog)",
                "Trợ lý AI 24/7 giải thích cấu trúc ngữ pháp Bunsetsu theo từng câu",
                "Lưu Flashcard SRS không giới hạn, gắn liền với phân cảnh video gốc",
                "Phòng luyện tập Shadowing hợp tác (Collaborative Imitation) đa vai",
                "AI phân tích chấm điểm phát âm, ngữ điệu (Intonation) và thời lượng nói",
                "Ưu tiên kiểm định và xử lý video yêu cầu trong vòng 2 giờ",
              ].map((benefit) => (
                <li key={benefit} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#5B8267] shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{benefit}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowBenefitsModal(false)}
                className="px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. MODAL: XEM HÓA ĐƠN & GIAO DỊCH */}
      {showInvoicesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#1E2421] border border-slate-200 dark:border-neutral-800 p-6 sm:p-7 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-neutral-800 pb-3">
              <div className="flex items-center gap-2.5">
                <Receipt className="w-5 h-5 text-[#2E90D9]" />
                <h3 className="text-base font-bold text-[#2D3436] dark:text-white">
                  Lịch sử hóa đơn &amp; giao dịch
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowInvoicesModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-neutral-800 text-xs">
              {MOCK_BILLING_ORDERS.map((order) => (
                <div key={order.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-[#2D3436] dark:text-white">
                      {order.planName}
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                      {order.orderCode} · {order.date} · {order.method}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-bold text-[#2D3436] dark:text-white">
                      {order.amount}
                    </span>
                    <span className="block text-[10px] text-[#5B8267] font-bold">
                      Thành công
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowInvoicesModal(false)}
                className="px-4 py-2 rounded-xl bg-[#2E90D9] hover:bg-[#257ab8] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
