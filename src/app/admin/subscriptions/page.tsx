"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  CreditCard,
  Plus,
  Search,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { AdminSubscriptionTier } from "@/types/admin-subscription";
import {
  INITIAL_SUBSCRIPTION_TIERS,
  calculateSubscriptionStats,
  MOCK_PACKAGE_DISTRIBUTION,
  MOCK_TOP_SPENDING_USERS,
} from "@/services/admin-subscription-data";
import { planApi } from "@/api/plan.api";
import { PlanItem } from "@/types/plan";
import { SubscriptionStatsOverview } from "@/components/admin/subscription/subscription-stats-overview";
import { SubscriptionTierCards } from "@/components/admin/subscription/subscription-tier-cards";
import { PackageDistributionChart } from "@/components/admin/subscription/package-distribution-chart";
import { TopSpendersCard } from "@/components/admin/subscription/top-spenders-card";
import { TierEditModal } from "@/components/admin/subscription/tier-edit-modal";
import { cn } from "@/lib/utils";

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
    name: plan.name,
    packageType: plan.code,
    description: plan.description || `Gói dịch vụ ${plan.name} (${plan.japaneseName || ""})`,
    badge: plan.japaneseName || (plan.price === 0 ? "Khởi đầu" : undefined),
    isPopular: plan.code?.toUpperCase() === "STANDARD" || plan.code?.toUpperCase() === "PRO",
    isActive: plan.isActive,
    currency: plan.currency === "VND" ? "₫" : plan.currency,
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
    limits: {
      maxVideosPerMonth: videoEnt ? videoEnt.limitValue : "unlimited",
      aiQuestionsPerDay: chatEnt ? chatEnt.limitValue : "unlimited",
      srsCardsLimit: quizEnt ? quizEnt.limitValue : "unlimited",
    },
    updatedAt: plan.updatedAt ? new Date(plan.updatedAt).toISOString().split("T")[0] : "Gần đây",
  };
};

export default function AdminSubscriptionsPage() {
  const [tiers, setTiers] = useState<AdminSubscriptionTier[]>(INITIAL_SUBSCRIPTION_TIERS);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [selectedTierForEdit, setSelectedTierForEdit] = useState<AdminSubscriptionTier | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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

  useEffect(() => {
    fetchPlans();
  }, []);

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
    setToastMessage(message);
    setTimeout(() => setToastMessage(null), 3500);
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

  const handleSaveTier = (savedTier: AdminSubscriptionTier) => {
    const isExisting = tiers.some((t) => t.id === savedTier.id);

    if (isExisting) {
      setTiers((prev) => prev.map((t) => (t.id === savedTier.id ? savedTier : t)));
      showToast(`Đã cập nhật bảng giá và tính năng cho "${savedTier.name}"`);
    } else {
      setTiers((prev) => [...prev, savedTier]);
      showToast(`Đã tạo mới gói đăng ký "${savedTier.name}"`);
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
    showToast(`Đã nhân bản gói "${tier.name}" thành công`);
  };

  const handleToggleActiveTier = (tierId: string) => {
    setTiers((prev) =>
      prev.map((t) => {
        if (t.id === tierId) {
          const newStatus = !t.isActive;
          showToast(
            newStatus
              ? `Đã kích hoạt hiển thị gói "${t.name}"`
              : `Đã tạm ẩn gói "${t.name}" khỏi học viên`
          );
          return { ...t, isActive: newStatus };
        }
        return t;
      })
    );
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 bg-slate-900 text-white dark:bg-white dark:text-slate-900 rounded-2xl shadow-xl border border-slate-700/50 dark:border-slate-200 animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 dark:text-emerald-600 shrink-0" />
          <p className="text-sm font-medium">{toastMessage}</p>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400">
              <CreditCard className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Quản lý gói đăng ký & bảng giá
            </h1>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Định nghĩa, điều chỉnh mức giá, chu kỳ thanh toán và phân bổ quyền lợi cho từng gói dịch vụ.
          </p>
        </div>

        {/* Create new tier button */}
        <button
          onClick={handleOpenCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold text-white bg-[#5B8267] hover:bg-[#476852] shadow-md shadow-[#5B8267]/25 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Tạo gói mới</span>
        </button>
      </div>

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
                      ? "bg-white dark:bg-[#1e2a3b] text-[#5B8267] dark:text-emerald-400 font-bold shadow-sm"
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
            />
          )}
        </div>

        {/* Right Column: Circle Graph (Package Distribution) & Top Spenders */}
        <div className="xl:col-span-5 2xl:col-span-4 space-y-5">
          <PackageDistributionChart distribution={MOCK_PACKAGE_DISTRIBUTION} />
          <TopSpendersCard users={MOCK_TOP_SPENDING_USERS} />
        </div>
      </div>

      {/* Edit / Create Tier Modal */}
      <TierEditModal
        isOpen={isModalOpen}
        tier={selectedTierForEdit}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveTier}
      />
    </div>
  );
}
