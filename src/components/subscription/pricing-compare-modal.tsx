"use client";

import React, { useState, useEffect } from "react";
import { X, Check, Minus, Sparkles } from "lucide-react";
import { ComparisonFeatureRow } from "@/types/subscription";
import { PlanItem, PlanEntitlement } from "@/types/plan";
import { planApi } from "@/api";
import { cn } from "@/lib/utils";

interface PricingCompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories?: ComparisonFeatureRow[];
  plans?: PlanItem[];
  onSelectPlan?: (planId: string) => void;
}

const FEATURE_METADATA: Record<string, { title: string; defaultUnit?: string }> = {
  VIDEO: {
    title: "Số video học tương tác & phụ đề thông minh",
    defaultUnit: "video",
  },
  CHAT: {
    title: "Lượt hỏi Trợ lý AI giải thích ngữ cảnh",
    defaultUnit: "lượt",
  },
  QUIZ: {
    title: "Luyện tập bài tập trắc nghiệm SRS Quiz",
    defaultUnit: "bài tập",
  },
  CHARACTER: {
    title: "Luyện phát âm & Hội thoại cùng Nhân vật",
    defaultUnit: "nhân vật",
  },
};

const formatEntitlementLimit = (ent?: PlanEntitlement): string | boolean => {
  if (!ent || !ent.isEnabled) return false;
  if (!ent.limitValue || ent.limitValue <= 0) return "Không giới hạn";

  const unit = ent.limitUnit || "lượt";
  const period =
    ent.limitPeriod && ent.limitPeriod !== "Total"
      ? ` / ${ent.limitPeriod.toLowerCase()}`
      : " (Tổng)";

  return `${ent.limitValue} ${unit.toLowerCase()}${period}`.trim();
};

const formatBillingCycle = (cycle?: string) => {
  if (!cycle) return "/ tháng";
  const c = cycle.toLowerCase();
  if (c === "weekly") return "/ tuần";
  if (c === "yearly") return "/ năm";
  return "/ tháng";
};

