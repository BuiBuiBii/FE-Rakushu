"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Plus,
  Trash2,
  Check,
  Sparkles,
  Calendar,
  Layers,
  Coins,
  ArrowRight,
  ArrowLeft,
  Tag,
  Sliders,
  CheckCircle2,
} from "lucide-react";
import {
  AdminSubscriptionTier,
  BillingCycleOption,
  TierFeatureItem,
  CycleType,
} from "@/types/admin-subscription";
import { cn } from "@/lib/utils";

interface TierEditModalProps {
  isOpen: boolean;
  tier: AdminSubscriptionTier | null; // null means creating a new tier
  onClose: () => void;
  onSave: (tier: AdminSubscriptionTier) => void;
}

type WizardStep = 1 | 2 | 3;

export function TierEditModal({
  isOpen,
  tier,
  onClose,
  onSave,
}: TierEditModalProps) {
  const [mounted, setMounted] = useState<boolean>(false);
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);

  // Form states - Step 1: Name & Type of Package
  const [id, setId] = useState<string>("");
  const [name, setName] = useState<string>("");
  const [packageType, setPackageType] = useState<string>("pro");
  const [description, setDescription] = useState<string>("");
  const [badge, setBadge] = useState<string>("");
  const [isPopular, setIsPopular] = useState<boolean>(false);
  const [isActive, setIsActive] = useState<boolean>(true);

  // Form states - Step 2: Features & Limits
  const [features, setFeatures] = useState<TierFeatureItem[]>([]);
  const [newFeatureText, setNewFeatureText] = useState<string>("");
  const [maxVideos, setMaxVideos] = useState<string>("20");
  const [aiQuestions, setAiQuestions] = useState<string>("15");
  const [srsCards, setSrsCards] = useState<string>("50");

  // Form states - Step 3: Pricing
  const [currency, setCurrency] = useState<string>("₫");
  const [billingCycles, setBillingCycles] = useState<BillingCycleOption[]>([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (tier) {
      setId(tier.id);
      setName(tier.name);
      setPackageType(tier.packageType || "standard");
      setDescription(tier.description);
      setBadge(tier.badge || "");
      setIsPopular(tier.isPopular);
      setIsActive(tier.isActive);
      setCurrency(tier.currency || "₫");
      setBillingCycles(JSON.parse(JSON.stringify(tier.billingCycles)));
      setFeatures(JSON.parse(JSON.stringify(tier.features)));
      setMaxVideos(
        tier.limits.maxVideosPerMonth === "unlimited"
          ? "unlimited"
          : String(tier.limits.maxVideosPerMonth)
      );
      setAiQuestions(
        tier.limits.aiQuestionsPerDay === "unlimited"
          ? "unlimited"
          : String(tier.limits.aiQuestionsPerDay)
      );
      setSrsCards(
        tier.limits.srsCardsLimit === "unlimited"
          ? "unlimited"
          : String(tier.limits.srsCardsLimit)
      );
    } else {
      // Default initial states when creating a new package
      const randomId = "tier_" + Date.now().toString(36);
      setId(randomId);
      setName("");
      setPackageType("standard");
      setDescription("");
      setBadge("");
      setIsPopular(false);
      setIsActive(true);
      setCurrency("₫");
      setBillingCycles([
        {
          cycle: "monthly",
          label: "Hàng tháng",
          periodSuffix: "/ tháng",
          enabled: true,
          price: 190000,
        },
        {
          cycle: "yearly",
          label: "Hàng năm",
          periodSuffix: "/ tháng",
          enabled: true,
          price: 142000,
          discountPercentage: 25,
        },
      ]);
      setFeatures([
        { id: "f1", text: "Xem video bài học chất lượng cao", isHighlighted: false },
        { id: "f2", text: "Tra cứu từ điển và Furigana thời gian thực", isHighlighted: true },
        { id: "f3", text: "Ôn tập Flashcard SRS thông minh", isHighlighted: false },
      ]);
      setMaxVideos("20");
      setAiQuestions("15");
      setSrsCards("50");
    }
    setCurrentStep(1);
  }, [tier, isOpen]);

  if (!isOpen || !mounted) return null;

  // Handlers for Features
  const handleAddFeature = () => {
    if (!newFeatureText.trim()) return;
    setFeatures((prev) => [
      ...prev,
      {
        id: "f_" + Date.now().toString(36),
        text: newFeatureText.trim(),
        isEnabled: true,
        isHighlighted: true,
      },
    ]);
    setNewFeatureText("");
  };

  const handleRemoveFeature = (featureId: string) => {
    setFeatures((prev) => prev.filter((f) => f.id !== featureId));
  };

  const handleToggleGreenTick = (featureId: string) => {
    setFeatures((prev) =>
      prev.map((f) => {
        if (f.id === featureId) {
          const isCurrentlyTicked =
            f.isEnabled !== undefined ? f.isEnabled : (f.isHighlighted ?? true);
          const nextVal = !isCurrentlyTicked;
          return {
            ...f,
            isEnabled: nextVal,
            isHighlighted: nextVal,
          };
        }
        return f;
      })
    );
  };

  const handleFeatureTextChange = (featureId: string, newText: string) => {
    setFeatures((prev) =>
      prev.map((f) => (f.id === featureId ? { ...f, text: newText } : f))
    );
  };

  // Handlers for Pricing & Billing Cycles
  const handleUpdateCyclePrice = (cycle: CycleType, price: number) => {
    setBillingCycles((prev) =>
      prev.map((c) =>
        c.cycle === cycle ? { ...c, price: Math.max(0, price) } : c
      )
    );
  };

  const handleUpdateCycleDiscount = (cycle: CycleType, discount: number) => {
    setBillingCycles((prev) =>
      prev.map((c) =>
        c.cycle === cycle
          ? { ...c, discountPercentage: Math.max(0, Math.min(100, discount)) }
          : c
      )
    );
  };

  const handleToggleCycleEnabled = (cycle: CycleType) => {
    setBillingCycles((prev) =>
      prev.map((c) => (c.cycle === cycle ? { ...c, enabled: !c.enabled } : c))
    );
  };

  // Validation before going to next step
  const handleNextFromStep1 = () => {
    if (!name.trim()) {
      alert("Vui lòng nhập tên gói đăng ký");
      return;
    }
    setCurrentStep(2);
  };

  const handleNextFromStep2 = () => {
    if (features.length === 0) {
      if (!confirm("Gói chưa có tính năng nào. Bạn có muốn tiếp tục?")) {
        return;
      }
    }
    setCurrentStep(3);
  };

  // Final submit handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      alert("Vui lòng nhập tên gói đăng ký");
      setCurrentStep(1);
      return;
    }

    const updatedTier: AdminSubscriptionTier = {
      id: id || "tier_" + Date.now(),
      name: name.trim(),
      packageType,
      description: description.trim(),
      badge: badge.trim() || undefined,
      isPopular,
      isActive,
      currency,
      billingCycles,
      features,
      limits: {
        maxVideosPerMonth:
          maxVideos === "unlimited" ? "unlimited" : Number(maxVideos) || 0,
        aiQuestionsPerDay:
          aiQuestions === "unlimited" ? "unlimited" : Number(aiQuestions) || 0,
        srsCardsLimit:
          srsCards === "unlimited" ? "unlimited" : Number(srsCards) || 0,
      },
      updatedAt: new Date().toISOString().split("T")[0],
    };

    onSave(updatedTier);
    onClose();
  };

  const steps = [
    { number: 1, label: "Tên & Loại gói", sublabel: "Thông tin cơ bản" },
    { number: 2, label: "Tính năng & Hạn mức", sublabel: "Quyền lợi học viên" },
    { number: 3, label: "Thiết lập giá", sublabel: "Chu kỳ & Chi phí" },
  ];

  const packageTypeOptions = [
    {
      id: "free",
      name: "Gói Dùng thử / Miễn phí",
      desc: "Trải nghiệm học cơ bản không tốn phí",
    },
    {
      id: "standard",
      name: "Gói Cơ bản (Standard)",
      desc: "Phù hợp học viên mới bắt đầu lộ trình",
    },
    {
      id: "pro",
      name: "Gói Immersion Pro (Nổi bật)",
      desc: "Học nghiêm túc với đầy đủ Trợ lý AI",
    },
    {
      id: "enterprise",
      name: "Gói Chuyên sâu / Doanh nghiệp",
      desc: "Luyện phát âm cao độ, Sensei & thi JLPT",
    },
  ];

  return createPortal(
    <div className="fixed inset-0 z-[9999] w-screen h-screen bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-white dark:bg-[#121c27] rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh] animate-scaleUp">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800 dark:text-white">
                {tier ? `Chỉnh sửa: ${tier.name}` : "Tạo gói đăng ký mới"}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {tier
                  ? "Cập nhật thông tin gói, quyền lợi học viên và bảng giá dịch vụ"
                  : "Làm theo 3 bước: Tên & Loại gói → Tính năng & Hạn mức → Thiết lập giá"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Bar: Section Tabs (Edit mode) vs 3-Step Wizard (Create mode) */}
        {tier ? (
          /* EDIT MODE: Direct Section Tabs without step numbers */
          <div className="px-6 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#151f2b]/70 shrink-0">
            <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-200/70 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all",
                  currentStep === 1
                    ? "bg-white dark:bg-[#16212e] text-[#5B8267] dark:text-emerald-400 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                )}
              >
                <Tag className="w-3.5 h-3.5" />
                <span>Thông tin gói</span>
              </button>

              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all",
                  currentStep === 2
                    ? "bg-white dark:bg-[#16212e] text-[#5B8267] dark:text-emerald-400 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                )}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Tính năng & Hạn mức</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-300 font-bold">
                  {features.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setCurrentStep(3)}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all",
                  currentStep === 3
                    ? "bg-white dark:bg-[#16212e] text-[#5B8267] dark:text-emerald-400 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                )}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Bảng giá & Chu kỳ</span>
              </button>
            </div>
          </div>
        ) : (
          /* CREATE MODE: 3-Step Wizard with Step Numbers */
          <div className="px-6 py-3 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-[#151f2b]/60 shrink-0">
            <div className="grid grid-cols-3 gap-2">
              {steps.map((s) => {
                const isCurrent = currentStep === s.number;
                const isDone = currentStep > s.number;

                return (
                  <button
                    key={s.number}
                    type="button"
                    onClick={() => {
                      if (s.number === 1) setCurrentStep(1);
                      if (s.number === 2 && name.trim()) setCurrentStep(2);
                      if (s.number === 3 && name.trim()) setCurrentStep(3);
                    }}
                    className={cn(
                      "flex items-center gap-2.5 p-2 rounded-xl text-left transition-all",
                      isCurrent
                        ? "bg-white dark:bg-[#1a2636] border border-[#5B8267]/40 shadow-sm"
                        : isDone
                        ? "bg-emerald-50/40 dark:bg-emerald-950/20 text-slate-600 dark:text-slate-400"
                        : "text-slate-400 dark:text-slate-500"
                    )}
                  >
                    <div
                      className={cn(
                        "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-colors",
                        isCurrent
                          ? "bg-[#5B8267] text-white"
                          : isDone
                          ? "bg-emerald-100 text-[#5B8267] dark:bg-emerald-900/50 dark:text-emerald-300"
                          : "bg-slate-200 dark:bg-slate-800 text-slate-500"
                      )}
                    >
                      {isDone ? <Check className="w-3.5 h-3.5" /> : s.number}
                    </div>
                    <div className="min-w-0 hidden sm:block">
                      <p
                        className={cn(
                          "text-xs font-bold truncate",
                          isCurrent
                            ? "text-[#5B8267] dark:text-emerald-400"
                            : "text-slate-700 dark:text-slate-300"
                        )}
                      >
                        {s.label}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">{s.sublabel}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Form Body - Step Content */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* STEP 1: FIRST NAME THE PACKAGE & TYPE OF PACKAGE */}
          {currentStep === 1 && (
            <div className="space-y-5 animate-fadeIn">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                <Tag className="w-4 h-4 text-[#5B8267]" />
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  {tier ? "Thông tin gói & Loại gói dịch vụ" : "Bước 1: Tên gói & Loại gói dịch vụ"}
                </h4>
              </div>

              {/* Package Name */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block mb-1.5">
                  Tên gói đăng ký *
                </label>
                <input
                  type="text"
                  required
                  placeholder="VD: Gói Immersion Pro, Gói Cơ Bản, Gói Chuyên Sâu..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#16212e] text-sm text-slate-800 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
                />
              </div>

              {/* Type of Package */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block mb-2">
                  Chọn loại gói (Package Type) *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {packageTypeOptions.map((type) => {
                    const isSelected = packageType === type.id;
                    return (
                      <button
                        key={type.id}
                        type="button"
                        onClick={() => setPackageType(type.id)}
                        className={cn(
                          "p-3 rounded-2xl border text-left transition-all",
                          isSelected
                            ? "border-[#5B8267] ring-2 ring-[#5B8267]/20 bg-emerald-50/30 dark:bg-emerald-950/20"
                            : "border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16212e] hover:border-slate-300"
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-slate-800 dark:text-white">
                            {type.name}
                          </p>
                          {isSelected && (
                            <CheckCircle2 className="w-4 h-4 text-[#5B8267] shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                          {type.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Short Description */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block mb-1.5">
                  Mô tả ngắn gọn về gói
                </label>
                <textarea
                  rows={2}
                  placeholder="Mô tả mục tiêu người học, giá trị cốt lõi của gói..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#16212e] text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267] resize-none"
                />
              </div>

              {/* Badge text */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block mb-1.5">
                  Huy hiệu / Tag nổi bật (Tùy chọn)
                </label>
                <input
                  type="text"
                  placeholder="VD: Phổ biến nhất, Tiết kiệm 25%, Mới..."
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#16212e] text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40"
                />
              </div>

              {/* Toggles */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <input
                    type="checkbox"
                    checked={isPopular}
                    onChange={(e) => setIsPopular(e.target.checked)}
                    className="w-4 h-4 text-[#5B8267] rounded border-slate-300 focus:ring-[#5B8267]"
                  />
                  <div>
                    <p className="text-xs font-bold text-slate-800 dark:text-white">
                      Đặt làm gói khuyến nghị chính (Popular)
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Gói này sẽ được phóng to nhẹ và gắn viền nổi bật trên bảng giá
                    </p>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="w-4 h-4 text-[#5B8267] rounded border-slate-300 focus:ring-[#5B8267]"
                  />
                  <div>
                    <p className="text-xs font-bold text-slate-800 dark:text-white">
                      Kích hoạt hiển thị cho học viên (Publish)
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Hiển thị gói này cho học viên chọn mua trên trang bảng giá
                    </p>
                  </div>
                </label>
              </div>
            </div>
          )}

          {/* STEP 2: SECOND ADD THE FEATURE AND LIMIT OF THAT PACKAGE */}
          {currentStep === 2 && (
            <div className="space-y-6 animate-fadeIn">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                <Layers className="w-4 h-4 text-[#5B8267]" />
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  {tier ? "Tính năng & Thiết lập hạn mức (Limits)" : "Bước 2: Thêm tính năng & Thiết lập hạn mức (Limits)"}
                </h4>
              </div>

              {/* Add feature input */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    Thêm tính năng / Quyền lợi ({features.length})
                  </label>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Bấm ô tích xanh để bật hiển thị tính năng (nếu không có tích xanh, quyền lợi sẽ không hiển thị trên mô tả gói)
                  </span>
                </div>

                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    placeholder="Nhập tính năng mới (VD: Xem video không giới hạn, Trợ lý AI 24/7...)"
                    value={newFeatureText}
                    onChange={(e) => setNewFeatureText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddFeature();
                      }
                    }}
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#16212e] text-sm text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
                  />
                  <button
                    type="button"
                    onClick={handleAddFeature}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#5B8267] text-white hover:bg-[#476852] transition-colors shrink-0 shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    Thêm
                  </button>
                </div>

                {/* Features List */}
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {features.length === 0 ? (
                    <div className="p-4 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 text-xs">
                      Chưa có tính năng nào. Hãy nhập vào ô phía trên để thêm.
                    </div>
                  ) : (
                    features.map((feat) => {
                      const isTicked =
                        feat.isEnabled !== undefined
                          ? feat.isEnabled
                          : (feat.isHighlighted ?? true);

                      return (
                        <div
                          key={feat.id}
                          className={cn(
                            "flex items-center gap-2.5 p-2.5 rounded-xl border transition-all",
                            isTicked
                              ? "border-[#5B8267]/40 bg-emerald-50/20 dark:bg-emerald-950/10"
                              : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 opacity-60"
                          )}
                        >
                          {/* Green Tick Button */}
                          <button
                            type="button"
                            onClick={() => handleToggleGreenTick(feat.id)}
                            title={
                              isTicked
                                ? "Tích xanh: Đang hiển thị trên mô tả gói (bấm để ẩn)"
                                : "Chưa có tích xanh: Không hiển thị trên mô tả gói (bấm để bật)"
                            }
                            className={cn(
                              "w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-all cursor-pointer",
                              isTicked
                                ? "bg-[#5B8267] text-white shadow-sm shadow-[#5B8267]/20 hover:bg-[#476852]"
                                : "border-2 border-slate-300 dark:border-slate-600 hover:border-[#5B8267] bg-white dark:bg-[#16212e]"
                            )}
                          >
                            {isTicked && <Check className="w-4 h-4 stroke-[2.5]" />}
                          </button>

                          <input
                            type="text"
                            value={feat.text}
                            onChange={(e) =>
                              handleFeatureTextChange(feat.id, e.target.value)
                            }
                            className={cn(
                              "flex-1 bg-transparent text-xs focus:outline-none transition-colors",
                              isTicked
                                ? "text-slate-800 dark:text-white font-medium"
                                : "text-slate-400 dark:text-slate-500 italic"
                            )}
                          />

                          {!isTicked && (
                            <span className="text-[10px] text-slate-400 bg-slate-200/60 dark:bg-slate-800 px-2 py-0.5 rounded-md shrink-0">
                              Không hiển thị
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => handleRemoveFeature(feat.id)}
                            className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors shrink-0"
                            title="Xóa quyền lợi này"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Core Limits of that package */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2 mb-3">
                  <Sliders className="w-4 h-4 text-[#5B8267]" />
                  <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    Hạn mức tài nguyên của gói (Limits)
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#16212e] border border-slate-200/80 dark:border-slate-800">
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                      Video học / tháng
                    </label>
                    <input
                      type="text"
                      placeholder="unlimited hoặc số"
                      value={maxVideos}
                      onChange={(e) => setMaxVideos(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111923] text-xs font-mono text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40"
                    />
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      VD: 20 hoặc unlimited
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#16212e] border border-slate-200/80 dark:border-slate-800">
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                      Hỏi trợ lý AI / ngày
                    </label>
                    <input
                      type="text"
                      placeholder="unlimited hoặc số"
                      value={aiQuestions}
                      onChange={(e) => setAiQuestions(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111923] text-xs font-mono text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40"
                    />
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      VD: 15 hoặc unlimited
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#16212e] border border-slate-200/80 dark:border-slate-800">
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                      Thẻ Flashcard SRS
                    </label>
                    <input
                      type="text"
                      placeholder="unlimited hoặc số"
                      value={srsCards}
                      onChange={(e) => setSrsCards(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111923] text-xs font-mono text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40"
                    />
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      VD: 50 hoặc unlimited
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: FINALLY PUT THE PRICE FOR IT */}
          {currentStep === 3 && (
            <div className="space-y-6 animate-fadeIn">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                <Calendar className="w-4 h-4 text-[#5B8267]" />
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  {tier ? "Thiết lập bảng giá & Chu kỳ thanh toán" : "Bước 3: Thiết lập bảng giá & Chu kỳ thanh toán"}
                </h4>
              </div>

              {/* Billing Cycles: Monthly and Yearly */}
              <div className="space-y-3">
                {billingCycles.map((cycle) => (
                  <div
                    key={cycle.cycle}
                    className={cn(
                      "p-4 rounded-2xl border transition-all space-y-3",
                      cycle.enabled
                        ? "border-[#5B8267]/40 bg-emerald-50/20 dark:bg-emerald-950/10"
                        : "border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 opacity-75"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          id={`cycle-toggle-${cycle.cycle}`}
                          checked={cycle.enabled}
                          onChange={() => handleToggleCycleEnabled(cycle.cycle)}
                          className="w-4 h-4 text-[#5B8267] rounded border-slate-300 focus:ring-[#5B8267] cursor-pointer"
                        />
                        <label
                          htmlFor={`cycle-toggle-${cycle.cycle}`}
                          className="text-sm font-bold text-slate-800 dark:text-white cursor-pointer"
                        >
                          Chu kỳ {cycle.label}
                        </label>
                      </div>
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded text-[11px] font-semibold",
                          cycle.enabled
                            ? "bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400"
                            : "bg-slate-200 dark:bg-slate-800 text-slate-500"
                        )}
                      >
                        {cycle.enabled ? "Đang áp dụng" : "Tạm tắt"}
                      </span>
                    </div>

                    {cycle.enabled && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200/60 dark:border-slate-800">
                        {/* Price input */}
                        <div>
                          <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
                            Mức giá ({cycle.periodSuffix})
                          </label>
                          <div className="relative">
                            <input
                              type="number"
                              min={0}
                              step={1000}
                              value={cycle.price}
                              onChange={(e) =>
                                handleUpdateCyclePrice(
                                  cycle.cycle,
                                  Number(e.target.value)
                                )
                              }
                              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#16212e] text-sm text-slate-800 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">
                              {currency}
                            </span>
                          </div>
                        </div>

                        {/* Yearly Discount */}
                        {cycle.cycle === "yearly" && (
                          <div>
                            <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
                              % Giảm giá khuyến mãi theo năm
                            </label>
                            <div className="relative">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={cycle.discountPercentage || 0}
                                onChange={(e) =>
                                  handleUpdateCycleDiscount(
                                    cycle.cycle,
                                    Number(e.target.value)
                                  )
                                }
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#16212e] text-sm text-slate-800 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">
                                %
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Price Summary Preview */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#151f2b] border border-slate-200 dark:border-slate-800">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Tóm tắt gói: {name || "(Chưa đặt tên)"}
                </p>
                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                  <span>Số quyền lợi đã cấu hình:</span>
                  <span className="font-bold text-[#5B8267] dark:text-emerald-400">
                    {features.length} quyền lợi
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 mt-1">
                  <span>Hạn mức video:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {maxVideos === "unlimited" ? "Không giới hạn" : `${maxVideos} video/tháng`}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Footer Action Buttons */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Hủy
            </button>

            {tier ? (
              /* EDIT MODE: Direct Save Changes button without wizard step constraints */
              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 text-sm font-bold rounded-xl text-white bg-[#5B8267] hover:bg-[#476852] shadow-md shadow-[#5B8267]/25 active:scale-98 transition-all"
                >
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>Lưu thay đổi</span>
                </button>
              </div>
            ) : (
              /* CREATE MODE: Guided 3-Step Wizard Navigation */
              <div className="flex items-center gap-3">
                {currentStep > 1 && (
                  <button
                    type="button"
                    onClick={() => setCurrentStep((prev) => (prev - 1) as WizardStep)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Quay lại
                  </button>
                )}

                {currentStep === 1 && (
                  <button
                    type="button"
                    onClick={handleNextFromStep1}
                    className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold rounded-xl text-white bg-[#5B8267] hover:bg-[#476852] shadow-sm shadow-[#5B8267]/20 transition-all"
                  >
                    <span>Tiếp tục: Tính năng & Hạn mức</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}

                {currentStep === 2 && (
                  <button
                    type="button"
                    onClick={handleNextFromStep2}
                    className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold rounded-xl text-white bg-[#5B8267] hover:bg-[#476852] shadow-sm shadow-[#5B8267]/20 transition-all"
                  >
                    <span>Tiếp tục: Thiết lập giá</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}

                {currentStep === 3 && (
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold rounded-xl text-white bg-[#5B8267] hover:bg-[#476852] shadow-sm shadow-[#5B8267]/20 transition-all"
                  >
                    <Check className="w-4 h-4" />
                    <span>Tạo gói mới</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
