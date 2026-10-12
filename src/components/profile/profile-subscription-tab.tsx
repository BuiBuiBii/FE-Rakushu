"use client";

import React, { useState, useEffect, useCallback } from "react";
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
  Sparkles,
  Layers,
  XCircle,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { subscriptionApi } from "@/api";
import { SubscriptionItem, SubscriptionUsageItem } from "@/types/subscription-api";
import { cn } from "@/lib/utils";

interface ProfileSubscriptionTabProps {
  onToast?: (message: string) => void;
  streakDays?: number;
  targetLevel?: string;
}

const BRAND_COLORS = ["#5B8267", "#2E90D9", "#E8A33D"];

export const ProfileSubscriptionTab: React.FC<ProfileSubscriptionTabProps> = ({
  onToast,
}) => {
  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>([]);
  const [activeSubscription, setActiveSubscription] = useState<SubscriptionItem | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Modal states
  const [showBenefitsModal, setShowBenefitsModal] = useState(false);
  const [showInvoicesModal, setShowInvoicesModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const fetchSubscriptionData = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await subscriptionApi.getMySubscriptions();

      if (data && data.items && data.items.length > 0) {
        setSubscriptions(data.items);
        const active = data.items.find(
          (s) => s.status?.toLowerCase() === "active"
        );
        setActiveSubscription(active || data.items[0]);
      } else {
        setSubscriptions([]);
        setActiveSubscription(null);
      }
    } catch (err) {
      console.error("Lỗi khi tải thông tin gói đăng ký:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSubscriptionData();
  }, [fetchSubscriptionData]);

  // Xử lý xác nhận hủy gói qua PATCH /api/subscriptions/{id}/status
  const handleConfirmCancel = async () => {
    if (!activeSubscription) return;
    try {
      setIsCancelling(true);

      try {
        await subscriptionApi.updateSubscriptionStatus(activeSubscription.id, {
          status: "Cancelled",
        });
      } catch (err: any) {
        // Fallback với "Canceled" nếu backend dùng 1 chữ 'l'
        if (err?.response?.status === 400) {
          await subscriptionApi.updateSubscriptionStatus(activeSubscription.id, {
            status: "Canceled",
          });
        } else {
          throw err;
        }
      }

      onToast?.("Đã hủy gói thành công! Bây giờ bạn có thể chọn mua gói học mới.");
      setShowCancelModal(false);
      await fetchSubscriptionData();
    } catch (err: any) {
      console.error("Lỗi khi hủy gói:", err);
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Không thể hủy gói vào lúc này. Vui lòng thử lại sau!";
      onToast?.(msg);
    } finally {
      setIsCancelling(false);
    }
  };

  const plan = activeSubscription?.plan;

  // Tính chu kỳ thanh toán
  const cycleText =
    plan?.billingCycle?.toLowerCase() === "weekly"
      ? "/ tuần"
      : plan?.billingCycle?.toLowerCase() === "yearly"
        ? "/ năm"
        : "/ tháng";

  const formattedPrice =
    plan && plan.price !== undefined
      ? plan.price === 0
        ? "0 ₫"
        : `${plan.price.toLocaleString("vi-VN")} ₫`
      : "0 ₫";

  const formattedEndDate = activeSubscription?.endAt
    ? new Date(activeSubscription.endAt).toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })
    : "Không thời hạn";

  // Danh sách hạn mức AI & tính năng từ subscriptionUsages
  const usages: SubscriptionUsageItem[] = activeSubscription?.subscriptionUsages || [];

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

      {isLoading ? (
        /* Loading Skeleton */
        <div className="space-y-6 animate-pulse">
          <div className="bg-white dark:bg-[#1E2421] rounded-2xl border border-slate-200/90 dark:border-neutral-800 p-6 sm:p-7 shadow-xs space-y-5">
            <div className="flex justify-between items-center">
              <div className="space-y-2">
                <div className="h-3.5 w-24 bg-slate-200 dark:bg-neutral-800 rounded" />
                <div className="h-7 w-48 bg-slate-200 dark:bg-neutral-800 rounded-lg" />
              </div>
              <div className="h-9 w-28 bg-slate-200 dark:bg-neutral-800 rounded-xl" />
            </div>
            <div className="border-t border-slate-100 dark:border-neutral-800 pt-5 flex justify-between">
              <div className="h-6 w-32 bg-slate-200 dark:bg-neutral-800 rounded" />
              <div className="h-6 w-32 bg-slate-200 dark:bg-neutral-800 rounded" />
            </div>
          </div>

          <div className="bg-white dark:bg-[#1E2421] rounded-2xl border border-slate-200/90 dark:border-neutral-800 p-6 sm:p-7 shadow-xs space-y-4">
            <div className="h-5 w-32 bg-slate-200 dark:bg-neutral-800 rounded" />
            <div className="space-y-3">
              {[1, 2, 3].map((k) => (
                <div key={k} className="h-10 w-full bg-slate-100 dark:bg-neutral-800/60 rounded-xl" />
              ))}
            </div>
          </div>
        </div>
      ) : activeSubscription ? (
        <>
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
                    {plan?.name || "Gói học viên"}
                    {plan?.japaneseName && (
                      <span className="text-sm font-normal text-slate-400 ml-1.5 font-japanese">
                        ({plan.japaneseName})
                      </span>
                    )}
                  </h3>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full border",
                      activeSubscription.status === "Active"
                        ? "bg-emerald-50 dark:bg-emerald-950/60 text-[#5B8267] dark:text-emerald-300 border-emerald-200/60 dark:border-emerald-800"
                        : "bg-slate-100 dark:bg-neutral-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-neutral-700"
                    )}
                  >
                    <span
                      className={cn(
                        "w-2 h-2 rounded-full shrink-0",
                        activeSubscription.status === "Active" ? "bg-[#5B8267]" : "bg-slate-400"
                      )}
                    />
                    <span>
                      {activeSubscription.status === "Active"
                        ? "Đang hoạt động"
                        : activeSubscription.status === "Cancelled" || activeSubscription.status === "Canceled"
                        ? "Đã hủy"
                        : activeSubscription.status}
                    </span>
                  </span>
                </div>
              </div>

              {activeSubscription.status?.toLowerCase() === "active" ? (
                <button
                  type="button"
                  onClick={() => setShowCancelModal(true)}
                  className="inline-flex items-center gap-1 self-start sm:self-auto px-4 py-2 rounded-xl border border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-semibold transition-all shadow-2xs cursor-pointer active:scale-95"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Hủy gói hiện tại</span>
                </button>
              ) : (
                <Link
                  href="/subscription"
                  className="inline-flex items-center gap-1 self-start sm:self-auto px-4 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 hover:border-[#5B8267]/60 dark:hover:border-[#5B8267]/60 bg-white dark:bg-neutral-800 text-xs font-semibold text-[#2D3436] dark:text-slate-200 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-all shadow-2xs group"
                >
                  <span>Đăng ký gói mới</span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#5B8267] group-hover:translate-x-0.5 transition-transform" />
                </Link>
              )}
            </div>

            {/* Divider */}
            <div className="border-t border-slate-100 dark:border-neutral-800 my-6" />

            {/* Bottom Row: Thanh toán bên trái, Hạn sử dụng góc bên phải */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 text-xs">
              {/* Bên trái: Mức giá */}
              <div>
                <span className="text-slate-400 dark:text-slate-500 block">
                  Giá gói đăng ký
                </span>
                <div className="flex items-baseline gap-1 mt-1.5">
                  <span className="text-2xl sm:text-3xl font-bold text-[#2D3436] dark:text-white">
                    {formattedPrice}
                  </span>
                  <span className="text-slate-400 font-normal">{cycleText}</span>
                </div>
              </div>

              {/* Góc bên phải: Hạn sử dụng */}
              <div className="sm:text-right">
                <span className="text-slate-400 dark:text-slate-500 block">
                  Hạn sử dụng chu kỳ
                </span>
                <div className="text-2xl sm:text-3xl font-bold text-[#2D3436] dark:text-white mt-1.5">
                  {formattedEndDate}
                </div>
              </div>
            </div>
          </div>

          {/* 3. CARD 2: Hạn mức AI & Tính năng */}
          <div className="bg-white dark:bg-[#1E2421] rounded-2xl border border-slate-200/90 dark:border-neutral-800 p-6 sm:p-7 shadow-xs space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#2D3436] dark:text-white">
                  Hạn mức tính năng &amp; AI
                </h3>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                  Hạn mức theo gói {plan?.name}
                </p>
              </div>

              <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium shrink-0">
                <RotateCw className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#7ba989]" />
                <span>
                  Hạn chu kỳ đến <strong className="text-[#2D3436] dark:text-white font-bold">{formattedEndDate}</strong>
                </span>
              </div>
            </div>

            {/* Table layout of limits */}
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
                  {usages.length > 0 ? (
                    usages.map((item, idx) => {
                      const color = BRAND_COLORS[idx % BRAND_COLORS.length];
                      const maxVal = item.maxValue || 0;
                      const usedVal = item.usedValue || 0;
                      const remaining = Math.max(0, maxVal - usedVal);
                      const percentage =
                        maxVal > 0 ? Math.min(100, Math.round((usedVal / maxVal) * 100)) : 0;

                      return (
                        <div
                          key={item.id}
                          className="grid grid-cols-12 gap-4 py-4 items-center text-xs"
                        >
                          {/* Col 1: Tên tính năng */}
                          <div className="col-span-5 sm:col-span-4 flex items-center gap-2.5">
                            <Bot
                              className="w-4 h-4 shrink-0 transition-colors"
                              style={{ color }}
                            />
                            <span className="font-bold text-[#2D3436] dark:text-neutral-100">
                              {item.feature?.name || item.feature?.code || "Tính năng"}
                            </span>
                          </div>

                          {/* Col 2: Đã dùng / Hạn mức */}
                          <div className="col-span-3 text-right font-medium text-slate-500 dark:text-slate-400">
                            <strong className="text-[#2D3436] dark:text-white font-bold">
                              {usedVal}
                            </strong>{" "}
                            / {maxVal > 0 ? maxVal : "Không giới hạn"}
                          </div>

                          {/* Col 3: Mức sử dụng (Progress bar) */}
                          <div className="col-span-2 sm:col-span-3 flex items-center">
                            <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-neutral-800 overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-700"
                                style={{
                                  backgroundColor: color,
                                  width: `${percentage}%`,
                                }}
                              />
                            </div>
                          </div>

                          {/* Col 4: Còn lại */}
                          <div className="col-span-2 text-right font-medium text-slate-500 dark:text-slate-400">
                            {maxVal > 0 ? `Còn ${remaining}` : "Không giới hạn"}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="py-6 text-center text-xs text-slate-400">
                      Chưa ghi nhận hạn mức sử dụng nào cho gói này.
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Footer info note */}
            <div className="pt-4 border-t border-slate-100 dark:border-neutral-800 text-xs text-slate-400 leading-relaxed space-y-0.5">
              <p>Hạn mức tính năng được đồng bộ tự động theo thời gian thực.</p>
              <p>Khi hết hạn mức, bạn vẫn có thể xem video và tra cứu từ điển bình thường.</p>
            </div>
          </div>

          {/* 4. CARD 3: Action Links (Quyền lợi & Hóa đơn) */}
          <div className="bg-white dark:bg-[#1E2421] rounded-2xl border border-slate-200/90 dark:border-neutral-800 divide-y divide-slate-100 dark:divide-neutral-800 shadow-xs overflow-hidden">
            {/* Row 1: Xem chi tiết quyền lợi gói */}
            <button
              type="button"
              onClick={() => setShowBenefitsModal(true)}
              className="w-full p-5 sm:p-6 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 dark:hover:bg-neutral-800/40 transition-colors group cursor-pointer"
            >
              <div className="flex items-center gap-3.5">
                <ShieldCheck className="w-5 h-5 text-slate-500 dark:text-slate-400 group-hover:text-[#5B8267] dark:group-hover:text-[#7ba989] transition-colors shrink-0" />
                <div>
                  <h4 className="text-sm font-bold text-[#2D3436] dark:text-white group-hover:text-[#5B8267] dark:group-hover:text-[#7ba989] transition-colors">
                    Chi tiết quyền lợi gói {plan?.name}
                  </h4>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                    {plan?.description || "Xem các quyền lợi và tính năng đi kèm."}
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
                    Lịch sử đăng ký &amp; giao dịch
                  </h4>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                    Xem các gói đã đăng ký và trạng thái thanh toán.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 group-hover:text-[#2E90D9] dark:group-hover:text-[#5ab1ed] transition-colors shrink-0">
                <span>Xem hóa đơn</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#2E90D9] group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          </div>
        </>
      ) : (
        /* Empty State: Chưa có gói đăng ký */
        <div className="bg-white dark:bg-[#1E2421] rounded-2xl border border-slate-200/90 dark:border-neutral-800 p-8 text-center space-y-4 shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-[#5B8267] dark:text-emerald-400 mx-auto flex items-center justify-center border border-emerald-200/60 dark:border-emerald-800">
            <Sparkles className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-[#2D3436] dark:text-white">
              Bạn chưa đăng ký gói học tập nào
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Nâng cấp ngay hôm nay để mở khóa toàn bộ kho video tiếng Nhật tương tác cùng Trợ lý AI ngữ cảnh không giới hạn.
            </p>
          </div>
          <div className="pt-2">
            <Link
              href="/subscription"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#5B8267] hover:bg-[#486b53] text-white font-bold text-xs shadow-md transition-all cursor-pointer active:scale-95"
            >
              <span>Khám phá các gói học</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}

      {/* 5. MODAL: XEM QUYỀN LỢI GÓI HIỆN TẠI */}
      {showBenefitsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#1E2421] border border-slate-200 dark:border-neutral-800 p-6 sm:p-7 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-neutral-800 pb-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#5B8267]" />
                <h3 className="text-base font-bold text-[#2D3436] dark:text-white">
                  Đặc quyền gói {plan?.name}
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
              {plan?.entitlements && plan.entitlements.length > 0 ? (
                plan.entitlements.map((ent) => {
                  const limit = ent.limitValue ? `${ent.limitValue} ${ent.limitUnit || ""}`.trim() : "";
                  const period = ent.limitPeriod && ent.limitPeriod !== "Total" ? `/${ent.limitPeriod}` : "";
                  const featName = ent.feature?.name || ent.feature?.code || "Tính năng";
                  return (
                    <li key={ent.id} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#5B8267] shrink-0 mt-0.5" />
                      <span className="leading-relaxed">
                        <strong>{featName}</strong>: {limit ? `${limit} ${period}` : "Không giới hạn"}
                        {ent.feature?.description && ` – ${ent.feature.description}`}
                      </span>
                    </li>
                  );
                })
              ) : (
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#5B8267] shrink-0 mt-0.5" />
                  <span className="leading-relaxed">
                    Xem và học video tương tác phụ đề song ngữ Nhật - Việt
                  </span>
                </li>
              )}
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

      {/* 6. MODAL: XEM LỊCH SỬ GÓI ĐĂNG KÝ & THANH TOÁN */}
      {showInvoicesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#1E2421] border border-slate-200 dark:border-neutral-800 p-6 sm:p-7 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-neutral-800 pb-3">
              <div className="flex items-center gap-2.5">
                <Receipt className="w-5 h-5 text-[#2E90D9]" />
                <h3 className="text-base font-bold text-[#2D3436] dark:text-white">
                  Lịch sử đăng ký &amp; hóa đơn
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

            <div className="divide-y divide-slate-100 dark:divide-neutral-800 text-xs max-h-80 overflow-y-auto">
              {subscriptions.map((sub) => {
                const subPlan = sub.plan;
                const payment = sub.payment;
                const startDate = new Date(sub.startAt).toLocaleDateString("vi-VN");
                const priceText =
                  payment && payment.amount !== undefined
                    ? `${payment.amount.toLocaleString("vi-VN")} ₫`
                    : subPlan?.price !== undefined
                      ? `${subPlan.price.toLocaleString("vi-VN")} ₫`
                      : "0 ₫";

                return (
                  <div key={sub.id} className="py-3.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-[#2D3436] dark:text-white">
                        {subPlan?.name || "Gói học viên"}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                        {startDate} · {subPlan?.billingCycle || "Monthly"}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-bold text-[#2D3436] dark:text-white">
                        {priceText}
                      </span>
                      <span
                        className={cn(
                          "block text-[10px] font-bold",
                          sub.status === "Active"
                            ? "text-[#5B8267]"
                            : "text-slate-400"
                        )}
                      >
                        {sub.status === "Active" ? "Đang hoạt động" : sub.status}
                      </span>
                    </div>
                  </div>
                );
              })}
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

      {/* 7. MODAL: XÁC NHẬN HỦY GÓI (PATCH /api/subscriptions/{id}/status) */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1E2421] border border-slate-200 dark:border-neutral-800 p-6 sm:p-7 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-neutral-800 pb-3">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
                <h3 className="text-base font-bold text-[#2D3436] dark:text-white">
                  Xác nhận hủy gói học
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                disabled={isCancelling}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <p>
                Bạn có chắc chắn muốn hủy gói <strong>{plan?.name}</strong>?
              </p>
              <p className="text-amber-700 dark:text-amber-400 font-medium">
                Lưu ý: Bạn cần hủy gói hiện tại trước khi có thể chọn đăng ký gói học mới.
              </p>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                disabled={isCancelling}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                Giữ lại gói
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={isCancelling}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95 disabled:opacity-50"
              >
                {isCancelling ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang xử lý...</span>
                  </>
                ) : (
                  <span>Xác nhận hủy</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