export function PricingCompareModal({
  isOpen,
  onClose,
  categories,
  plans: initialPlans,
  onSelectPlan,
}: PricingCompareModalProps) {
  const [plans, setPlans] = useState<PlanItem[]>(initialPlans || []);

  useEffect(() => {
    if (initialPlans && initialPlans.length > 0) {
      setPlans(initialPlans);
      return;
    }

    if (isOpen) {
      planApi
        .getPlans()
        .then((data) => {
          if (data && data.length > 0) {
            setPlans(data);
          }
        })
        .catch((err) => {
          console.error("Lỗi khi tải danh sách gói cho bảng so sánh:", err);
        });
    }
  }, [isOpen, initialPlans]);

  if (!isOpen) return null;

  const renderValue = (val: string | boolean) => {
    if (typeof val === "boolean") {
      return val ? (
        <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto shadow-2xs">
          <Check className="w-3.5 h-3.5 stroke-[3]" />
        </div>
      ) : (
        <Minus className="w-4 h-4 text-slate-600 mx-auto" />
      );
    }
    return (
      <span className="text-xs font-semibold text-slate-200 text-center block">
        {val}
      </span>
    );
  };

  // Trích xuất toàn bộ danh sách tính năng từ entitlements của các gói thật
  const uniqueFeatureCodes = Array.from(
    new Set(
      plans.flatMap((p) => (p.entitlements || []).map((e) => e.feature?.code)).filter(Boolean)
    )
  );

  const hasDynamicPlans = plans.length > 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="relative w-full max-w-6xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#11161d] text-white border border-slate-800 shadow-2xl p-5 md:p-8 space-y-6 no-scrollbar">
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Đóng bảng so sánh"
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors z-10 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="text-center space-y-2 pt-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 text-xs font-extrabold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Minh bạch quyền lợi học tập</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            So sánh các gói dịch vụ
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto">
            Xem tổng quan những tính năng đi kèm trong từng gói và chọn lựa giải pháp phù hợp nhất với hành trình thụ đắc tiếng Nhật của bạn.
          </p>
        </div>

        {/* Comparison Table */}
        <div className="overflow-x-auto pt-4">
          <table className="w-full text-left border-collapse min-w-[720px]">
            {/* Table Header: Plans */}
            <thead>
              <tr className="border-b border-slate-800">
                <th className="pb-6 pl-2 w-1/4 align-bottom">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Tính năng &amp; Quyền lợi
                  </span>
                </th>

                {hasDynamicPlans
                  ? plans.map((plan) => {
                      const isFree = plan.price === 0;
                      const isPro =
                        plan.code?.toUpperCase().includes("PRO") ||
                        plan.code?.toUpperCase() === "STARTERS";

                      return (
                        <th
                          key={plan.id}
                          className={cn(
                            "pb-6 px-3 text-center align-bottom relative",
                            isPro &&
                              "bg-amber-500/5 rounded-t-2xl border-x border-t border-amber-500/30"
                          )}
                          style={{ width: `${75 / plans.length}%` }}
                        >
                          {isPro && (
                            <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-[#E8A33D] text-slate-950 text-[9px] font-black uppercase tracking-wider whitespace-nowrap shadow">
                              Phổ biến nhất
                            </div>
                          )}

                          <div className={cn("space-y-1", isPro && "pt-2")}>
                            <h4
                              className={cn(
                                "text-base font-extrabold",
                                isPro
                                  ? "text-amber-400"
                                  : isFree
                                  ? "text-white"
                                  : "text-[#38bdf8]"
                              )}
                            >
                              {plan.name}
                              {plan.japaneseName && (
                                <span className="text-xs opacity-70 ml-1 font-japanese">
                                  ({plan.japaneseName})
                                </span>
                              )}
                            </h4>
                            <p className="text-[11px] text-slate-400 font-medium line-clamp-1">
                              {plan.description || "Gói học tập Rakushu"}
                            </p>
                            <div className="text-lg font-black text-white pt-1">
                              {plan.price === 0
                                ? "0 ₫"
                                : `${plan.price.toLocaleString("vi-VN")} ₫`}
                              <span className="text-[10px] font-normal text-slate-400 ml-1">
                                {formatBillingCycle(plan.billingCycle)}
                              </span>
                            </div>
                            <button
                              onClick={() => {
                                onSelectPlan?.(plan.id);
                                onClose();
                              }}
                              className={cn(
                                "w-full mt-3 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95",
                                isPro
                                  ? "bg-gradient-to-r from-amber-400 to-[#E8A33D] hover:from-amber-300 hover:to-amber-400 text-slate-950 shadow-md shadow-[#E8A33D]/30"
                                  : isFree
                                  ? "bg-slate-800 hover:bg-slate-700 text-slate-200"
                                  : "bg-[#E8A33D] hover:bg-amber-400 text-slate-950 shadow-md shadow-[#E8A33D]/20"
                              )}
                            >
                              {isFree ? "Bắt đầu" : "Đăng ký ngay"}
                            </button>
                          </div>
                        </th>
                      );
                    })
                  : null}
              </tr>
            </thead>

            {/* Table Body: Feature Groups */}
            <tbody>
              {hasDynamicPlans ? (
                <>
                  {/* Nhóm 1: Chi phí & Hạn mức */}
                  <tr className="bg-slate-900/60">
                    <td
                      colSpan={plans.length + 1}
                      className="py-3 px-3 text-xs font-extrabold text-slate-300 uppercase tracking-wider border-t border-slate-800"
                    >
                      Chi phí &amp; Kỳ hạn
                    </td>
                  </tr>

                  {/* Dòng Giá niêm yết */}
                  <tr className="border-b border-slate-800/60 hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 pl-3 pr-2 text-xs font-medium text-slate-300">
                      Giá niêm yết
                    </td>
                    {plans.map((p) => {
                      const isPro = p.code?.toUpperCase().includes("PRO");
                      return (
                        <td
                          key={p.id}
                          className={cn(
                            "py-3.5 px-3 text-center",
                            isPro && "bg-amber-500/5 border-x border-amber-500/20"
                          )}
                        >
                          {p.price === 0
                            ? "Miễn phí"
                            : `${p.price.toLocaleString("vi-VN")} ₫`}
                        </td>
                      );
                    })}
                  </tr>

                  {/* Dòng Chu kỳ thanh toán */}
                  <tr className="border-b border-slate-800/60 hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 pl-3 pr-2 text-xs font-medium text-slate-300">
                      Chu kỳ thanh toán
                    </td>
                    {plans.map((p) => {
                      const isPro = p.code?.toUpperCase().includes("PRO");
                      const cycleName =
                        p.billingCycle?.toLowerCase() === "weekly"
                          ? "Hàng tuần"
                          : p.billingCycle?.toLowerCase() === "yearly"
                          ? "Hàng năm"
                          : "Hàng tháng";

                      return (
                        <td
                          key={p.id}
                          className={cn(
                            "py-3.5 px-3 text-center",
                            isPro && "bg-amber-500/5 border-x border-amber-500/20"
                          )}
                        >
                          <span className="text-xs font-semibold text-slate-300">
                            {cycleName}
                          </span>
                        </td>
                      );
                    })}
                  </tr>

                  {/* Nhóm 2: Quyền lợi theo tính năng Backend Entitlements */}
                  <tr className="bg-slate-900/60">
                    <td
                      colSpan={plans.length + 1}
                      className="py-3 px-3 text-xs font-extrabold text-slate-300 uppercase tracking-wider border-t border-slate-800"
                    >
                      Hạn mức tính năng (Theo gói)
                    </td>
                  </tr>

                  {uniqueFeatureCodes.map((featCode) => {
                    const meta = FEATURE_METADATA[featCode || ""] || {
                      title: featCode || "Tính năng",
                    };

                    return (
                      <tr
                        key={featCode}
                        className="border-b border-slate-800/60 hover:bg-slate-800/30 transition-colors"
                      >
                        <td className="py-3.5 pl-3 pr-2 text-xs font-medium text-slate-300">
                          {meta.title}
                        </td>
                        {plans.map((p) => {
                          const isPro = p.code?.toUpperCase().includes("PRO");
                          const ent = (p.entitlements || []).find(
                            (e) => e.feature?.code === featCode
                          );
                          const val = formatEntitlementLimit(ent);

                          return (
                            <td
                              key={p.id}
                              className={cn(
                                "py-3.5 px-3 text-center",
                                isPro && "bg-amber-500/5 border-x border-amber-500/20"
                              )}
                            >
                              {renderValue(val)}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}

                  {/* Nhóm 3: Trải nghiệm Nền tảng Immersion Cốt lõi */}
                  <tr className="bg-slate-900/60">
                    <td
                      colSpan={plans.length + 1}
                      className="py-3 px-3 text-xs font-extrabold text-slate-300 uppercase tracking-wider border-t border-slate-800"
                    >
                      Trải nghiệm Video Immersion &amp; Nền tảng
                    </td>
                  </tr>

                  {[
                    "Tra cứu từ điển JMDict ngoại tuyến (<200ms)",
                    "Tự động ngắt cụm Bunsetsu & Furigana thời gian thực",
                    "Nhảy video chính xác theo phụ đề tương tác (Sync seek)",
                    "Lưu từ vựng 1-chạm & Đồng bộ Flashcard tiến độ học tập",
                  ].map((featureName, idx) => (
                    <tr
                      key={idx}
                      className="border-b border-slate-800/60 hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-3.5 pl-3 pr-2 text-xs font-medium text-slate-300">
                        {featureName}
                      </td>
                      {plans.map((p) => {
                        const isPro = p.code?.toUpperCase().includes("PRO");
                        return (
                          <td
                            key={p.id}
                            className={cn(
                              "py-3.5 px-3 text-center",
                              isPro && "bg-amber-500/5 border-x border-amber-500/20"
                            )}
                          >
                            {renderValue(true)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </>
              ) : (
                /* Fallback nếu categories cũ được truyền vào */
                (categories || []).map((cat, catIdx) => (
                  <React.Fragment key={catIdx}>
                    <tr className="bg-slate-900/60">
                      <td
                        colSpan={5}
                        className="py-3 px-3 text-xs font-extrabold text-slate-300 uppercase tracking-wider border-t border-slate-800"
                      >
                        {cat.category}
                      </td>
                    </tr>
                    {cat.features.map((row, rowIdx) => (
                      <tr
                        key={rowIdx}
                        className="border-b border-slate-800/60 hover:bg-slate-800/30 transition-colors"
                      >
                        <td className="py-3.5 pl-3 pr-2 text-xs font-medium text-slate-300">
                          {row.name}
                        </td>
                        <td className="py-3.5 px-3 text-center">{renderValue(row.free)}</td>
                        <td className="py-3.5 px-3 text-center">{renderValue(row.basic)}</td>
                        <td className="py-3.5 px-3 text-center bg-amber-500/5 border-x border-amber-500/20">
                          {renderValue(row.pro)}
                        </td>
                        <td className="py-3.5 px-3 text-center">{renderValue(row.enterprise)}</td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
