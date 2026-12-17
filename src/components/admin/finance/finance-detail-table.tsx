"use client";

import { Cloud, Database, Receipt } from "lucide-react";
import { MonthlyFinanceDto, ServiceExpenseDto } from "@/types/finance-analytics";
import {
  formatOriginalCurrency,
  formatVnd,
  matchExpenseToServiceKey,
} from "./finance-constants";
import { cn } from "@/lib/utils";

interface FinanceDetailTableProps {
  expensesByService: ServiceExpenseDto[];
  monthlyRows: MonthlyFinanceDto[];
  totalExpenses: number;
  isLoading?: boolean;
  onSelectService: (service: string) => void;
}

const formatMonth = (month: number) => `Tháng ${month}`;

export function FinanceDetailTable({
  expensesByService,
  monthlyRows,
  totalExpenses,
  isLoading = false,
  onSelectService,
}: FinanceDetailTableProps) {
  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eaf4ed] text-[#47765a] dark:bg-[#21392a] dark:text-[#b5dec0]">
            <Receipt className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Chi phí dịch vụ &amp; doanh thu theo tháng
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tổng hợp AWS, Azure, doanh thu, chi phí và lợi nhuận
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 sm:self-auto dark:bg-slate-800 dark:text-slate-300">
          <Cloud className="h-3.5 w-3.5 text-[#47765a]" />
          {expensesByService.length} dịch vụ · {monthlyRows.length} tháng
        </span>
      </div>

      <div className="max-h-[620px] overflow-auto">
        <table className="w-full min-w-[1080px] text-left">
          <thead className="sticky top-0 z-10">
            <tr className="border-b border-slate-100 bg-slate-50 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:border-slate-800 dark:bg-slate-800/95 dark:text-slate-500">
              <th className="px-5 py-3">Nhóm</th>
              <th className="px-4 py-3">Dịch vụ / Tháng</th>
              <th className="px-4 py-3 text-right">Doanh thu</th>
              <th className="px-4 py-3 text-right">AWS</th>
              <th className="px-4 py-3 text-right">Azure</th>
              <th className="px-4 py-3 text-right">Tổng chi</th>
              <th className="px-4 py-3 text-right">Lợi nhuận</th>
              <th className="px-4 py-3 text-right">Biên LN</th>
              <th className="px-5 py-3 text-right">Đơn</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs dark:divide-slate-800/70">
            {isLoading ? (
              <tr>
                <td colSpan={9} className="px-5 py-12 text-center text-slate-400">Đang tải dữ liệu tài chính...</td>
              </tr>
            ) : expensesByService.length === 0 && monthlyRows.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-5 py-12 text-center text-slate-400">Chưa có dữ liệu tài chính.</td>
              </tr>
            ) : (
              <>
                {expensesByService.map((item, index) => {
                  const matchedKey = matchExpenseToServiceKey(item);
                  const share = totalExpenses > 0 ? ((item.cost || 0) / totalExpenses) * 100 : 0;
                  const provider = (item.provider || "Cloud").toLowerCase();
                  const isAzure = provider.includes("azure");

                  return (
                    <tr key={`service-${item.serviceName || index}`} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3.5">
                        <span className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold uppercase",
                          isAzure ? "bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300" : "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                        )}>
                          <Cloud className="h-3 w-3" />
                          {item.provider || "Cloud"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          disabled={!matchedKey}
                          onClick={() => matchedKey && onSelectService(matchedKey)}
                          className={cn("text-left", matchedKey && "cursor-pointer hover:text-[#47765a]")}
                        >
                          <div className="font-semibold text-slate-800 dark:text-slate-200">{item.serviceName || "Dịch vụ ngoài"}</div>
                          <div className="mt-0.5 text-[10px] text-slate-400">
                            {formatOriginalCurrency(item.originalCost, item.originalCurrency)} · {share.toFixed(1)}%
                          </div>
                        </button>
                      </td>
                      <td className="px-4 py-3.5 text-right text-slate-400">—</td>
                      <td className="px-4 py-3.5 text-right text-slate-400">—</td>
                      <td className="px-4 py-3.5 text-right text-slate-400">—</td>
                      <td className="px-4 py-3.5 text-right font-bold text-orange-700 dark:text-orange-300">{formatVnd(item.cost)}</td>
                      <td className="px-4 py-3.5 text-right text-slate-400">—</td>
                      <td className="px-4 py-3.5 text-right text-slate-400">—</td>
                      <td className="px-5 py-3.5 text-right text-slate-400">—</td>
                    </tr>
                  );
                })}

                {monthlyRows.map((item) => (
                  <tr key={`month-${item.month}`} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#eaf4ed] px-2 py-1 text-[10px] font-bold text-[#47765a] dark:bg-[#21392a] dark:text-[#b5dec0]">
                        <Database className="h-3 w-3" /> Theo tháng
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-800 dark:text-slate-200">{formatMonth(item.month)}</td>
                    <td className="px-4 py-3.5 text-right font-semibold text-[#47765a] dark:text-[#b5dec0]">{formatVnd(item.revenue || 0)}</td>
                    <td className="px-4 py-3.5 text-right text-orange-700 dark:text-orange-300">{formatVnd(item.awsExpenses || 0)}</td>
                    <td className="px-4 py-3.5 text-right text-sky-700 dark:text-sky-300">{formatVnd(item.azureExpenses || 0)}</td>
                    <td className="px-4 py-3.5 text-right font-semibold text-slate-800 dark:text-slate-200">{formatVnd(item.expenses || 0)}</td>
                    <td className={cn("px-4 py-3.5 text-right font-bold", (item.netProfit || 0) < 0 ? "text-rose-600" : "text-[#47765a] dark:text-[#b5dec0]")}>{formatVnd(item.netProfit || 0)}</td>
                    <td className={cn("px-4 py-3.5 text-right font-semibold", (item.profitMargin || 0) < 0 ? "text-rose-600" : "text-[#47765a] dark:text-[#b5dec0]")}>{Number(item.profitMargin || 0).toFixed(1)}%</td>
                    <td className="px-5 py-3.5 text-right font-semibold text-slate-700 dark:text-slate-300">{(item.completedPayments || 0).toLocaleString("vi-VN")}</td>
                  </tr>
                ))}
              </>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
