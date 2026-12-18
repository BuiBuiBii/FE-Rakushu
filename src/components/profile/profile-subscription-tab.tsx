"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  AudioLines,
  Bot,
  Video,
  RotateCw,
  ChevronRight,
  X,
  Sparkles,
  Layers,
  XCircle,
  AlertTriangle,
  Loader2,
  Calendar,
  ChevronDown,
  CheckCircle2,
  Clock,
  Package,
  FileText,
  ShieldCheck,
} from "lucide-react";
import { subscriptionApi, paymentApi } from "@/api";
import { SubscriptionItem, SubscriptionUsageItem } from "@/types/subscription-api";
import { PaymentDetailResponse } from "@/types/payment";
import {
  PENDING_VNPAY_STORAGE_KEY,
  extractPaymentList,
  findAllPendingPayments,
  isPendingPaymentStatus,
} from "@/lib/payment-utils";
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
  const [pendingPayments, setPendingPayments] = useState<PaymentDetailResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedDayKey, setSelectedDayKey] = useState<string>("auto");
  const [isOlderDaysDropdownOpen, setIsOlderDaysDropdownOpen] = useState<boolean>(false);

  // Filter state
  const [subFilter, setSubFilter] = useState<string>("all");

  // Modal states
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const fetchSubscriptionData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [subResult, myPaymentsResult] = await Promise.allSettled([
        subscriptionApi.getMySubscriptions(),
        paymentApi.getMyPayments(),
      ]);

      const data = subResult.status === "fulfilled" ? subResult.value : null;
      const items = data?.items || [];

      if (items.length > 0) {
        setSubscriptions(items);
        let active = items.find(
          (s) => s.status?.toLowerCase() === "active"
        );
        if (active && (!active.subscriptionUsages || active.subscriptionUsages.length === 0)) {
          try {
            const detailed = await subscriptionApi.getSubscriptionById(active.id);
            if (detailed?.subscriptionUsages && detailed.subscriptionUsages.length > 0) {
              active = detailed;
            }
          } catch {
            // bỏ qua nếu không hỗ trợ
          }
        }
        setActiveSubscription(active || null);
      } else {
        setSubscriptions([]);
        setActiveSubscription(null);
      }

      // Tìm toàn bộ các giao dịch đang chờ thanh toán
      const myPayments =
        myPaymentsResult.status === "fulfilled"
          ? extractPaymentList(myPaymentsResult.value)
          : [];

      const allPending = [...findAllPendingPayments(myPayments)];
      const seenPendingIds = new Set(allPending.map((p) => p.id));

      if (items.length > 0) {
        items.forEach((s) => {
          if (
            s.payment?.id &&
            !seenPendingIds.has(s.payment.id) &&
            isPendingPaymentStatus(s.payment.status, s.payment.expiredAt)
          ) {
            seenPendingIds.add(s.payment.id);
            allPending.push({
              id: s.payment.id,
              plan: s.plan,
              planId: s.plan?.id,
              amount: s.payment.amount,
              currency: s.payment.currency,
              status: s.payment.status,
              expiredAt: s.payment.expiredAt,
              createdAt: s.payment.createdAt,
              updatedAt: s.payment.updatedAt,
            });
          }
        });
      }

      if (allPending.length === 0 && typeof window !== "undefined") {
        try {
          const savedRaw = sessionStorage.getItem(PENDING_VNPAY_STORAGE_KEY);
          if (savedRaw) {
            const saved = JSON.parse(savedRaw) as { paymentId?: string };
            if (saved?.paymentId) {
              const detail = await paymentApi.getPaymentById(saved.paymentId);
              if (detail && isPendingPaymentStatus(detail.status, detail.expiredAt)) {
                allPending.push(detail);
              } else {
                sessionStorage.removeItem(PENDING_VNPAY_STORAGE_KEY);
              }
            }
          }
        } catch {
          // Bỏ qua nếu không tra cứu được giao dịch lưu tạm
        }
      }

      setPendingPayments(allPending);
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

      if (typeof window !== "undefined") {
        localStorage.setItem("rakushu_has_active_vip", "false");
        window.dispatchEvent(new Event("rakushu_subscription_updated"));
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

  // Helper định dạng tiền tệ
  const formatMoney = (amount?: number, currency = "VND") => {
    if (amount === undefined || amount === null) return "0 ₫";
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: currency || "VND",
    }).format(amount);
  };

  // Helper định dạng ngày giờ
  const formatDateTime = (dateStr?: string) => {
    if (!dateStr) return "---";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "---";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  // Xác định trạng thái thực tế của gói đăng ký dựa trên trạng thái gói & thời hạn endAt
  const getSubscriptionDisplayStatus = (
    subStatus?: string,
    paymentStatus?: string,
    endAt?: string
  ): "active" | "completed" | "expired" | "canceled" | "pending" => {
    const sStatus = (subStatus || "").toLowerCase();
    const pStatus = (paymentStatus || "").toLowerCase();

    // 1. Nếu gói đã bị hủy (Cancelled / Canceled)
    if (
      sStatus === "canceled" ||
      sStatus === "cancelled" ||
      pStatus.includes("cancel") ||
      pStatus.includes("fail") ||
      pStatus.includes("error")
    ) {
      return "canceled";
    }

    // 2. Kiểm tra thời hạn kết thúc chu kỳ nếu có
    const now = Date.now();
    const isPastEnd = endAt ? new Date(endAt).getTime() < now : false;

    // 3. Nếu gói đã hết hạn
    if (sStatus === "expired" || isPastEnd) {
      return "expired";
    }

    // 4. Nếu gói đang hoạt động
    if (sStatus === "active") {
      return "active";
    }

    // 5. Nếu gói hoàn thành
    if (sStatus === "completed" || sStatus === "complete") {
      return "completed";
    }

    return (subStatus as any) || "pending";
  };

  // Render badge trạng thái gói thuê bao
  const renderStatusBadge = (status?: string, paymentStatus?: string, endAt?: string) => {
    const effective = getSubscriptionDisplayStatus(status, paymentStatus, endAt);
    if (effective === "active") {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-[#5B8267] dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800">
          <span className="w-1.5 h-1.5 rounded-full bg-[#5B8267] shrink-0" />
          <span>Đang hoạt động</span>
        </span>
      );
    }
    if (effective === "completed") {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200/60 dark:border-blue-900/40">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
          <span>Hoàn thành</span>
        </span>
      );
    }
    if (effective === "expired") {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
          <span>Hết hạn</span>
        </span>
      );
    }
    if (effective === "canceled") {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/60 dark:border-rose-900/40">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
          <span>Đã hủy</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
        <span>{status || "Chưa rõ"}</span>
      </span>
    );
  };

  // Render badge trạng thái thanh toán
  const renderPaymentStatusBadge = (status?: string) => {
    const s = (status || "").toLowerCase();
    if (
      s.includes("complet") ||
      s.includes("success") ||
      s === "paid" ||
      s === "active"
    ) {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>Thành công</span>
        </span>
      );
    }
    if (s === "pending" || s === "processing" || s === "inprocess") {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>Chờ thanh toán</span>
        </span>
      );
    }
    if (s.includes("cancel")) {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <XCircle className="w-3.5 h-3.5 shrink-0" />
          <span>Đã hủy</span>
        </span>
      );
    }
    if (s.includes("expire")) {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>Hết hạn</span>
        </span>
      );
    }
    if (s.includes("fail") || s.includes("error")) {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
          <XCircle className="w-3.5 h-3.5 shrink-0" />
          <span>Thất bại</span>
        </span>
      );
    }
    return (
      <span className="text-xs text-slate-500 font-medium">
        {status || "---"}
      </span>
    );
  };

  // Loại bỏ các bản ghi trùng với danh sách giao dịch đang chờ để không hiển thị lặp ở tab Tất cả
  const nonPendingSubscriptions = useMemo(() => {
    const pendingIds = new Set(pendingPayments.map((p) => p.id));
    return subscriptions.filter(
      (sub) => !(sub.payment?.id && pendingIds.has(sub.payment.id))
    );
  }, [subscriptions, pendingPayments]);

  // Thống kê số lượng gói theo trạng thái hiển thị
  const subStats = useMemo(() => {
    let active = 0;
    let canceled = 0;
    let expired = 0;
    nonPendingSubscriptions.forEach((sub) => {
      const effective = getSubscriptionDisplayStatus(sub.status, sub.payment?.status, sub.endAt);
      if (effective === "active") active++;
      else if (effective === "canceled") canceled++;
      else expired++;
    });
    return { active, canceled, expired };
  }, [nonPendingSubscriptions]);

  // Lọc danh sách gói theo subFilter
  const filteredSubscriptions = useMemo(() => {
    if (subFilter === "pending") return [];
    return nonPendingSubscriptions.filter((sub) => {
      if (subFilter === "all") return true;
      const effective = getSubscriptionDisplayStatus(sub.status, sub.payment?.status, sub.endAt);
      if (subFilter === "active") return effective === "active";
      if (subFilter === "canceled") return effective === "canceled";
      if (subFilter === "expired") return effective === "expired" || effective === "completed";
      return true;
    });
  }, [nonPendingSubscriptions, subFilter]);

  const showPendingInList = subFilter === "all" || subFilter === "pending";
  const visiblePendingPayments = showPendingInList ? pendingPayments : [];

  // Chuẩn hóa tên tính năng hiển thị cho đồng bộ (Tạo tài liệu shadowing / Tạo học liệu -> Tạo phân đoạn, Luyện tập shadowing -> Luyện nói)
  const formatFeatureDisplayName = (rawNameOrCode: string): string => {
    const raw = rawNameOrCode || "Tính năng";
    const s = raw.toUpperCase();
    if (
      s.includes("MATERIAL") ||
      s.includes("TẠO TÀI LIỆU") ||
      s.includes("HỌC LIỆU") ||
      s.includes("PHÂN ĐOẠN")
    ) {
      const replaced = raw
        .replace(/tạo\s+học\s+liệu/gi, "Tạo phân đoạn")
        .replace(/học\s+liệu/gi, "phân đoạn")
        .replace(/tài\s+liệu\s+shadowing/gi, "phân đoạn")
        .replace(/tài\s+liệu/gi, "phân đoạn")
        .replace(/shadowing/gi, "phân đoạn");
      return /phân đoạn/i.test(replaced) ? replaced : "Tạo phân đoạn";
    }
    if (s.includes("SHADOWING") || s.includes("PRONUNCIATION") || s.includes("TALK") || s.includes("LUYỆN TẬP")) {
      return raw
        .replace(/luyện\s*tập\s+shadowing/gi, "Luyện nói")
        .replace(/shadowing/gi, "Luyện nói");
    }
    return raw;
  };

  // Helper render icon tính năng theo loại
  const renderFeatureIcon = (nameOrCode: string, color: string) => {
    const s = (nameOrCode || "").toUpperCase();
    if (s.includes("VIDEO")) {
      return <Video className="w-4 h-4 shrink-0" style={{ color }} />;
    }
    if (s.includes("QUIZ") || s.includes("KIỂM TRA")) {
      return <Sparkles className="w-4 h-4 shrink-0" style={{ color }} />;
    }
    if (
      s.includes("MATERIAL") ||
      s.includes("TẠO TÀI LIỆU") ||
      s.includes("HỌC LIỆU") ||
      s.includes("PHÂN ĐOẠN")
    ) {
      return <FileText className="w-4 h-4 shrink-0" style={{ color }} />;
    }
    if (
      s.includes("CHARACTER") ||
      s.includes("SHADOWING") ||
      s.includes("PRONUNCIATION") ||
      s.includes("TALK") ||
      s.includes("LUYỆN NÓI")
    ) {
      return <AudioLines className="w-4 h-4 shrink-0" style={{ color }} />;
    }
    return <Bot className="w-4 h-4 shrink-0" style={{ color }} />;
  };

  // Helper lấy màu đồng bộ theo tính năng
  const getFeatureColor = (nameOrCode: string, index: number) => {
    const s = (nameOrCode || "").toUpperCase();
    if (s.includes("VIDEO")) return "#E8A33D";
    if (s.includes("QUIZ") || s.includes("KIỂM TRA")) return "#2E90D9";
    if (s.includes("CHAT") || s.includes("AI")) return "#5B8267";
    if (
      s.includes("MATERIAL") ||
      s.includes("TẠO TÀI LIỆU") ||
      s.includes("HỌC LIỆU") ||
      s.includes("PHÂN ĐOẠN")
    ) {
      return "#8E44AD";
    }
    if (
      s.includes("CHARACTER") ||
      s.includes("SHADOWING") ||
      s.includes("PRONUNCIATION") ||
      s.includes("TALK") ||
      s.includes("LUYỆN NÓI")
    ) {
      return "#10B981";
    }
    return BRAND_COLORS[index % BRAND_COLORS.length];
  };

  const formatYMD = (d: Date): string => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  // Chia và nhóm các usages theo ngày (đảm bảo mỗi ngày chỉ có tối đa 1 bản ghi cho mỗi feature, tách các bản ghi trùng ra ngày khác)
  const dayGroups = useMemo(() => {
    if (!usages || usages.length === 0) return [];

    // 1. Nhóm các usages theo feature
    const featureMap = new Map<string, SubscriptionUsageItem[]>();
    usages.forEach((u) => {
      const featKey = (
        u.feature?.code ||
        u.feature?.name ||
        u.feature?.id ||
        "FEATURE"
      ).toUpperCase();
      const list = featureMap.get(featKey) || [];
      list.push(u);
      featureMap.set(featKey, list);
    });

    // 2. Sắp xếp các bản ghi trong từng feature:
    // - Bản ghi active / hôm nay (chưa hết hạn, hoặc usedValue === 0) xếp trước (index 0)
    // - Các bản ghi đã qua / đã dùng xếp sau (index 1, 2, ...)
    featureMap.forEach((items) => {
      items.sort((a, b) => {
        // a) isExpired: unexpired lên trước
        if (a.isExpired !== b.isExpired) {
          return a.isExpired ? 1 : -1;
        }

        // b) Date: mới nhất lên trước
        const dateA = new Date(
          a.periodEnd || a.periodStart || a.updatedAt || a.createdAt || 0
        ).getTime();
        const dateB = new Date(
          b.periodEnd || b.periodStart || b.updatedAt || b.createdAt || 0
        ).getTime();
        if (dateA !== dateB) {
          return dateB - dateA;
        }

        // c) Nếu cùng ngày: bản ghi chưa dùng / reset quota (hôm nay) lên trước
        if ((a.usedValue === 0) !== (b.usedValue === 0)) {
          return a.usedValue === 0 ? -1 : 1;
        }

        return 0;
      });
    });

    // 3. Xác định số lượng ngày tối đa (dựa trên số lượng bản ghi của feature có nhiều bản ghi nhất)
    let maxDays = 1;
    featureMap.forEach((items) => {
      if (items.length > maxDays) {
        maxDays = items.length;
      }
    });

    // 4. Phân bổ các bản ghi vào từng bucket ngày (mỗi ngày có tối đa 1 bản ghi của mỗi feature)
    const buckets: SubscriptionUsageItem[][] = Array.from(
      { length: maxDays },
      () => []
    );

    featureMap.forEach((items) => {
      items.forEach((item, idx) => {
        if (buckets[idx]) {
          buckets[idx].push(item);
        } else {
          buckets[buckets.length - 1].push(item);
        }
      });
    });

    // 5. Gán ngày cho từng bucket:
    // Bucket 0: Nếu có nhiều hơn 1 ngày -> Gán là Hôm nay (today)
    // Bucket 1..n: Gán theo date từ API (periodStart / createdAt / periodEnd), nếu trùng ngày với bucket trước thì lùi ngày
    const now = new Date();
    const todayStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    ).getTime();
    const todayKey = formatYMD(now);

    const subStartDate = activeSubscription?.startAt
      ? new Date(activeSubscription.startAt)
      : null;
    const subStartDayTime =
      subStartDate && !isNaN(subStartDate.getTime())
        ? new Date(
            subStartDate.getFullYear(),
            subStartDate.getMonth(),
            subStartDate.getDate()
          ).getTime()
        : null;

    const daysOfWeek = [
      "Chủ nhật",
      "Thứ Hai",
      "Thứ Ba",
      "Thứ Tư",
      "Thứ Năm",
      "Thứ Sáu",
      "Thứ Bảy",
    ];

    const resultDays: Array<{
      dateKey: string;
      dateLabel: string;
      shortDateLabel: string;
      relativeLabel: string;
      isToday: boolean;
      isYesterday: boolean;
      isPast: boolean;
      items: SubscriptionUsageItem[];
      totalUsed: number;
      totalMax: number;
    }> = [];

    const usedDateKeys = new Set<string>();

    buckets.forEach((bucketItems, bIdx) => {
      if (bucketItems.length === 0) return;

      let targetDate: Date;

      if (bIdx === 0 && maxDays > 1) {
        // Bucket 0 là ngày hiện tại (Hôm nay)
        targetDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      } else {
        // Lấy ngày từ API của item trong bucket
        const firstItem = bucketItems[0];
        const rawDate =
          firstItem.periodStart || firstItem.createdAt || firstItem.periodEnd;
        let d = rawDate ? new Date(rawDate) : null;
        if (!d || isNaN(d.getTime())) {
          d = new Date(todayStart - bIdx * 86400000);
        } else {
          d = new Date(d.getFullYear(), d.getMonth(), d.getDate());
        }

        // Không hiển thị ngày sớm hơn ngày bắt đầu chu kỳ gói
        if (bIdx === 0 && subStartDayTime !== null && d.getTime() < subStartDayTime) {
          d = new Date(subStartDayTime);
        }

        // Chỉ lùi ngày khi bucket cũ (bIdx > 0) trùng với Hôm nay hoặc trùng key đã dùng
        let key = formatYMD(d);
        if ((bIdx > 0 && key === todayKey) || usedDateKeys.has(key)) {
          let fallbackTime =
            bIdx > 0 && key === todayKey
              ? todayStart - bIdx * 86400000
              : d.getTime() - 86400000;
          d = new Date(fallbackTime);
          key = formatYMD(d);
          while (usedDateKeys.has(key) || (bIdx > 0 && key === todayKey)) {
            fallbackTime -= 86400000;
            d = new Date(fallbackTime);
            key = formatYMD(d);
          }
        }

        targetDate = d;
      }

      const year = targetDate.getFullYear();
      const month = targetDate.getMonth() + 1;
      const day = targetDate.getDate();
      const dateKey = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      usedDateKeys.add(dateKey);

      const dateTime = targetDate.getTime();
      const isToday = dateTime === todayStart;
      const isYesterday = dateTime === todayStart - 86400000;
      const isPast = dateTime < todayStart;

      const dayName = daysOfWeek[targetDate.getDay()];
      const formatted = `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year}`;
      const shortFormatted = `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}`;

      const relativeLabel = isToday ? "Hôm nay" : isYesterday ? "Hôm qua" : "";

      resultDays.push({
        dateKey,
        dateLabel: `${dayName}, ${formatted}`,
        shortDateLabel: `${dayName}, ${shortFormatted}`,
        relativeLabel,
        isToday,
        isYesterday,
        isPast,
        items: bucketItems,
        totalUsed: bucketItems.reduce((sum, i) => sum + (i.usedValue || 0), 0),
        totalMax: bucketItems.reduce((sum, i) => sum + (i.maxValue || 0), 0),
      });
    });

    // Sắp xếp ngày mới nhất lên đầu
    resultDays.sort((a, b) => b.dateKey.localeCompare(a.dateKey));

    return resultDays;
  }, [usages, activeSubscription?.startAt]);

  // Xác định ngày đang được chọn hiển thị
  const effectiveSelectedDay = useMemo(() => {
    if (selectedDayKey === "all") return "all";
    if (selectedDayKey !== "auto" && dayGroups.some((g) => g.dateKey === selectedDayKey)) {
      return selectedDayKey;
    }
    // Mặc định chọn hôm nay nếu có, hoặc ngày đầu tiên (mới nhất)
    const todayGroup = dayGroups.find((g) => g.isToday);
    if (todayGroup) return todayGroup.dateKey;
    return dayGroups[0]?.dateKey || "all";
  }, [selectedDayKey, dayGroups]);

  const currentDayGroup = useMemo(() => {
    if (effectiveSelectedDay === "all") return null;
    return dayGroups.find((g) => g.dateKey === effectiveSelectedDay) || dayGroups[0] || null;
  }, [effectiveSelectedDay, dayGroups]);

  // Gom các ngày: giữ tối đa 2 ngày gần nhất (Hôm nay, Hôm qua), các ngày cũ hơn gom vào dropdown
  const { primaryDays, olderDays } = useMemo(() => {
    return {
      primaryDays: dayGroups.slice(0, 2),
      olderDays: dayGroups.slice(2),
    };
  }, [dayGroups]);

  const selectedOlderGroup = useMemo(() => {
    if (selectedDayKey === "all" || olderDays.length === 0) return null;
    return olderDays.find((g) => g.dateKey === effectiveSelectedDay) || null;
  }, [selectedDayKey, olderDays, effectiveSelectedDay]);

  return (
    <div className="w-full space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300 font-sans">
      {/* 1. Header Title & Nút Đăng ký gói mới */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl sm:text-3xl font-black text-[#2D3436] dark:text-white tracking-tight">
            AI &amp; Gói đăng ký
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Gói học, hạn mức AI và thông tin thanh toán của bạn.
          </p>
        </div>

        {activeSubscription && (
          <div className="flex items-center gap-2 self-start sm:self-auto">
            {activeSubscription.status?.toLowerCase() === "active" && (
              <button
                type="button"
                onClick={() => setShowCancelModal(true)}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-semibold transition-all shadow-2xs cursor-pointer active:scale-95"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Hủy gói hiện tại</span>
              </button>
            )}
            <Link
              href="/subscription"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/60 dark:hover:border-[#5B8267]/60 bg-white dark:bg-slate-800 text-xs font-semibold text-[#2D3436] dark:text-slate-200 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-all shadow-2xs group"
            >
              <span>Đăng ký gói mới</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#5B8267] group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        )}
      </div>

      {isLoading ? (
        /* Loading Skeleton */
        <div className="space-y-6 animate-pulse">
          <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-7 shadow-xs">
            <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-6">
              <div className="space-y-2">
                <div className="h-3.5 w-20 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-7 w-36 bg-slate-200 dark:bg-slate-800 rounded-lg" />
              </div>
              <div className="space-y-2 md:text-center">
                <div className="h-3.5 w-24 bg-slate-200 dark:bg-slate-800 rounded md:mx-auto" />
                <div className="h-7 w-28 bg-slate-200 dark:bg-slate-800 rounded-lg md:mx-auto" />
              </div>
              <div className="space-y-2 md:text-right">
                <div className="h-3.5 w-24 bg-slate-200 dark:bg-slate-800 rounded md:ml-auto" />
                <div className="h-7 w-28 bg-slate-200 dark:bg-slate-800 rounded-lg md:ml-auto" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-7 shadow-xs space-y-4">
            <div className="h-5 w-32 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="space-y-3">
              {[1, 2, 3].map((k) => (
                <div key={k} className="h-10 w-full bg-slate-100 dark:bg-[#0e161e]/60 rounded-xl" />
              ))}
            </div>
          </div>
        </div>
      ) : nonPendingSubscriptions.length > 0 || pendingPayments.length > 0 ? (
        <>
          {activeSubscription ? (
            <>
              {/* 2. CARD 1: Gói hiện tại - Gộp chung 1 dòng: Gói (trái) - Giá (giữa) - Hạn sử dụng (phải) */}
              <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-7 shadow-xs">
                <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-6">
                  {/* Cột 1 (Trái): Tên gói + Trạng thái */}
                  <div>
                    <div className="text-xs text-slate-400 dark:text-slate-500 mb-1 font-normal">
                      Gói hiện tại
                    </div>
                    <div className="flex items-center gap-2.5 flex-wrap">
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
                        ? "bg-[#f3f7f4] dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border-[#c7dccd] dark:border-[#7da78c]/50"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700"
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

              {/* Cột 2 (Giữa): Giá gói đăng ký */}
              <div className="md:text-center">
                <span className="text-xs text-slate-400 dark:text-slate-500 block">
                  Giá gói đăng ký
                </span>
                <div className="flex items-baseline md:justify-center gap-1 mt-1">
                  <span className="text-2xl sm:text-3xl font-bold text-[#2D3436] dark:text-white">
                    {formattedPrice}
                  </span>
                  <span className="text-slate-400 font-normal text-xs">{cycleText}</span>
                </div>
              </div>

              {/* Cột 3 (Phải): Hạn sử dụng chu kỳ */}
              <div className="md:text-right">
                <span className="text-xs text-slate-400 dark:text-slate-500 block">
                  Hạn sử dụng chu kỳ
                </span>
                <div className="text-2xl sm:text-3xl font-bold text-[#2D3436] dark:text-white mt-1">
                  {formattedEndDate}
                </div>
              </div>
            </div>
          </div>

          {/* 3. CARD 2: Hạn mức AI & Tính năng */}
          <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-7 shadow-xs space-y-6">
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

            {/* 1. Thanh chọn ngày (Day Selector Navigation) */}
            {dayGroups.length > 0 && (
              <div className="space-y-2.5 pb-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span>Hạn mức theo từng ngày:</span>
                  </span>
                  {dayGroups.length > 1 && (
                    <span className="text-[11px] text-slate-400">
                      {dayGroups.length} ngày được ghi nhận
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 relative">
                  {primaryDays.map((group) => {
                    const isSelected = effectiveSelectedDay === group.dateKey;
                    return (
                      <button
                        key={group.dateKey}
                        type="button"
                        onClick={() => {
                          setSelectedDayKey(group.dateKey);
                          setIsOlderDaysDropdownOpen(false);
                        }}
                        className={cn(
                          "px-3.5 py-1.5 rounded-xl text-xs whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5",
                          isSelected
                            ? "bg-[#5B8267] text-white shadow-xs font-semibold"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 font-medium"
                        )}
                      >
                        <span
                          className={cn(
                            "w-1.5 h-1.5 rounded-full shrink-0",
                            isSelected
                              ? "bg-white"
                              : group.isToday
                                ? "bg-[#5B8267]"
                                : "bg-slate-400"
                          )}
                        />
                        <span>{group.shortDateLabel}</span>
                        {group.relativeLabel && (
                          <span
                            className={cn(
                              "text-[10px] px-1.5 py-0.2 rounded-md font-semibold",
                              isSelected
                                ? "bg-white/20 text-white"
                                : group.isToday
                                  ? "bg-[#e2ede5] text-[#5B8267] dark:bg-[#5B8267]/30 dark:text-[#b5dec0]"
                                  : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                            )}
                          >
                            {group.relativeLabel}
                          </span>
                        )}
                      </button>
                    );
                  })}

                  {/* Dropdown gom các ngày trước đó */}
                  {olderDays.length > 0 && (
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setIsOlderDaysDropdownOpen((prev) => !prev)}
                        className={cn(
                          "px-3.5 py-1.5 rounded-xl text-xs whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 font-medium",
                          selectedOlderGroup
                            ? "bg-[#5B8267] text-white shadow-xs font-semibold"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                        )}
                      >
                        <Calendar
                          className={cn(
                            "w-3.5 h-3.5 shrink-0",
                            selectedOlderGroup ? "text-white" : "text-slate-400"
                          )}
                        />
                        <span>
                          {selectedOlderGroup
                            ? selectedOlderGroup.shortDateLabel
                            : `Ngày trước đó (${olderDays.length})`}
                        </span>
                        <ChevronDown
                          className={cn(
                            "w-3.5 h-3.5 shrink-0 transition-transform duration-200",
                            isOlderDaysDropdownOpen && "rotate-180",
                            selectedOlderGroup ? "text-white" : "text-slate-400"
                          )}
                        />
                      </button>

                      {isOlderDaysDropdownOpen && (
                        <>
                          <div
                            className="fixed inset-0 z-40"
                            onClick={() => setIsOlderDaysDropdownOpen(false)}
                          />
                          <div className="absolute left-0 mt-1.5 w-60 max-h-64 overflow-y-auto bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl z-50 p-1.5 space-y-1">
                            <div className="px-2.5 py-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                              <span>Lịch sử các ngày trước</span>
                              <span>{olderDays.length} ngày</span>
                            </div>
                            <div className="pt-1 space-y-0.5">
                              {olderDays.map((group) => {
                                const isSelected = effectiveSelectedDay === group.dateKey;
                                return (
                                  <button
                                    key={group.dateKey}
                                    type="button"
                                    onClick={() => {
                                      setSelectedDayKey(group.dateKey);
                                      setIsOlderDaysDropdownOpen(false);
                                    }}
                                    className={cn(
                                      "w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors flex items-center justify-between cursor-pointer",
                                      isSelected
                                        ? "bg-[#5B8267]/10 text-[#5B8267] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] font-semibold"
                                        : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                                    )}
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span
                                        className={cn(
                                          "w-1.5 h-1.5 rounded-full shrink-0",
                                          isSelected
                                            ? "bg-[#5B8267]"
                                            : "bg-slate-300 dark:bg-slate-600"
                                        )}
                                      />
                                      <span className="truncate">
                                        {group.shortDateLabel}
                                      </span>
                                    </div>
                                    <span className="text-[10px] text-slate-400 shrink-0 ml-2">
                                      {group.totalUsed} lượt
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 2. Hiển thị bảng hạn mức theo ngày */}
            {dayGroups.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                Chưa ghi nhận hạn mức sử dụng nào cho gói này.
              </div>
            ) : selectedDayKey === "all" ? (
              /* Hiển thị tất cả các ngày, mỗi ngày là một khối riêng */
              <div className="space-y-6 divide-y divide-slate-100 dark:divide-slate-800">
                {dayGroups.map((group, gIdx) => (
                  <div key={group.dateKey} className={cn("space-y-3", gIdx > 0 && "pt-6")}>
                    <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-xl bg-slate-50/80 dark:bg-[#0e161e]/60 border border-slate-100 dark:border-slate-800 text-xs">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-[#5B8267]" />
                        <span className="font-bold text-[#2D3436] dark:text-white">
                          {group.dateLabel}
                        </span>
                        {group.isToday ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#e2ede5] text-[#5B8267] dark:bg-[#5B8267]/30 dark:text-[#b5dec0]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#5B8267]" />
                            <span>Hôm nay (Đang áp dụng)</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                            <span>Đã kết thúc chu kỳ ngày</span>
                          </span>
                        )}
                      </div>

                      <div className="text-slate-500 dark:text-slate-400 text-xs">
                        Tổng dùng:{" "}
                        <strong className="text-slate-800 dark:text-white font-bold">
                          {group.totalUsed}
                        </strong>{" "}
                        lượt
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <div className="min-w-[620px]">
                        <div className="grid grid-cols-12 gap-4 pb-3 border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                          <div className="col-span-5 sm:col-span-4">Tính năng</div>
                          <div className="col-span-3 text-right">Đã dùng / Hạn mức</div>
                          <div className="col-span-2 sm:col-span-3">Mức sử dụng</div>
                          <div className="col-span-2 text-right">Còn lại</div>
                        </div>

                        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                          {group.items.map((item, idx) => {
                            const rawFeatName = item.feature?.name || item.feature?.code || "Tính năng";
                            const featName = formatFeatureDisplayName(rawFeatName);
                            const color = getFeatureColor(rawFeatName, idx);
                            const maxVal = item.maxValue || 0;
                            const usedVal = item.usedValue || 0;
                            const remaining = Math.max(0, maxVal - usedVal);
                            const percentage =
                              maxVal > 0 ? Math.min(100, Math.round((usedVal / maxVal) * 100)) : 0;

                            return (
                              <div
                                key={item.id || `${group.dateKey}-${idx}`}
                                className="grid grid-cols-12 gap-4 py-3.5 items-center text-xs"
                              >
                                <div className="col-span-5 sm:col-span-4 flex items-center gap-2.5">
                                  {renderFeatureIcon(featName, color)}
                                  <span className="font-bold text-[#2D3436] dark:text-slate-100">
                                    {featName}
                                  </span>
                                </div>
                                <div className="col-span-3 text-right font-medium text-slate-500 dark:text-slate-400">
                                  <strong className="text-[#2D3436] dark:text-white font-bold">
                                    {usedVal}
                                  </strong>{" "}
                                  / {maxVal > 0 ? maxVal : "Không giới hạn"}
                                </div>
                                <div className="col-span-2 sm:col-span-3 flex items-center">
                                  <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                    <div
                                      className="h-full rounded-full transition-all duration-700"
                                      style={{
                                        backgroundColor: color,
                                        width: `${percentage}%`,
                                      }}
                                    />
                                  </div>
                                </div>
                                <div className="col-span-2 text-right font-medium text-slate-500 dark:text-slate-400">
                                  {maxVal > 0 ? `Còn ${remaining}` : "Không giới hạn"}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : currentDayGroup ? (
              /* Hiển thị một ngày được chọn cụ thể (Mặc định là Hôm nay) */
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50/90 dark:bg-[#0e161e]/60 border border-slate-100 dark:border-slate-800 text-xs">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <Calendar className="w-4 h-4 text-[#5B8267]" />
                    <span className="font-bold text-[#2D3436] dark:text-white text-sm">
                      {currentDayGroup.dateLabel}
                    </span>
                    {currentDayGroup.isToday ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#f3f7f4] dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-[#c7dccd] dark:border-[#7da78c]/50">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#5B8267]" />
                        <span>Hôm nay (Đang áp dụng)</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                        <span>Đã kết thúc chu kỳ ngày</span>
                      </span>
                    )}
                  </div>

                  <div className="text-slate-500 dark:text-slate-400 text-xs font-medium">
                    Tổng sử dụng trong ngày:{" "}
                    <strong className="text-[#2D3436] dark:text-white font-bold">
                      {currentDayGroup.totalUsed}
                    </strong>{" "}
                    lượt
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <div className="min-w-[620px]">
                    <div className="grid grid-cols-12 gap-4 pb-3 border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                      <div className="col-span-5 sm:col-span-4">Tính năng</div>
                      <div className="col-span-3 text-right">Đã dùng / Hạn mức</div>
                      <div className="col-span-2 sm:col-span-3">Mức sử dụng</div>
                      <div className="col-span-2 text-right">Còn lại</div>
                    </div>

                    <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {currentDayGroup.items.map((item, idx) => {
                        const rawFeatName = item.feature?.name || item.feature?.code || "Tính năng";
                        const featName = formatFeatureDisplayName(rawFeatName);
                        const color = getFeatureColor(rawFeatName, idx);
                        const maxVal = item.maxValue || 0;
                        const usedVal = item.usedValue || 0;
                        const remaining = Math.max(0, maxVal - usedVal);
                        const percentage =
                          maxVal > 0 ? Math.min(100, Math.round((usedVal / maxVal) * 100)) : 0;

                        return (
                          <div
                            key={item.id || `${currentDayGroup.dateKey}-${idx}`}
                            className="grid grid-cols-12 gap-4 py-3.5 items-center text-xs"
                          >
                            <div className="col-span-5 sm:col-span-4 flex items-center gap-2.5">
                              {renderFeatureIcon(featName, color)}
                              <span className="font-bold text-[#2D3436] dark:text-slate-100">
                                {featName}
                              </span>
                            </div>

                            <div className="col-span-3 text-right font-medium text-slate-500 dark:text-slate-400">
                              <strong className="text-[#2D3436] dark:text-white font-bold">
                                {usedVal}
                              </strong>{" "}
                              / {maxVal > 0 ? maxVal : "Không giới hạn"}
                            </div>

                            <div className="col-span-2 sm:col-span-3 flex items-center">
                              <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all duration-700"
                                  style={{
                                    backgroundColor: color,
                                    width: `${percentage}%`,
                                  }}
                                />
                              </div>
                            </div>

                            <div className="col-span-2 text-right font-medium text-slate-500 dark:text-slate-400">
                              {maxVal > 0 ? `Còn ${remaining}` : "Không giới hạn"}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {/* Footer info note */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-400 leading-relaxed space-y-0.5">
              <p>Hạn mức tính năng được đồng bộ tự động theo thời gian thực.</p>
              <p>Khi hết hạn mức, bạn vẫn có thể xem video và tra cứu từ điển bình thường.</p>
            </div>
          </div>
            </>
          ) : (
            /* Thông báo khi không có gói nào đang active (đã hủy) */
            <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-7 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-base sm:text-lg font-bold text-[#2D3436] dark:text-white">
                  Hiện tại bạn không có gói học tập nào đang hoạt động
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Gói học trước đó đã được hủy hoặc hết hạn. Bạn có thể chọn đăng ký gói học mới bất cứ lúc nào.
                </p>
              </div>
              <Link
                href="/subscription"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#486b53] text-white text-xs font-bold shadow-xs transition-all self-start sm:self-auto shrink-0 cursor-pointer active:scale-95"
              >
                <span>Đăng ký gói mới</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          )}

          {/* 4. CARD 3: DANH SÁCH CÁC GÓI ĐÃ MUA & THÔNG TIN PAYMENT */}
          <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-7 shadow-xs space-y-5">
            {/* Card 3 Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <Package className="w-5 h-5 text-[#5B8267]" />
                  <h3 className="text-base sm:text-lg font-bold text-[#2D3436] dark:text-white">
                    Các gói đăng ký đã mua
                  </h3>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {nonPendingSubscriptions.length} gói
                  </span>
                </div>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                  Xem tất cả gói học bạn đã mua, trạng thái sử dụng và các giao dịch đang chờ thanh toán.
                </p>
              </div>
            </div>

            {/* Filter Tabs */}
            {(nonPendingSubscriptions.length > 1 || pendingPayments.length > 0) && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                {[
                  {
                    id: "all",
                    label: `Tất cả (${nonPendingSubscriptions.length + pendingPayments.length})`,
                  },
                  {
                    id: "active",
                    label: `Đang hoạt động (${subStats.active})`,
                  },
                  {
                    id: "pending",
                    label: `Đang chờ giao dịch (${pendingPayments.length})`,
                  },
                  {
                    id: "canceled",
                    label: `Đã hủy (${subStats.canceled})`,
                  },
                  {
                    id: "expired",
                    label: `Hết hạn (${subStats.expired})`,
                  },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSubFilter(tab.id)}
                    className={cn(
                      "px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition-all cursor-pointer",
                      subFilter === tab.id
                        ? "bg-[#5B8267] text-white shadow-xs font-semibold"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}

            {/* Danh sách các gói đăng ký & giao dịch đang chờ */}
            <div className="space-y-3.5">
              {visiblePendingPayments.length === 0 && filteredSubscriptions.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                  {subFilter === "pending"
                    ? "Hiện không có giao dịch nào đang chờ thanh toán."
                    : "Không tìm thấy gói đăng ký nào phù hợp với bộ lọc đã chọn."}
                </div>
              ) : (
                <>
                  {visiblePendingPayments.map((pending, idx) => {
                    const pendingPlan = pending.plan;
                    const pendingPrice = pending.amount ?? pendingPlan?.price ?? 0;
                    const pendingCurrency = pending.currency ?? pendingPlan?.currency ?? "VND";

                    return (
                      <div
                        key={`pending-${pending.id || idx}`}
                        className="rounded-2xl border border-amber-200/90 dark:border-amber-800/50 bg-amber-50/40 dark:bg-amber-950/15 transition-all overflow-hidden"
                      >
                        <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                          {/* Cột 1: Thông tin giao dịch đang chờ */}
                          <div className="space-y-1.5 min-w-[220px]">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <h4 className="text-base font-bold text-[#2D3436] dark:text-white">
                                {pendingPlan?.name || pendingPlan?.code || "Gói học viên"}
                                {pendingPlan?.japaneseName && (
                                  <span className="text-xs font-normal text-slate-400 ml-1.5 font-japanese">
                                    ({pendingPlan.japaneseName})
                                  </span>
                                )}
                              </h4>
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                                <span>Đang chờ giao dịch</span>
                              </span>
                            </div>

                            <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                              {pendingPlan?.billingCycle && (
                                <>
                                  <span>
                                    Chu kỳ:{" "}
                                    <strong className="text-slate-700 dark:text-slate-200 font-medium">
                                      {pendingPlan.billingCycle === "Monthly"
                                        ? "Hàng tháng"
                                        : pendingPlan.billingCycle === "Weekly"
                                          ? "Hàng tuần"
                                          : pendingPlan.billingCycle}
                                    </strong>
                                  </span>
                                  <span>•</span>
                                </>
                              )}
                              <span>Tạo lúc: {formatDateTime(pending.createdAt)}</span>
                              {pending.expiredAt && (
                                <>
                                  <span>•</span>
                                  <span>Hết hạn: {formatDateTime(pending.expiredAt)}</span>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Cột 2: Số tiền & trạng thái */}
                          <div className="flex items-center gap-4 text-xs">
                            <div className="bg-white dark:bg-[#0e161e]/80 px-3.5 py-2 rounded-xl border border-amber-200/70 dark:border-slate-700/60 space-y-0.5 min-w-[130px]">
                              <span className="text-[11px] text-slate-400 block">
                                Số tiền thanh toán
                              </span>
                              <span className="text-sm font-bold text-[#2D3436] dark:text-white">
                                {formatMoney(pendingPrice, pendingCurrency)}
                              </span>
                            </div>

                            <div className="hidden sm:block space-y-1">
                              <span className="text-[11px] text-slate-400 block">
                                Trạng thái thanh toán
                              </span>
                              {renderPaymentStatusBadge(pending.status)}
                            </div>
                          </div>

                          {/* Cột 3: Nút Quay về giao dịch riêng cho từng giao dịch đang chờ */}
                          <div className="flex items-center self-start md:self-center shrink-0">
                            <Link
                              href={`/profile/payments/${pending.id}`}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-xs transition-all cursor-pointer active:scale-95"
                            >
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              <span>Quay về giao dịch</span>
                              <ChevronRight className="w-4 h-4 shrink-0" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {filteredSubscriptions.map((sub, index) => {
                  const subPlan = sub.plan;
                  const price = sub.payment?.amount ?? subPlan?.price;
                  const currency = sub.payment?.currency ?? subPlan?.currency ?? "VND";
                  const detailUrl = `/profile/payments/${sub.payment?.id || sub.id}`;

                  return (
                    <Link
                      key={sub.id || index}
                      href={detailUrl}
                      className="group block rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0e161e]/60 hover:border-[#5B8267]/60 dark:hover:border-[#5B8267]/60 hover:shadow-md transition-all overflow-hidden cursor-pointer"
                    >
                      <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        {/* Cột 1: Thông tin gói & trạng thái */}
                        <div className="space-y-1.5 min-w-[220px]">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <h4 className="text-base font-bold text-[#2D3436] dark:text-white group-hover:text-[#5B8267] dark:group-hover:text-[#7ba989] transition-colors">
                              {subPlan?.name || subPlan?.code || "Gói học viên"}
                              {subPlan?.japaneseName && (
                                <span className="text-xs font-normal text-slate-400 ml-1.5 font-japanese">
                                  ({subPlan.japaneseName})
                                </span>
                              )}
                            </h4>
                            {renderStatusBadge(sub.status, sub.payment?.status, sub.endAt)}
                          </div>

                          <div className="text-xs text-slate-400 dark:text-slate-500 flex flex-wrap items-center gap-2">
                            <span>
                              Chu kỳ:{" "}
                              <strong className="text-slate-600 dark:text-slate-300 font-medium">
                                {subPlan?.billingCycle === "Monthly"
                                  ? "Hàng tháng"
                                  : subPlan?.billingCycle === "Yearly"
                                    ? "Hàng năm"
                                    : subPlan?.billingCycle || "Theo chu kỳ"}
                              </strong>
                            </span>
                            <span>•</span>
                            <span>
                              Thời hạn: {formatDate(sub.startAt)} → {formatDate(sub.endAt)}
                            </span>
                          </div>
                        </div>

                        {/* Cột 2: Tóm tắt thanh toán nhanh */}
                        <div className="flex items-center gap-4 text-xs">
                          <div className="bg-slate-50 dark:bg-[#0e161e]/80 px-3.5 py-2 rounded-xl border border-slate-100 dark:border-slate-700/60 space-y-0.5 min-w-[130px]">
                            <span className="text-[11px] text-slate-400 block">
                              Số tiền thanh toán
                            </span>
                            <span className="text-sm font-bold text-[#2D3436] dark:text-white">
                              {formatMoney(price, currency)}
                            </span>
                          </div>

                          <div className="hidden sm:block space-y-1">
                            <span className="text-[11px] text-slate-400 block">
                              Trạng thái thanh toán
                            </span>
                            {renderPaymentStatusBadge(sub.payment?.status)}
                          </div>
                        </div>

                        {/* Cột 3: Mũi tên điều hướng trực tiếp */}
                        <div className="hidden sm:flex items-center self-center shrink-0 pl-2 text-slate-300 dark:text-slate-600 group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 transition-colors">
                          <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </div>
                    </Link>
                  );
                })}
                </>
              )}
            </div>
          </div>
        </>
      ) : (
        /* Empty State: Chưa có gói đăng ký */
        <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200/90 dark:border-slate-800 p-8 text-center space-y-4 shadow-xs">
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





      {/* 7. MODAL: XÁC NHẬN HỦY GÓI (PATCH /api/subscriptions/{id}/status) */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 p-6 sm:p-7 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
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
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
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
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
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
