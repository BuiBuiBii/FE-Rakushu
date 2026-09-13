"use client";

import React from "react";
import { X, Check, Minus } from "lucide-react";
import { ComparisonFeatureRow } from "@/types/subscription";

interface PricingCompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: ComparisonFeatureRow[];
  onSelectPlan?: (planId: string) => void;
}

export function PricingCompareModal({
  isOpen,
  onClose,
  categories,
  onSelectPlan,
}: PricingCompareModalProps) {
  if (!isOpen) return null;

  const renderValue = (val: string | boolean) => {
    if (typeof val === "boolean") {
      return val ? (
        <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
          <Check className="w-3.5 h-3.5 stroke-[3]" />
        </div>
      ) : (
        <Minus className="w-4 h-4 text-slate-600 mx-auto" />
      );
    }
    return (
      <span className="text-xs font-semibold text-slate-300 text-center block">
        {val}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="relative w-full max-w-6xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#11161d] text-white border border-slate-800 shadow-2xl p-5 md:p-8 space-y-6 no-scrollbar">
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Đóng bảng so sánh"
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="text-center space-y-2 pt-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            So sánh các gói dịch vụ
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto">
            Xem tổng quan những tính năng đi kèm trong từng gói và chọn lựa giải
            pháp phù hợp nhất với hành trình thụ đắc tiếng Nhật của bạn.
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
                    Tính năng & Quyền lợi
                  </span>
                </th>

                {/* Free Plan */}
                <th className="pb-6 px-3 text-center w-1/5 align-bottom">
                  <div className="space-y-1">
                    <h4 className="text-base font-extrabold text-white">
                      Miễn phí
                    </h4>
                    <p className="text-[11px] text-slate-400 font-medium">
                      Trải nghiệm thử
                    </p>
                    <div className="text-lg font-black text-white pt-1">
                      0 ₫
                      <span className="text-[10px] font-normal text-slate-400 ml-1">
                        / tháng
                      </span>
                    </div>
                    <button
                      onClick={() => onSelectPlan?.("free")}
                      className="w-full mt-3 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all"
                    >
                      Bắt đầu
                    </button>
                  </div>
                </th>

                {/* Basic Plan */}
                <th className="pb-6 px-3 text-center w-1/5 align-bottom">
                  <div className="space-y-1">
                    <h4 className="text-base font-extrabold text-[#38bdf8]">
                      Cơ bản
                    </h4>
                    <p className="text-[11px] text-slate-400 font-medium">
                      Nhập môn bài bản
                    </p>
                    <div className="text-lg font-black text-white pt-1">
                      190.000 ₫
                      <span className="text-[10px] font-normal text-slate-400 ml-1">
                        / tháng
                      </span>
                    </div>
                    <button
                      onClick={() => onSelectPlan?.("basic")}
                      className="w-full mt-3 py-2 px-3 rounded-xl bg-[#E8A33D] hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all shadow-md shadow-[#E8A33D]/20"
                    >
                      Đăng ký
                    </button>
                  </div>
                </th>

                {/* Immersion Pro Plan (Highlighted Column) */}
                <th className="pb-6 px-3 text-center w-1/5 align-bottom relative bg-amber-500/5 rounded-t-2xl border-x border-t border-amber-500/30">
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-[#E8A33D] text-slate-950 text-[9px] font-black uppercase tracking-wider whitespace-nowrap shadow">
                    Tiết kiệm đến 25%
                  </div>
                  <div className="space-y-1 pt-2">
                    <h4 className="text-base font-extrabold text-amber-400">
                      Immersion Pro
                    </h4>
                    <p className="text-[11px] text-slate-400 font-medium">
                      Học sâu với AI Tutor
                    </p>
                    <div className="text-lg font-black text-white pt-1">
                      490.000 ₫
                      <span className="text-[10px] font-normal text-slate-400 ml-1">
                        / tháng
                      </span>
                    </div>
                    <button
                      onClick={() => onSelectPlan?.("pro")}
                      className="w-full mt-3 py-2 px-3 rounded-xl bg-gradient-to-r from-amber-400 to-[#E8A33D] hover:from-amber-300 hover:to-amber-400 text-slate-950 text-xs font-extrabold transition-all shadow-md shadow-[#E8A33D]/30"
                    >
                      Đăng ký ngay
                    </button>
                  </div>
                </th>

                {/* Enterprise Plan */}
                <th className="pb-6 px-3 text-center w-1/5 align-bottom">
                  <div className="space-y-1">
                    <h4 className="text-base font-extrabold text-emerald-400">
                      Chuyên sâu
                    </h4>
                    <p className="text-[11px] text-slate-400 font-medium">
                      Luyện thi & Doanh nghiệp
                    </p>
                    <div className="text-lg font-black text-white pt-1">
                      990.000 ₫
                      <span className="text-[10px] font-normal text-slate-400 ml-1">
                        / tháng
                      </span>
                    </div>
                    <button
                      onClick={() => onSelectPlan?.("enterprise")}
                      className="w-full mt-3 py-2 px-3 rounded-xl bg-[#E8A33D] hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all shadow-md shadow-[#E8A33D]/20"
                    >
                      Đăng ký
                    </button>
                  </div>
                </th>
              </tr>
            </thead>

            {/* Table Body: Feature Groups */}
            <tbody>
              {categories.map((cat, catIdx) => (
                <React.Fragment key={catIdx}>
                  {/* Category Header */}
                  <tr className="bg-slate-900/60">
                    <td
                      colSpan={5}
                      className="py-3 px-3 text-xs font-extrabold text-slate-300 uppercase tracking-wider border-t border-slate-800"
                    >
                      {cat.category}
                    </td>
                  </tr>

                  {/* Feature Rows */}
                  {cat.features.map((row, rowIdx) => (
                    <tr
                      key={rowIdx}
                      className="border-b border-slate-800/60 hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-3.5 pl-3 pr-2 text-xs font-medium text-slate-300">
                        {row.name}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        {renderValue(row.free)}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        {renderValue(row.basic)}
                      </td>
                      <td className="py-3.5 px-3 text-center bg-amber-500/5 border-x border-amber-500/20">
                        {renderValue(row.pro)}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        {renderValue(row.enterprise)}
                      </td>
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

