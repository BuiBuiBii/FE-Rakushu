"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Crown } from "lucide-react";
import { cn } from "@/lib/utils";
import { subscriptionApi } from "@/api";
import { SubscriptionItem } from "@/types/subscription-api";

interface SidebarVipCardProps {
  isCollapsed: boolean;
  onUpgrade?: () => void;
}

export function isPaidVipSubscription(sub: SubscriptionItem | null): boolean {
  if (!sub) return false;

  const status = (sub.status || "").toLowerCase();
  // Chỉ tính khi gói đang kích hoạt (Active)
  if (status !== "active") return false;

  // Kiểm tra thời hạn kết thúc (nếu có endAt)
  if (sub.endAt) {
    const end = new Date(sub.endAt).getTime();
    if (!isNaN(end) && end < Date.now()) {
      return false; // Đã hết hạn -> trở lại gói miễn phí
    }
  }

  // Kiểm tra thông tin gói: nếu là gói miễn phí (price = 0 hoặc code FREE/HAJIME) thì không coi là VIP trả phí
  if (sub.plan) {
    const price = typeof sub.plan.price === "number" ? sub.plan.price : 0;
    const code = (sub.plan.code || "").toLowerCase();
    const name = (sub.plan.name || "").toLowerCase();
    const isFree =
      price === 0 ||
      code.includes("free") ||
      code.includes("hajime") ||
      name.includes("miễn phí");

    if (isFree) {
      return false;
    }
    return true;
  }

  return true;
}

export function SidebarVipCard({ isCollapsed, onUpgrade }: SidebarVipCardProps) {
  const [hasPaidPlan, setHasPaidPlan] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;

    const checkSubscriptionStatus = async () => {
      // 1. Kiểm tra nhanh qua cache localStorage để phản hồi tức thì
      const cached = localStorage.getItem("rakushu_has_active_vip");
      if (cached === "true") {
        if (isMounted) setHasPaidPlan(true);
      } else if (cached === "false") {
        if (isMounted) setHasPaidPlan(false);
      }

      // 2. Tra cứu dữ liệu thực từ backend API
      try {
        const sub = await subscriptionApi.getActiveSubscription();
        if (!isMounted) return;

        const isPaid = isPaidVipSubscription(sub);
        setHasPaidPlan(isPaid);
        localStorage.setItem("rakushu_has_active_vip", isPaid ? "true" : "false");
      } catch (err) {
        console.warn("Không thể tra cứu trạng thái VIP của người dùng:", err);
      }
    };

    checkSubscriptionStatus();

    // Lắng nghe sự kiện cập nhật gói cước (khi thanh toán thành công, đổi gói...)
    const handleSubUpdated = () => {
      checkSubscriptionStatus();
    };

    window.addEventListener("rakushu_subscription_updated", handleSubUpdated);
    window.addEventListener("storage", handleSubUpdated);

    return () => {
      isMounted = false;
      window.removeEventListener("rakushu_subscription_updated", handleSubUpdated);
      window.removeEventListener("storage", handleSubUpdated);
    };
  }, []);

  // Nếu người dùng đã mua gói VIP (đang có gói trả phí active) -> Ẩn hoàn toàn ô này đi
  // Khi nào dùng gói miễn phí (hết hạn hoặc chưa mua) -> Hiển thị lại bình thường
  if (hasPaidPlan) {
    return null;
  }

  return (
    <div className="mt-auto pt-3">
      <div
        className={cn(
          "rounded-2xl transition-all duration-300 ease-out relative overflow-hidden",
          !isCollapsed
            ? "p-3.5 bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/20 dark:bg-[#15202b] dark:border-slate-800/90 shadow-sm"
            : "p-0 bg-transparent border-transparent"
        )}
      >
        {/* Subtle background glow */}
        {!isCollapsed && (
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
        )}

        {/* Top: Crown Icon, Title, PRO Badge */}
        <div className="flex items-center min-w-0">
          <Link
            href="/subscription"
            onClick={onUpgrade}
            aria-label="Nâng cấp VIP"
            className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 flex items-center justify-center text-slate-950 shadow-md shadow-amber-500/25 hover:scale-105 active:scale-95 transition-transform shrink-0 cursor-pointer"
            title={isCollapsed ? "Rakushu VIP - Nâng cấp ngay" : undefined}
          >
            <Crown className="w-5 h-5 fill-slate-950 stroke-[2.2]" />
          </Link>

          {/* Title & PRO badge (mở rộng mượt mà, không rớt dòng) */}
          <div
            className={cn(
              "flex flex-col min-w-0 whitespace-nowrap overflow-hidden transition-all duration-300 ease-out",
              !isCollapsed
                ? "opacity-100 max-w-[170px] translate-x-0 ml-2.5 pointer-events-auto delay-75"
                : "opacity-0 max-w-0 -translate-x-2 ml-0 pointer-events-none"
            )}
          >
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                Rakushu VIP
              </span>
              <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-amber-500/20 text-amber-700 dark:text-[#E8A33D] border border-amber-500/30 uppercase leading-none shrink-0">
                PRO
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
              Học không giới hạn
            </span>
          </div>
        </div>

        {/* Body & Upgrade CTA Button - Trượt mở êm ru khi mở rộng */}
        <div
          className={cn(
            "overflow-hidden transition-all duration-300 ease-out",
            !isCollapsed
              ? "max-h-36 opacity-100 mt-2.5 delay-100"
              : "max-h-0 opacity-0 mt-0 pointer-events-none"
          )}
        >
          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
            Mở khóa phụ đề song ngữ, AI ngữ pháp và flashcards không giới hạn.
          </p>

          <Link
            href="/subscription"
            onClick={onUpgrade}
            className="w-full mt-3 py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm shadow-amber-500/25 active:scale-[0.98] transition-all"
          >
            <span>Nâng cấp ngay</span>
            <Crown className="w-3.5 h-3.5 fill-white" />
          </Link>
        </div>
      </div>
    </div>
  );
}

