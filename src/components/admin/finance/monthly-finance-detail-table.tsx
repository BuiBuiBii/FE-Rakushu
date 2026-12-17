"use client";

import { useState } from "react";
import { ChevronDown, Cloud, Database, Receipt } from "lucide-react";
import { MonthlyFinanceDto } from "@/types/finance-analytics";
import { formatOriginalCurrency, formatVnd, matchExpenseToServiceKey } from "./finance-constants";
import { cn } from "@/lib/utils";

interface MonthlyFinanceDetailTableProps {
  monthlyRows: MonthlyFinanceDto[];
  isLoading?: boolean;
  onSelectService: (service: string) => void;
}

export function MonthlyFinanceDetailTable({ monthlyRows, isLoading = false, onSelectService }: MonthlyFinanceDetailTableProps) {
  const [expandedMonth, setExpandedMonth] = useState<number | null>(null);

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eaf4ed] text-[#47765a] dark:bg-[#21392a] dark:text-[#b5dec0]"><Receipt className="h-4 w-4" /></div>
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Chi tiết doanh thu, chi phí &amp; lợi nhuận theo tháng</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Bấm vào từng tháng để xem chi phí AWS/Azure phát sinh</p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3 p-5"><div className="h-14 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" /><div className="h-14 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" /></div>
      ) : monthlyRows.length === 0 ? (
        <div className="px-5 py-12 text-center text-xs text-slate-400">Chưa có dữ liệu theo tháng.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="bg-slate-50 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:bg-slate-800 dark:text-slate-500">
              <tr><th className="px-5 py-3">Tháng</th><th className="px-3 py-3 text-right">Doanh thu</th><th className="px-3 py-3 text-right">Tổng chi</th><th className="px-3 py-3 text-right">Lợi nhuận</th><th className="px-3 py-3 text-right">Biên LN</th><th className="px-5 py-3 text-right">Đơn</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {monthlyRows.map((item) => {
                const services = [...(item.expensesByService || [])].sort((a, b) => (b.cost || 0) - (a.cost || 0));
                const isExpanded = expandedMonth === item.month;
                return (
                  <>
                    <tr key={`month-${item.month}`} className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40" onClick={() => setExpandedMonth(isExpanded ? null : item.month)}>
                      <td className="px-5 py-3.5"><span className="inline-flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200"><ChevronDown className={cn("h-4 w-4 text-[#47765a] transition-transform", isExpanded && "rotate-180")} />Tháng {item.month}</span></td>
                      <td className="px-3 py-3.5 text-right font-semibold text-[#47765a] dark:text-[#b5dec0]">{formatVnd(item.revenue || 0)}</td>
                      <td className="px-3 py-3.5 text-right font-semibold text-slate-800 dark:text-slate-200">{formatVnd(item.expenses || 0)}</td>
                      <td className={cn("px-3 py-3.5 text-right font-bold", (item.netProfit || 0) < 0 ? "text-rose-600" : "text-[#47765a] dark:text-[#b5dec0]")}>{formatVnd(item.netProfit || 0)}</td>
                      <td className={cn("px-3 py-3.5 text-right font-semibold", (item.profitMargin || 0) < 0 ? "text-rose-600" : "text-[#47765a] dark:text-[#b5dec0]")}>{Number(item.profitMargin || 0).toFixed(1)}%</td>
                      <td className="px-5 py-3.5 text-right font-semibold text-slate-700 dark:text-slate-300">{(item.completedPayments || 0).toLocaleString("vi-VN")}</td>
                    </tr>
                    {isExpanded && (
                      <tr key={`details-${item.month}`}>
                        <td colSpan={6} className="bg-slate-50/70 px-5 py-4 dark:bg-slate-800/30">
                          {services.length === 0 ? (
                            <p className="text-xs text-slate-400">Tháng này chưa có chi phí dịch vụ AWS/Azure.</p>
                          ) : (
                            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-slate-700 dark:bg-slate-900">
                              <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800"><Cloud className="h-4 w-4 text-[#47765a]" /><span className="text-xs font-bold text-slate-700 dark:text-slate-200">Chi phí dịch vụ tháng {item.month}</span><span className="text-[10px] text-slate-400">{services.length} dịch vụ</span></div>
                              <table className="w-full text-left text-xs"><thead className="text-[10px] font-semibold uppercase tracking-wider text-slate-400"><tr><th className="px-4 py-2.5">Nhà cung cấp</th><th className="px-4 py-2.5">Dịch vụ</th><th className="px-4 py-2.5 text-right">Giá gốc</th><th className="px-4 py-2.5 text-right">Quy đổi</th><th className="px-4 py-2.5 text-right">Chi tiết</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">{services.map((service, index) => { const serviceKey = matchExpenseToServiceKey(service); const isAzure = (service.provider || "").toLowerCase().includes("azure"); return <tr key={`${service.serviceName || "service"}-${index}`}><td className="px-4 py-3"><span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold uppercase", isAzure ? "bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300" : "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300")}><Database className="h-3 w-3" />{service.provider || "Cloud"}</span></td><td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">{service.serviceName || "Dịch vụ ngoài"}</td><td className="px-4 py-3 text-right text-slate-500 dark:text-slate-400">{formatOriginalCurrency(service.originalCost, service.originalCurrency)}</td><td className="px-4 py-3 text-right font-bold text-orange-700 dark:text-orange-300">{formatVnd(service.cost)}</td><td className="px-4 py-3 text-right">{serviceKey && <button type="button" onClick={(event) => { event.stopPropagation(); onSelectService(serviceKey); }} className="font-bold text-[#47765a] hover:underline dark:text-[#b5dec0]">Xem</button>}</td></tr>; })}</tbody></table>
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
