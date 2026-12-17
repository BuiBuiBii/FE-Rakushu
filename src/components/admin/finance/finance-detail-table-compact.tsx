"use client";

import { useMemo, useState } from "react";
import { ArrowRight, ChevronDown, Cloud, Database, Receipt } from "lucide-react";
import { MonthlyFinanceDto, ServiceExpenseDto } from "@/types/finance-analytics";
import { formatOriginalCurrency, formatVnd, matchExpenseToServiceKey } from "./finance-constants";
import { cn } from "@/lib/utils";

interface Props {
  expensesByService: ServiceExpenseDto[];
  monthlyRows: MonthlyFinanceDto[];
  totalExpenses: number;
  isLoading?: boolean;
  onSelectService: (service: string) => void;
}

type Section = "services" | "months" | null;

function Toggle({ expanded, onClick, children }: { expanded: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-[#47765a] transition-colors hover:bg-[#eaf4ed] dark:text-[#b5dec0] dark:hover:bg-[#21392a]">
      {children}
      <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", expanded && "rotate-180")} />
    </button>
  );
}

export function FinanceDetailTableCompact({ expensesByService, monthlyRows, totalExpenses, isLoading = false, onSelectService }: Props) {
  const [expanded, setExpanded] = useState<Section>(null);
  const totals = useMemo(() => monthlyRows.reduce((acc, row) => ({ revenue: acc.revenue + (row.revenue || 0), profit: acc.profit + (row.netProfit || 0) }), { revenue: 0, profit: 0 }), [monthlyRows]);
  const providerTotals = useMemo(() => expensesByService.reduce((acc, item) => { const provider = (item.provider || "AWS").toLowerCase().includes("azure") ? "azure" : "aws"; acc[provider].count += 1; acc[provider].cost += item.cost || 0; return acc; }, { aws: { count: 0, cost: 0 }, azure: { count: 0, cost: 0 } }), [expensesByService]);
  const firstServiceKey = useMemo(() => expensesByService.map(matchExpenseToServiceKey).find(Boolean) || "AwsBedrock", [expensesByService]);
  const toggle = (section: Exclude<Section, null>) => setExpanded((current) => current === section ? null : section);

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eaf4ed] text-[#47765a] dark:bg-[#21392a] dark:text-[#b5dec0]"><Receipt className="h-4 w-4" /></div>
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Chi phí dịch vụ &amp; doanh thu theo tháng</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Tổng hợp AWS, Azure, doanh thu, chi phí và lợi nhuận</p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3 p-5"><div className="h-16 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" /><div className="h-16 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" /></div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          <div>
            <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"><Cloud className="h-4 w-4" /></div><div><p className="text-sm font-bold text-slate-900 dark:text-white">Chi phí dịch vụ AWS &amp; Azure</p><p className="text-xs text-slate-500 dark:text-slate-400">{expensesByService.length} dịch vụ · Tổng chi {formatVnd(totalExpenses)} · AWS {providerTotals.aws.count} · Azure {providerTotals.azure.count}</p></div></div>
              <div className="flex flex-wrap items-center gap-1">
                <Toggle expanded={expanded === "services"} onClick={() => toggle("services")}>{expanded === "services" ? "Thu gọn" : "Xem chi tiết dịch vụ"}</Toggle>
                <button type="button" onClick={() => onSelectService(firstServiceKey)} className="inline-flex items-center gap-1.5 rounded-xl bg-[#47765a] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[#395f46]"><span>Mở trang chi tiết</span><ArrowRight className="h-3.5 w-3.5" /></button>
              </div>
            </div>
            {expanded === "services" && <div className="border-t border-slate-100 px-5 pb-4 dark:border-slate-800"><div className="max-h-80 overflow-auto rounded-2xl border border-slate-100 dark:border-slate-800"><table className="w-full min-w-[700px] text-left text-xs"><thead className="sticky top-0 z-10 bg-slate-50 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:bg-slate-800 dark:text-slate-500"><tr><th className="px-4 py-3">Nhà cung cấp</th><th className="px-4 py-3">Dịch vụ</th><th className="px-4 py-3 text-right">Tỷ trọng</th><th className="px-4 py-3 text-right">Chi phí</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">{expensesByService.map((item, index) => { const matchedKey = matchExpenseToServiceKey(item); const share = totalExpenses > 0 ? ((item.cost || 0) / totalExpenses) * 100 : 0; const isAzure = (item.provider || "").toLowerCase().includes("azure"); return <tr key={`${item.serviceName || "service"}-${index}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/40"><td className="px-4 py-3"><span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold uppercase", isAzure ? "bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300" : "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300")}>{item.provider || "Cloud"}</span></td><td className="px-4 py-3"><button type="button" disabled={!matchedKey} onClick={() => matchedKey && onSelectService(matchedKey)} className={cn("text-left", matchedKey && "cursor-pointer hover:text-[#47765a]")}><div className="font-semibold text-slate-800 dark:text-slate-200">{item.serviceName || "Dịch vụ ngoài"}</div><div className="mt-0.5 text-[10px] text-slate-400">{formatOriginalCurrency(item.originalCost, item.originalCurrency)}</div></button></td><td className="px-4 py-3 text-right text-slate-500 dark:text-slate-400">{share.toFixed(1)}%</td><td className="px-4 py-3 text-right font-bold text-orange-700 dark:text-orange-300">{formatVnd(item.cost)}</td></tr>; })}</tbody></table></div><button type="button" onClick={() => onSelectService("AwsBedrock")} className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#47765a] hover:underline dark:text-[#b5dec0]">Chi tiết dịch vụ <ArrowRight className="h-3.5 w-3.5" /></button></div>}
          </div>

          <div>
            <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#eaf4ed] text-[#47765a] dark:bg-[#21392a] dark:text-[#b5dec0]"><Database className="h-4 w-4" /></div><div><p className="text-sm font-bold text-slate-900 dark:text-white">Chi tiết doanh thu, chi phí &amp; lợi nhuận theo tháng</p><p className="text-xs text-slate-500 dark:text-slate-400">{monthlyRows.length} tháng · Doanh thu {formatVnd(totals.revenue)} · Lợi nhuận {formatVnd(totals.profit)}</p></div></div>
              <Toggle expanded={expanded === "months"} onClick={() => toggle("months")}>{expanded === "months" ? "Thu gọn" : "Xem chi tiết theo tháng"}</Toggle>
            </div>
            {expanded === "months" && <div className="overflow-x-auto border-t border-slate-100 px-5 pb-4 dark:border-slate-800"><table className="w-full min-w-[650px] text-left text-xs"><thead className="text-[10px] font-semibold uppercase tracking-wider text-slate-400"><tr><th className="px-3 py-3">Tháng</th><th className="px-3 py-3 text-right">Doanh thu</th><th className="px-3 py-3 text-right">Tổng chi</th><th className="px-3 py-3 text-right">Lợi nhuận</th><th className="px-3 py-3 text-right">Biên LN</th><th className="px-3 py-3 text-right">Đơn</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">{monthlyRows.map((item) => <tr key={item.month}><td className="px-3 py-3 font-semibold text-slate-800 dark:text-slate-200">Tháng {item.month}</td><td className="px-3 py-3 text-right font-semibold text-[#47765a] dark:text-[#b5dec0]">{formatVnd(item.revenue || 0)}</td><td className="px-3 py-3 text-right font-semibold text-slate-800 dark:text-slate-200">{formatVnd(item.expenses || 0)}</td><td className={cn("px-3 py-3 text-right font-bold", (item.netProfit || 0) < 0 ? "text-rose-600" : "text-[#47765a] dark:text-[#b5dec0]")}>{formatVnd(item.netProfit || 0)}</td><td className={cn("px-3 py-3 text-right font-semibold", (item.profitMargin || 0) < 0 ? "text-rose-600" : "text-[#47765a] dark:text-[#b5dec0]")}>{Number(item.profitMargin || 0).toFixed(1)}%</td><td className="px-3 py-3 text-right font-semibold text-slate-700 dark:text-slate-300">{(item.completedPayments || 0).toLocaleString("vi-VN")}</td></tr>)}</tbody></table></div>}
          </div>
        </div>
      )}
    </section>
  );
}
