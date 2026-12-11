"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  CreditCard,
  Plus,
  Search,
  Loader2,
  Sparkles,
  Users,
} from "lucide-react";
import { showTopToast } from "@/lib/toast-helper";
import {
  AdminSubscriptionTier,
  PackageDistributionItem,
  TopSpendingUser,
} from "@/types/admin-subscription";
import {
  INITIAL_SUBSCRIPTION_TIERS,
  calculateSubscriptionStats,
} from "@/services/admin-subscription-data";
import { planApi } from "@/api/plan.api";
import { featureApi } from "@/api/feature.api";
import { subscriptionApi } from "@/api/subscription.api";
import { paymentApi } from "@/api/payment.api";
import { AdminPaymentItem } from "@/types/payment";
import { SubscriptionItem } from "@/types/subscription-api";
import {
  PlanItem,
  PlanEntitlement,
  CreateEntitlementRequest,
  UpdateEntitlementRequest,
  PlanFeature,
  CreateFeatureRequest,
  UpdateFeatureRequest,
} from "@/types/plan";
import { SubscriptionStatsOverview } from "@/components/admin/subscription/subscription-stats-overview";
import { SubscriptionTierCards } from "@/components/admin/subscription/subscription-tier-cards";
import { PackageDistributionChart } from "@/components/admin/subscription/package-distribution-chart";
import { TopSpendersCard } from "@/components/admin/subscription/top-spenders-card";
import { TierEditModal } from "@/components/admin/subscription/tier-edit-modal";
import { DeleteConfirmModal } from "@/components/admin/subscription/delete-confirm-modal";
import { FeaturesManager } from "@/components/admin/subscription/features-manager";
import { LearnerSubscriptionsManager } from "@/components/admin/subscription/learner-subscriptions-manager";
import { AdminBreadcrumb } from "@/components/admin/admin-breadcrumb";
import { getApiErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/utils";

const extractRawErrorText = (err: any): string =>
  [
    err?.response?.data?.detail,
    err?.response?.data?.message,
    err?.response?.data?.title,
    err?.response?.data?.errorCode,
    err?.message,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

const mapPlanToAdminTier = (plan: PlanItem): AdminSubscriptionTier => {
  const isYearly = plan.billingCycle?.toLowerCase() === "yearly";

  const videoEnt = plan.entitlements?.find((e) => e.feature?.code === "VIDEO");
  const chatEnt = plan.entitlements?.find((e) => e.feature?.code === "CHAT");
  const quizEnt = plan.entitlements?.find((e) => e.feature?.code === "QUIZ");

  const features = (plan.entitlements || []).map((e) => ({
    id: e.id,
    text: e.feature?.description || e.feature?.name || `${e.limitUnit}`,
    isEnabled: e.isEnabled,
    limit: `${e.limitValue} ${e.limitUnit} (${e.limitPeriod})`,
  }));

  return {
    id: plan.id,
    code: plan.code,
    name: plan.name,
    japaneseName: plan.japaneseName || "",
    packageType: plan.code,
    description: plan.description || "",
    badge: plan.japaneseName || (plan.price === 0 ? "Khởi đầu" : undefined),
    isPopular: plan.code?.toUpperCase() === "STANDARD" || plan.code?.toUpperCase() === "PRO",
    isActive: plan.isActive,
    price: plan.price,
    billingCycle: plan.billingCycle || "Monthly",
    currency: plan.currency === "VND" ? "₫" : (plan.currency || "₫"),
    billingCycles: [
      {
        cycle: "monthly",
        label: plan.billingCycle === "Weekly" ? "Hàng tuần" : "Hàng tháng",
        periodSuffix: plan.billingCycle === "Weekly" ? "/ tuần" : "/ tháng",
        enabled: true,
        price: plan.price,
      },
      {
        cycle: "yearly",
        label: "Hàng năm",
        periodSuffix: "/ năm",
        enabled: isYearly,
        price: plan.price > 0 ? plan.price * 10 : 0,
        discountPercentage: 20,
      },
    ],
    features:
      features.length > 0
        ? features
        : [{ id: "f1", text: "Xem video bài học tương tác", isHighlighted: false }],
    entitlements: plan.entitlements || [],
    limits: {
      maxVideosPerMonth: videoEnt ? videoEnt.limitValue : "unlimited",
      aiQuestionsPerDay: chatEnt ? chatEnt.limitValue : "unlimited",
      srsCardsLimit: quizEnt ? quizEnt.limitValue : "unlimited",
    },
    updatedAt: plan.updatedAt ? new Date(plan.updatedAt).toISOString().split("T")[0] : "Gần đây",
  };
};

type PendingDeleteTarget =
  | { kind: "tier"; tier: AdminSubscriptionTier }
  | { kind: "entitlement"; planId: string; entitlementId: string; featureName: string }
  | { kind: "feature"; feature: PlanFeature };

export default function AdminSubscriptionsPage() {
  const [activeMainTab, setActiveMainTab] = useState<"plans" | "features" | "subscriptions">("plans");
  const [tiers, setTiers] = useState<AdminSubscriptionTier[]>(INITIAL_SUBSCRIPTION_TIERS);
  const [features, setFeatures] = useState<PlanFeature[]>([]);
  const [subscriptionsCount, setSubscriptionsCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingFeatures, setIsLoadingFeatures] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [selectedTierForEdit, setSelectedTierForEdit] = useState<AdminSubscriptionTier | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [pendingDelete, setPendingDelete] = useState<PendingDeleteTarget | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const [payments, setPayments] = useState<AdminPaymentItem[]>([]);
  const [subscriptionsList, setSubscriptionsList] = useState<SubscriptionItem[]>([]);
  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState<boolean>(true);

  const fetchPlans = async () => {
    try {
      setIsLoading(true);
      const data = await planApi.getPlans(true);
      if (Array.isArray(data) && data.length > 0) {
        setTiers(data.map(mapPlanToAdminTier));
      }
    } catch (err) {
      console.error("Lỗi khi tải danh sách gói dịch vụ từ API:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchFeatures = async () => {
    try {
      setIsLoadingFeatures(true);
      const data = await featureApi.getFeatures(true);
      setFeatures(data);
    } catch (err) {
      console.error("Lỗi khi tải danh sách tính năng:", err);
    } finally {
      setIsLoadingFeatures(false);
    }
  };

  const fetchAnalyticsData = async () => {
    setIsLoadingAnalytics(true);
    try {
      const [paymentsRes, subsRes] = await Promise.allSettled([
        paymentApi.getAllPayments({ pageSize: 100 }),
        subscriptionApi.getAllSubscriptions({ pageSize: 100 }),
      ]);
      if (paymentsRes.status === "fulfilled") {
        setPayments(paymentsRes.value?.items || []);
      }
      if (subsRes.status === "fulfilled") {
        const items = subsRes.value?.items || [];
        setSubscriptionsList(items);
        if (typeof subsRes.value?.totalCount === "number") {
          setSubscriptionsCount(subsRes.value.totalCount);
        }
      }
    } catch (err) {
      console.warn("Could not load real payments & subscriptions for analytics:", err);
    } finally {
      setIsLoadingAnalytics(false);
    }
  };

  useEffect(() => {
    fetchPlans();
    fetchFeatures();
    fetchAnalyticsData();
  }, []);

  // Compute Real Package Distribution
  const packageDistribution: PackageDistributionItem[] = useMemo(() => {
    if (tiers.length === 0) return [];

    const TIER_COLORS = [
      "#5B8267",
      "#3B82F6",
      "#F59E0B",
      "#8B5CF6",
      "#EC4899",
      "#10B981",
      "#64748B",
    ];

    const isSuccessful = (s?: string) => {
      const st = (s || "").toLowerCase();
      return st === "completed" || st === "paid" || st === "success" || st === "successful";
    };

    const counts = tiers.map((tier, idx) => {
      // 1. Check subscriptions matching this tier
      const subsForTier = subscriptionsList.filter(
        (s) =>
          s.plan?.id === tier.id ||
          (s.plan?.code && s.plan.code.toLowerCase() === tier.code?.toLowerCase())
      );
      const activeSubs = subsForTier.filter(
        (s) => (s.status || "").toLowerCase() === "active"
      ).length;

      // 2. Check successful payments matching this tier
      const paymentsForTier = payments.filter(
        (p) =>
          isSuccessful(p.status) &&
          (p.planId === tier.id ||
            p.plan?.id === tier.id ||
            (p.plan?.code && p.plan.code.toLowerCase() === tier.code?.toLowerCase()))
      ).length;

      const count = activeSubs > 0 ? activeSubs : paymentsForTier;

      return {
        tierId: tier.id,
        name: tier.name || tier.code || "Gói học",
        count,
        color: TIER_COLORS[idx % TIER_COLORS.length],
      };
    });

    const total = counts.reduce((acc, c) => acc + c.count, 0);

    return counts.map((c) => ({
      ...c,
      percentage: total > 0 ? Math.round((c.count / total) * 100) : 0,
    }));
  }, [tiers, subscriptionsList, payments]);

  // Compute Real Top Spenders
  const topSpendingUsers: TopSpendingUser[] = useMemo(() => {
    const isSuccessful = (s?: string) => {
      const st = (s || "").toLowerCase();
      return st === "completed" || st === "paid" || st === "success" || st === "successful";
    };

    const successfulPayments = payments.filter((p) => isSuccessful(p.status));

    if (successfulPayments.length === 0) {
      return [];
    }

    const userMap = new Map<
      string,
      {
        id: string;
        name: string;
        email: string;
        avatar?: string;
        tierName: string;
        tierBadge?: string;
        totalSpent: number;
        ordersCount: number;
        lastPurchaseDate: string;
        billingCycle?: string;
      }
    >();

    successfulPayments.forEach((p) => {
      const key = p.user?.id || p.user?.email || p.id;
      const amount = p.amount || 0;
      const planName = p.plan?.name || p.plan?.code || "Gói học";
      const cycle =
        (p.plan?.billingCycle || "").toLowerCase() === "yearly"
          ? "Gói 1 năm"
          : "Gói 1 tháng";

      const existing = userMap.get(key);
      if (existing) {
        existing.totalSpent += amount;
        existing.ordersCount += 1;
        if (
          p.createdAt &&
          (!existing.lastPurchaseDate ||
            new Date(p.createdAt) > new Date(existing.lastPurchaseDate))
        ) {
          existing.lastPurchaseDate = p.createdAt;
          existing.tierName = planName;
        }
      } else {
        userMap.set(key, {
          id: p.user?.id || p.id,
          name: p.user?.fullName || p.user?.email?.split("@")[0] || "Học viên",
          email: p.user?.email || "",
          tierName: planName,
          totalSpent: amount,
          ordersCount: 1,
          lastPurchaseDate: p.createdAt || "",
          billingCycle: cycle,
        });
      }
    });

    return Array.from(userMap.values())
      .sort((a, b) => b.totalSpent - a.totalSpent)
      .slice(0, 5)
      .map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        tierName: u.tierName,
        billingDuration:
          u.ordersCount > 1
            ? `${u.ordersCount} lần đăng ký`
            : u.billingCycle || "1 lần",
        totalSpent: u.totalSpent,
        formattedTotalSpent:
          new Intl.NumberFormat("vi-VN").format(u.totalSpent) + " ₫",
        ordersCount: u.ordersCount,
        lastPurchaseDate: u.lastPurchaseDate
          ? new Date(u.lastPurchaseDate).toLocaleDateString("vi-VN")
          : "",
      }));
  }, [payments]);

  // Live stats
  const stats = useMemo(() => calculateSubscriptionStats(tiers), [tiers]);

  // Filtered tiers
  const filteredTiers = tiers.filter((t) => {
    if (statusFilter === "active" && !t.isActive) return false;
    if (statusFilter === "inactive" && t.isActive) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = t.name.toLowerCase().includes(q);
      const matchDesc = t.description.toLowerCase().includes(q);
      const matchFeature = t.features.some((f) => f.text.toLowerCase().includes(q));
      if (!matchName && !matchDesc && !matchFeature) return false;
    }

    return true;
  });

  const showToast = (message: string) => {
    const isError = message.toLowerCase().startsWith("lỗi");
    showTopToast(message, isError ? "error" : "success");
  };
  // Handlers
  const handleOpenCreateModal = () => {
    setSelectedTierForEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (tier: AdminSubscriptionTier) => {
    setSelectedTierForEdit(tier);
    setIsModalOpen(true);
  };

  const handleSaveTier = async (savedTier: AdminSubscriptionTier) => {
    const isExisting = tiers.some((t) => t.id === savedTier.id);

    if (isExisting) {
      try {
        await planApi.updatePlan(savedTier.id, {
          name: savedTier.name,
          japaneseName: savedTier.japaneseName || savedTier.badge || "",
          price: savedTier.price ?? 0,
          currency: savedTier.currency || "VND",
          billingCycle: savedTier.billingCycle || "Monthly",
          isActive: savedTier.isActive ?? true,
          description: savedTier.description || "",
        });

        await fetchPlans();
        showTopToast(`Đã cập nhật gói dịch vụ "${savedTier.name}" thành công`, "success");
      } catch (err: any) {
        console.error("Lỗi khi cập nhật gói dịch vụ:", err);
        const errMsg = getApiErrorMessage(err, "Không thể cập nhật gói dịch vụ.");
        showTopToast(errMsg, "error");
        throw new Error(errMsg);
      }
    } else {
      const normalizedCode = (savedTier.code || savedTier.packageType || savedTier.name)
        .toUpperCase()
        .replace(/\s+/g, "_");
      const existingByCode = tiers.find(
        (t) => (t.code || "").trim().toUpperCase() === normalizedCode
      );
      if (existingByCode) {
        const dupMsg = `Gói "${existingByCode.name || savedTier.name}" đã tồn tại`;
        showTopToast(dupMsg, "error");
        throw new Error(dupMsg);
      }

      try {
        await planApi.createPlan({
          code: normalizedCode,
          name: savedTier.name,
          japaneseName: savedTier.japaneseName || savedTier.badge || "",
          price: savedTier.price ?? 0,
          currency: savedTier.currency || "VND",
          billingCycle: savedTier.billingCycle || "Monthly",
          isActive: savedTier.isActive ?? true,
          description: savedTier.description || "",
        });

        await fetchPlans();
        showTopToast(`Đã tạo mới gói đăng ký "${savedTier.name}" thành công`, "success");
      } catch (err: any) {
        console.error("Lỗi khi tạo gói dịch vụ:", err);
        const rawErrText = extractRawErrorText(err);
        const isDuplicatePlan =
          err?.response?.status === 409 ||
          rawErrText.includes("already exists") ||
          rawErrText.includes("duplicate") ||
          rawErrText.includes("plan.already_exists");

        const errMsg = isDuplicatePlan
          ? `Gói "${savedTier.name}" đã tồn tại`
          : getApiErrorMessage(err, "Không thể tạo gói dịch vụ.");
        showTopToast(errMsg, "error");
        throw new Error(errMsg);
      }
    }
  };

  const handleDuplicateTier = (tier: AdminSubscriptionTier) => {
    const duplicatedTier: AdminSubscriptionTier = {
      ...JSON.parse(JSON.stringify(tier)),
      id: "tier_" + Date.now().toString(36),
      name: `${tier.name} (Bản sao)`,
      isPopular: false,
      updatedAt: new Date().toISOString().split("T")[0],
    };
    setTiers((prev) => [...prev, duplicatedTier]);
    showTopToast(`Đã nhân bản gói "${tier.name}" thành công`, "success");
  };

  const handleToggleActiveTier = async (tierId: string) => {
    const target = tiers.find((t) => t.id === tierId);
    if (!target) return;
    const newStatus = !target.isActive;

    try {
      const monthlyCycle = target.billingCycles.find((c) => c.cycle === "monthly" && c.enabled);
      const price = monthlyCycle?.price ?? 0;

      await planApi.updatePlan(target.id, {
        name: target.name,
        japaneseName: target.badge || "",
        price,
        currency: "VND",
        billingCycle: "Monthly",
        isActive: newStatus,
        description: target.description || "",
      });

      await fetchPlans();
      showTopToast(
        newStatus
          ? `Đã kích hoạt hiển thị gói "${target.name}"`
          : `Đã tạm ẩn gói "${target.name}" khỏi học viên`,
        "success"
      );
    } catch (err: any) {
      console.error("Lỗi khi thay đổi trạng thái gói:", err);
      const errMsg = getApiErrorMessage(err, "Không thể cập nhật trạng thái gói.");
      showTopToast(errMsg, "error");
    }
  };

  const handleDeleteTier = (tier: AdminSubscriptionTier) => {
    setPendingDelete({ kind: "tier", tier });
  };

  const handleAddEntitlement = async (planId: string, payload: CreateEntitlementRequest) => {
    try {
      await planApi.createPlanEntitlement(planId, payload);
      await fetchPlans();
      showTopToast("Đã thêm quyền lợi cho gói dịch vụ thành công", "success");
    } catch (err: any) {
      console.error("Lỗi khi thêm quyền lợi:", err);
      const errMsg = getApiErrorMessage(err, "Không thể thêm quyền lợi.");
      showTopToast(errMsg, "error");
      throw err;
    }
  };

  const handleUpdateEntitlement = async (
    planId: string,
    entitlementId: string,
    payload: UpdateEntitlementRequest
  ) => {
    try {
      await planApi.updatePlanEntitlement(planId, entitlementId, payload);
      await fetchPlans();
      showTopToast("Đã cập nhật quyền lợi gói dịch vụ thành công", "success");
    } catch (err: any) {
      console.error("Lỗi khi cập nhật quyền lợi:", err);
      const errMsg = getApiErrorMessage(err, "Không thể cập nhật quyền lợi.");
      showTopToast(errMsg, "error");
      throw err;
    }
  };

  const handleDeleteEntitlement = async (
    planId: string,
    entitlementId: string,
    featureName: string
  ) => {
    setPendingDelete({ kind: "entitlement", planId, entitlementId, featureName });
  };

  const handleToggleEntitlement = async (
    planId: string,
    entitlement: PlanEntitlement
  ) => {
    try {
      await planApi.updatePlanEntitlement(planId, entitlement.id, {
        isEnabled: !entitlement.isEnabled,
        limitUnit: entitlement.limitUnit,
        limitValue: entitlement.limitValue,
        limitPeriod: entitlement.limitPeriod,
      });
      await fetchPlans();
      showTopToast(
        !entitlement.isEnabled
          ? `Đã kích hoạt quyền lợi "${entitlement.feature?.name || entitlement.limitUnit}"`
          : `Đã tạm tắt quyền lợi "${entitlement.feature?.name || entitlement.limitUnit}"`,
        "success"
      );
    } catch (err: any) {
      console.error("Lỗi khi thay đổi trạng thái quyền lợi:", err);
      const errMsg = getApiErrorMessage(
        err,
        "Không thể thay đổi trạng thái quyền lợi."
      );
      showTopToast(errMsg, "error");
      throw err;
    }
  };

  // Feature Handlers
  const handleCreateFeature = async (payload: CreateFeatureRequest) => {
    try {
      await featureApi.createFeature(payload);
      await fetchFeatures();
      showTopToast(`Đã tạo tính năng "${payload.name}" thành công`, "success");
    } catch (err: any) {
      console.error("Lỗi khi tạo tính năng:", err);
      const errMsg = getApiErrorMessage(err, "Không thể tạo tính năng.");
      showTopToast(errMsg, "error");
      throw err;
    }
  };

  const handleUpdateFeature = async (id: string, payload: UpdateFeatureRequest) => {
    try {
      await featureApi.updateFeature(id, payload);
      await fetchFeatures();
      showTopToast(`Đã cập nhật tính năng "${payload.name}" thành công`, "success");
    } catch (err: any) {
      console.error("Lỗi khi cập nhật tính năng:", err);
      const errMsg = getApiErrorMessage(err, "Không thể cập nhật tính năng.");
      showTopToast(errMsg, "error");
      throw err;
    }
  };

  const handleDeleteFeature = async (feature: PlanFeature) => {
    setPendingDelete({ kind: "feature", feature });
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);

    try {
      if (pendingDelete.kind === "tier") {
        const { tier } = pendingDelete;
        await planApi.deletePlan(tier.id);
        await fetchPlans();
        showTopToast(`Đã xóa gói dịch vụ "${tier.name}" thành công`, "success");
      } else if (pendingDelete.kind === "entitlement") {
        const { planId, entitlementId, featureName } = pendingDelete;
        await planApi.deletePlanEntitlement(planId, entitlementId);
        await fetchPlans();
        showTopToast(`Đã xóa quyền lợi "${featureName}" khỏi gói thành công`, "success");
      } else {
        const { feature } = pendingDelete;
        await featureApi.deleteFeature(feature.id);
        await fetchFeatures();
        showTopToast(`Đã xóa tính năng "${feature.name}" thành công`, "success");
      }
      setPendingDelete(null);
    } catch (err: any) {
      console.error("Lỗi khi xóa:", err);
      if (pendingDelete.kind === "tier") {
        const rawErrText = extractRawErrorText(err);
        const isPlanInUse =
          err?.response?.status === 409 ||
          rawErrText.includes("subscri") ||
          rawErrText.includes("in use") ||
          rawErrText.includes("in_use") ||
          rawErrText.includes("cannot delete") ||
          rawErrText.includes("cannot_delete") ||
          rawErrText.includes("người dùng") ||
          rawErrText.includes("học viên");
        const errMsg = isPlanInUse
          ? "Gói này đang có người dùng sử dụng"
          : getApiErrorMessage(err, "Gói này đang có người dùng sử dụng");
        showTopToast(errMsg, "error");
        return;
      }
      const fallbackMessage =
        pendingDelete.kind === "entitlement"
          ? "Không thể xóa quyền lợi."
          : "Không thể xóa tính năng (có thể tính năng đang được sử dụng trong gói).";
      showTopToast(getApiErrorMessage(err, fallbackMessage), "error");
    } finally {
      setIsDeleting(false);
    }
  };

  const deleteModalMeta = useMemo(() => {
    if (!pendingDelete) return null;
    if (pendingDelete.kind === "tier") {
      const { tier } = pendingDelete;
      const monthly = tier.billingCycles.find((c) => c.cycle === "monthly" && c.enabled);
      const priceText =
        monthly && monthly.price > 0
          ? `${new Intl.NumberFormat("vi-VN").format(monthly.price)} ${tier.currency}/tháng`
          : "Miễn phí";
      return {
        title: `Xác nhận xóa gói "${tier.name}"?`,
        description: "Lưu ý: Không thể xóa gói đang có học viên đăng ký.",
        itemName: tier.name,
        itemBadge: tier.code || tier.badge,
        itemSubtext: `${priceText} · ${tier.entitlements?.length || 0} quyền lợi đang cấu hình`,
      };
    }
    if (pendingDelete.kind === "entitlement") {
      return {
        title: `Xác nhận xóa quyền lợi "${pendingDelete.featureName}"?`,
        description: "Quyền lợi và hạn mức sử dụng này sẽ bị gỡ khỏi gói dịch vụ.",
        itemName: pendingDelete.featureName,
      };
    }
    const { feature } = pendingDelete;
    return {
      title: `Xác nhận xóa tính năng "${feature.name}"?`,
      description:
        "Lưu ý: Nếu tính năng đang được gán quyền lợi trong bất kỳ gói dịch vụ nào, hệ thống có thể từ chối xóa.",
      itemName: feature.name,
      itemBadge: feature.code,
      itemSubtext: feature.description || "Chưa có mô tả chi tiết.",
    };
  }, [pendingDelete]);

  const handleToggleActiveFeature = async (feature: PlanFeature) => {
    const newStatus = !feature.isActive;
    try {
      await featureApi.updateFeature(feature.id, {
        name: feature.name,
        isActive: newStatus,
        description: feature.description,
      });
      await fetchFeatures();
      showTopToast(
        newStatus
          ? `Đã kích hoạt tính năng "${feature.name}"`
          : `Đã tạm vô hiệu hóa tính năng "${feature.name}"`,
        "success"
      );
    } catch (err: any) {
      console.error("Lỗi khi thay đổi trạng thái tính năng:", err);
      const errMsg = getApiErrorMessage(
        err,
        "Không thể thay đổi trạng thái tính năng."
      );
      showTopToast(errMsg, "error");
    }
  };

  return (
    <div className="space-y-6 pb-12">

      {/* Breadcrumb & Primary Action */}
      <AdminBreadcrumb
        items={[{ label: "Gói đăng ký & Bảng giá" }]}
        rightSlot={
          activeMainTab === "plans" ? (
            <button
              onClick={handleOpenCreateModal}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-2xl text-xs font-bold text-white bg-[#5B8267] hover:bg-[#476852] shadow-md shadow-[#5B8267]/25 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo gói mới</span>
            </button>
          ) : undefined
        }
      />

      {/* Main Tab Navigation (styled like ProfileNavTabs) */}
      <div className="w-full border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-6 sm:gap-8 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveMainTab("plans")}
            className={cn(
              "pb-3 pt-1 text-xs sm:text-sm font-medium transition-colors relative flex items-center gap-2 cursor-pointer select-none whitespace-nowrap",
              activeMainTab === "plans"
                ? "text-[#5B8267] font-semibold dark:text-[#7ba989]"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            )}
          >
            <CreditCard className="w-4 h-4 shrink-0" />
            <span>Gói dịch vụ & Bảng giá</span>
            <span
              className={cn(
                "px-2 py-0.5 text-[10px] sm:text-[11px] font-mono font-medium rounded-full border transition-colors",
                activeMainTab === "plans"
                  ? "bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border-[#5B8267]/30"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700"
              )}
            >
              {tiers.length}
            </span>
            {activeMainTab === "plans" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#5B8267]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveMainTab("features")}
            className={cn(
              "pb-3 pt-1 text-xs sm:text-sm font-medium transition-colors relative flex items-center gap-2 cursor-pointer select-none whitespace-nowrap",
              activeMainTab === "features"
                ? "text-[#5B8267] font-semibold dark:text-[#7ba989]"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            )}
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>Tính năng hệ thống</span>
            <span
              className={cn(
                "px-2 py-0.5 text-[10px] sm:text-[11px] font-mono font-medium rounded-full border transition-colors",
                activeMainTab === "features"
                  ? "bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border-[#5B8267]/30"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700"
              )}
            >
              {features.length}
            </span>
            {activeMainTab === "features" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#5B8267]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveMainTab("subscriptions")}
            className={cn(
              "pb-3 pt-1 text-xs sm:text-sm font-medium transition-colors relative flex items-center gap-2 cursor-pointer select-none whitespace-nowrap",
              activeMainTab === "subscriptions"
                ? "text-[#5B8267] font-semibold dark:text-[#7ba989]"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            )}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span>Thuê bao học viên</span>
            <span
              className={cn(
                "px-2 py-0.5 text-[10px] sm:text-[11px] font-mono font-medium rounded-full border transition-colors",
                activeMainTab === "subscriptions"
                  ? "bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border-[#5B8267]/30"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700"
              )}
            >
              {subscriptionsCount}
            </span>
            {activeMainTab === "subscriptions" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#5B8267]" />
            )}
          </button>
        </div>
      </div>

      {/* Tab 1: Plans Content */}
      {activeMainTab === "plans" ? (
        <>
          {/* Stats Overview */}
          <SubscriptionStatsOverview stats={stats} />

          {/* Main Grid: Left = Packages (7 cols on XL), Right = Circle Graph & Top Spenders (5 cols on XL) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left Column: Search & Filter + Tier Cards */}
            <div className="xl:col-span-7 2xl:col-span-8 space-y-4 min-w-0">
              {/* Filter and Search Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-[#151f2b] p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                {/* Search */}
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Tìm theo tên gói hoặc quyền lợi..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-700/80 rounded-xl text-sm text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] transition-all"
                  />
                </div>

                {/* Status tabs */}
                <div className="flex items-center bg-slate-100 dark:bg-[#111923] p-1 rounded-xl border border-slate-200/80 dark:border-slate-800 shrink-0">
                  {(
                    [
                      { label: "Tất cả", value: "all" },
                      { label: "Đang mở", value: "active" },
                      { label: "Đã ẩn", value: "inactive" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.value}
                      onClick={() => setStatusFilter(tab.value)}
                      className={cn(
                        "px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap",
                        statusFilter === tab.value
                          ? "bg-white dark:bg-[#24322b] text-[#5B8267] dark:text-[#c7dccd] dark:border dark:border-[#7da78c]/45 font-bold shadow-sm"
                          : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tier Cards List */}
              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-[#151f2b] rounded-3xl border border-slate-200 dark:border-slate-800 gap-3">
                  <Loader2 className="w-8 h-8 animate-spin text-[#5B8267]" />
                  <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                    Đang tải danh sách gói dịch vụ từ máy chủ...
                  </p>
                </div>
              ) : filteredTiers.length === 0 ? (
                <div className="text-center py-16 bg-white dark:bg-[#151f2b] rounded-3xl border border-slate-200 dark:border-slate-800">
                  <p className="font-bold text-slate-700 dark:text-slate-300">Không tìm thấy gói đăng ký nào</p>
                  <p className="text-xs text-slate-400 mt-1">Thử thay đổi từ khóa hoặc bộ lọc trạng thái</p>
                </div>
              ) : (
                <SubscriptionTierCards
                  tiers={filteredTiers}
                  onEditTier={handleOpenEditModal}
                  onDuplicateTier={handleDuplicateTier}
                  onToggleActiveTier={handleToggleActiveTier}
                  onDeleteTier={handleDeleteTier}
                  onAddEntitlement={handleAddEntitlement}
                  onUpdateEntitlement={handleUpdateEntitlement}
                  onDeleteEntitlement={handleDeleteEntitlement}
                  onToggleEntitlement={handleToggleEntitlement}
                />
              )}
            </div>

            {/* Right Column: Circle Graph (Package Distribution) & Top Spenders */}
            <div className="xl:col-span-5 2xl:col-span-4 space-y-5">
              <PackageDistributionChart
                distribution={packageDistribution}
                isLoading={isLoadingAnalytics}
              />
              <TopSpendersCard
                users={topSpendingUsers}
                isLoading={isLoadingAnalytics}
              />
            </div>
          </div>

          {/* Edit / Create Tier Modal */}
          <TierEditModal
            isOpen={isModalOpen}
            tier={selectedTierForEdit}
            onClose={() => setIsModalOpen(false)}
            onSave={handleSaveTier}
          />
        </>
      ) : activeMainTab === "features" ? (
        /* Tab 2: System Features Management */
        <FeaturesManager
          features={features}
          isLoading={isLoadingFeatures}
          onRefresh={fetchFeatures}
          onCreateFeature={handleCreateFeature}
          onUpdateFeature={handleUpdateFeature}
          onDeleteFeature={handleDeleteFeature}
          onToggleActiveFeature={handleToggleActiveFeature}
        />
      ) : (
        /* Tab 3: Learner Subscriptions Management */
        <LearnerSubscriptionsManager
          onTotalCountChange={setSubscriptionsCount}
        />
      )}

      {/* Delete Confirmation Card Modal */}
      <DeleteConfirmModal
        isOpen={Boolean(deleteModalMeta)}
        title={deleteModalMeta?.title || ""}
        description={deleteModalMeta?.description || ""}
        itemName={deleteModalMeta?.itemName || ""}
        itemBadge={deleteModalMeta?.itemBadge}
        itemSubtext={deleteModalMeta?.itemSubtext}
        isDeleting={isDeleting}
        onCancel={() => {
          if (!isDeleting) setPendingDelete(null);
        }}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
