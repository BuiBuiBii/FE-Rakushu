"use client";

import React, { useState } from "react";
import {
  Search,
  ArrowUpDown,
  CheckCircle2,
  Clock,
  RotateCcw,
  Sparkles,
  ChevronDown,
} from "lucide-react";
import {
  RecentSubscriptionOrder,
  OrderStatus,
} from "@/types/admin-analytics";
import { MOCK_RECENT_ORDERS } from "@/services/admin-analytics-data";

export function RecentOrdersTable() {
  const [orders] = useState<RecentSubscriptionOrder[]>(MOCK_RECENT_ORDERS);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<"date" | "amount">("date");
  const [isSortOpen, setIsSortOpen] = useState<boolean>(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const filteredOrders = orders.filter((o) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      o.orderNumber.toLowerCase().includes(q) ||
      o.planName.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerEmail.toLowerCase().includes(q)
    );
  }).sort((a, b) => {
    if (sortBy === "amount") return b.amount - a.amount;
    return b.id.localeCompare(a.id);
  });

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredOrders.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredOrders.map((o) => o.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const renderStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case "completed":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-[#5B8267] dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Thành công
          </span>
        );
      case "pending":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/40">
            <Clock className="w-3.5 h-3.5" />
            Đang xử lý
          </span>
        );
      case "refunded":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            <RotateCcw className="w-3.5 h-3.5" />
            Đã hoàn tiền
          </span>
        );
    }
  };

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm">
      {/* Table Header: Title + Search & Sort matching reference image */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            Đơn hàng gần đây
          </h2>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
            Các giao dịch đăng ký gói học viên thời gian thực
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Search Box */}
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm gói, học viên..."
              className="w-full pl-9 pr-4 py-2 text-xs rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:border-[#5B8267] transition-all"
            />
          </div>

          {/* Sort Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsSortOpen(!isSortOpen)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
              <span>{sortBy === "date" ? "Mới nhất" : "Giá trị"}</span>
              <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isSortOpen ? "rotate-180" : ""}`} />
            </button>

            {isSortOpen && (
              <div className="absolute right-0 mt-1.5 w-36 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1.5 z-20">
                <button
                  type="button"
                  onClick={() => {
                    setSortBy("date");
                    setIsSortOpen(false);
                  }}
                  className={`w-full text-left px-3.5 py-2 text-xs transition-colors ${
                    sortBy === "date"
                      ? "font-semibold text-[#5B8267] bg-[#5B8267]/10"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  Mới nhất
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSortBy("amount");
                    setIsSortOpen(false);
                  }}
                  className={`w-full text-left px-3.5 py-2 text-xs transition-colors ${
                    sortBy === "amount"
                      ? "font-semibold text-[#5B8267] bg-[#5B8267]/10"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  Giá trị cao nhất
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Table Content */}
      <div className="overflow-x-auto -mx-5 sm:-mx-6">
        <table className="w-full text-left border-collapse min-w-[760px]">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              <th className="py-3 px-6 w-10">
                <input
                  type="checkbox"
                  checked={selectedIds.length > 0 && selectedIds.length === filteredOrders.length}
                  onChange={toggleSelectAll}
                  className="rounded border-slate-300 text-[#5B8267] focus:ring-[#5B8267] w-4 h-4 cursor-pointer"
                />
              </th>
              <th className="py-3 px-4">Gói học</th>
              <th className="py-3 px-4">Mã đơn</th>
              <th className="py-3 px-4">Ngày</th>
              <th className="py-3 px-4">Học viên</th>
              <th className="py-3 px-4">Chu kỳ</th>
              <th className="py-3 px-4">Trạng thái</th>
              <th className="py-3 px-4 text-center">SL</th>
              <th className="py-3 px-6 text-right">Tổng tiền</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
            {filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 text-center text-slate-400">
                  Không tìm thấy đơn hàng nào phù hợp với từ khóa.
                </td>
              </tr>
            ) : (
              filteredOrders.map((order) => {
                const isChecked = selectedIds.includes(order.id);
                return (
                  <tr
                    key={order.id}
                    className={`transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40 ${
                      isChecked ? "bg-[#5B8267]/5" : ""
                    }`}
                  >
                    <td className="py-4 px-6">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleSelectOne(order.id)}
                        className="rounded border-slate-300 text-[#5B8267] focus:ring-[#5B8267] w-4 h-4 cursor-pointer"
                      />
                    </td>

                    {/* Plan / Product Info */}
                    <td className="py-4 px-4 font-semibold text-slate-900 dark:text-white">
                      <div className="flex items-center gap-2">
                        <span>{order.planName}</span>
                        {order.planBadge && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/10 text-[#5B8267] dark:bg-emerald-950/40 dark:text-emerald-400">
                            {order.planBadge}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Order ID */}
                    <td className="py-4 px-4 font-mono text-slate-500 dark:text-slate-400 text-[11px]">
                      {order.orderNumber}
                    </td>

                    {/* Date */}
                    <td className="py-4 px-4 text-slate-500 dark:text-slate-400">
                      {order.createdAt}
                    </td>

                    {/* Customer */}
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2.5">
                        {order.customerAvatar ? (
                          <img
                            src={order.customerAvatar}
                            alt={order.customerName}
                            className="w-7 h-7 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                          />
                        ) : (
                          <div className="w-7 h-7 rounded-full bg-[#5B8267]/20 text-[#5B8267] flex items-center justify-center font-bold text-[10px]">
                            {order.customerName.charAt(0)}
                          </div>
                        )}
                        <div>
                          <div className="font-medium text-slate-800 dark:text-slate-200">
                            {order.customerName}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {order.customerEmail}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Billing Cycle / Category */}
                    <td className="py-4 px-4 text-slate-600 dark:text-slate-300">
                      {order.billingCycleLabel}
                    </td>

                    {/* Status */}
                    <td className="py-4 px-4">
                      {renderStatusBadge(order.status)}
                    </td>

                    {/* Items */}
                    <td className="py-4 px-4 text-center text-slate-500 dark:text-slate-400">
                      {order.itemsCount}
                    </td>

                    {/* Total Amount */}
                    <td className="py-4 px-6 text-right font-bold text-slate-900 dark:text-white">
                      {order.formattedAmount}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

