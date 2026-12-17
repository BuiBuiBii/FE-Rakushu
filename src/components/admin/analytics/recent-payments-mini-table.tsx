"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock3, Receipt, XCircle } from "lucide-react";
import { AdminPaymentItem } from "@/types/payment";

interface RecentPaymentsMiniTableProps {
  payments?: AdminPaymentItem[];
  isLoading?: boolean;
}

const formatDate = (value?: string) => {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const formatAmount = (amount: number, currency = "VND") =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);

function PaymentStatus({ status }: { status?: string }) {
  const normalized = (status || "").toLowerCase();
  const isCompleted = ["completed", "success", "paid", "successful"].includes(normalized);
  const isPending = ["pending", "processing", "created"].includes(normalized);
  const label = isCompleted ? "Thành công" : isPending ? "Đang chờ" : "Đã hủy";
  const Icon = isCompleted ? CheckCircle2 : isPending ? Clock3 : XCircle;
  const tone = isCompleted
    ? "text-[#47765a] bg-[#eaf4ed] dark:bg-[#21392a] dark:text-[#b5dec0]"
    : isPending
      ? "text-amber-700 bg-amber-50 dark:bg-amber-950/30 dark:text-amber-300"
      : "text-rose-600 bg-rose-50 dark:bg-rose-950/30 dark:text-rose-300";

  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold ${tone}`}>
      <Icon className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}

export function RecentPaymentsMiniTable({
  payments = [],
  isLoading = false,
}: RecentPaymentsMiniTableProps) {
  const recentPayments = [...payments]
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
    .slice(0, 5);

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eaf4ed] text-[#47765a] dark:bg-[#21392a] dark:text-[#b5dec0]">
            <Receipt className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Giao dịch gần đây</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Dữ liệu đối chiếu cho doanh thu</p>
          </div>
        </div>
        <Link
          href="/admin/payments"
          className="inline-flex items-center gap-1.5 self-start rounded-xl px-3 py-2 text-xs font-semibold text-[#47765a] transition-colors hover:bg-[#eaf4ed] sm:self-auto dark:text-[#b5dec0] dark:hover:bg-[#21392a]"
        >
          Xem tất cả giao dịch
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-left">
          <thead>
            <tr className="border-b border-slate-100 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:border-slate-800 dark:text-slate-500">
              <th className="px-5 py-3">Gói học</th>
              <th className="px-4 py-3">Học viên</th>
              <th className="px-4 py-3">Thời gian</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-5 py-3 text-right">Tổng tiền</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs dark:divide-slate-800/70">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-slate-400">Đang tải giao dịch...</td>
              </tr>
            ) : recentPayments.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-slate-400">Chưa có dữ liệu giao dịch.</td>
              </tr>
            ) : (
              recentPayments.map((payment) => (
                <tr key={payment.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="max-w-[220px] px-5 py-3.5">
                    <div className="truncate font-semibold text-slate-800 dark:text-slate-200">
                      {payment.plan?.name || payment.plan?.code || "Gói học"}
                    </div>
                    {payment.plan?.code && (
                      <div className="mt-0.5 text-[10px] font-medium uppercase text-slate-400">{payment.plan.code}</div>
                    )}
                  </td>
                  <td className="max-w-[180px] truncate px-4 py-3.5 text-slate-600 dark:text-slate-300">
                    {payment.user?.fullName || payment.user?.email || "Chưa cập nhật"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-slate-500 dark:text-slate-400">
                    {formatDate(payment.createdAt)}
                  </td>
                  <td className="px-4 py-3.5"><PaymentStatus status={payment.status} /></td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right font-bold text-slate-900 dark:text-white">
                    {formatAmount(payment.amount, payment.currency || "VND")}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
