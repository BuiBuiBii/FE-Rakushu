"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X,
  CreditCard,
  Check,
  AlertCircle,
  Loader2,
  Calendar,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { AdminSubscriptionTier } from "@/types/admin-subscription";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { getApiErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/utils";

interface TierEditModalProps {
  isOpen: boolean;
  tier: AdminSubscriptionTier | null; // null = tạo mới
  onClose: () => void;
  onSave: (tier: AdminSubscriptionTier) => Promise<void> | void;
}

const BILLING_CYCLE_OPTIONS = [
  { value: "Weekly", label: "Hàng tuần", desc: "Tính phí mỗi tuần một lần" },
  { value: "Monthly", label: "Hàng tháng", desc: "Tính phí mỗi tháng một lần" },
];

export function TierEditModal({
  isOpen,
  tier,
  onClose,
  onSave,
}: TierEditModalProps) {
  const [mounted, setMounted] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form states mapping directly to POST /api/plans & PUT /api/plans/{id}
  const [code, setCode] = useState<string>("");
  const [name, setName] = useState<string>("");
  const [japaneseName, setJapaneseName] = useState<string>("");
  const [price, setPrice] = useState<number>(0);
  const [currency, setCurrency] = useState<string>("VND");
  const [billingCycle, setBillingCycle] = useState<string>("Monthly");
  const [isActive, setIsActive] = useState<boolean>(true);
  const [description, setDescription] = useState<string>("");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setErrorMessage(null);
      setIsSubmitting(false);

      if (tier) {
        // Edit Mode
        setCode(tier.code || tier.packageType || "");
        setName(tier.name || "");
        setJapaneseName(tier.japaneseName || tier.badge || "");
        setPrice(tier.price ?? tier.billingCycles?.[0]?.price ?? 0);
        setCurrency(tier.currency === "₫" ? "VND" : tier.currency || "VND");
        setBillingCycle(
          tier.billingCycle?.toLowerCase() === "weekly" ? "Weekly" : "Monthly"
        );
        setIsActive(tier.isActive ?? true);
        setDescription(tier.description || "");
      } else {
        // Create Mode
        setCode("");
        setName("");
        setJapaneseName("");
        setPrice(0);
        setCurrency("VND");
        setBillingCycle("Monthly");
        setIsActive(true);
        setDescription("");
      }
    }
  }, [tier, isOpen]);

  if (!isOpen || !mounted) return null;

  const formatPriceVND = (value: number) => {
    return new Intl.NumberFormat("vi-VN").format(value) + " " + currency;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!tier && !code.trim()) {
      setErrorMessage("Vui lòng nhập Mã gói.");
      return;
    }

    if (!name.trim()) {
      setErrorMessage("Vui lòng nhập Tên gói.");
      return;
    }

    if (price < 0) {
      setErrorMessage("Giá gói không được nhỏ hơn 0.");
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);

      const savedTier: AdminSubscriptionTier = {
        id: tier?.id || "",
        code: (code || tier?.code || name).toUpperCase().replace(/\s+/g, "_"),
        name: name.trim(),
        japaneseName: japaneseName.trim(),
        badge: japaneseName.trim() || undefined,
        packageType: (code || tier?.code || name).toUpperCase().replace(/\s+/g, "_"),
        description: description.trim(),
        isPopular: tier?.isPopular ?? false,
        isActive,
        price: Number(price),
        currency,
        billingCycle,
        billingCycles: [
          {
            cycle: "monthly",
            label: billingCycle === "Weekly" ? "Hàng tuần" : "Hàng tháng",
            periodSuffix: billingCycle === "Weekly" ? "/ tuần" : "/ tháng",
            enabled: true,
            price: Number(price),
          },
        ],
        features: tier?.features || [],
        limits: tier?.limits || {
          maxVideosPerMonth: "unlimited",
          aiQuestionsPerDay: "unlimited",
          srsCardsLimit: "unlimited",
        },
        updatedAt: new Date().toISOString().split("T")[0],
      };

      await onSave(savedTier);
      onClose();
    } catch (err: any) {
      console.error("Lỗi khi gửi form gói:", err);
      setErrorMessage(
        getApiErrorMessage(err, "Đã có lỗi xảy ra khi lưu gói dịch vụ.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white dark:bg-[#151f2b] rounded-3xl w-full max-w-3xl max-h-[95vh] shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-[#5B8267]/15 dark:bg-[#5B8267]/25 flex items-center justify-center text-[#5B8267] dark:text-[#b5dec0]">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                {tier ? "Chỉnh sửa gói dịch vụ" : "Tạo gói đăng ký mới"}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {tier
                  ? `Cập nhật thông tin chi tiết gói ${tier.name}`
                  : "Điền các thông tin gói cước để tạo mới theo API hệ thống"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-3.5 space-y-3">
          {errorMessage && (
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Code, Name & Japanese Name Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Code (Only required/editable on Create) */}
            <div>
              <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1 uppercase tracking-wider">
                Mã gói {!tier && <span className="text-rose-500">*</span>}
              </label>
              <input
                type="text"
                disabled={!!tier}
                required={!tier}
                placeholder="VD: HAJIME, STANDARD..."
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s+/g, "_"))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#16212e] text-xs font-mono font-bold uppercase text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 disabled:opacity-60 disabled:cursor-not-allowed"
              />
              <p className="text-[10px] text-slate-400 mt-1 leading-tight">
                {tier
                  ? "Không thể thay đổi sau khi tạo."
                  : "Chữ hoa, không dấu cách."}
              </p>
            </div>

            {/* Name */}
            <div>
              <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1 uppercase tracking-wider">
                Tên gói <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="VD: Hajime, Gói Cơ Bản..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#16212e] text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40"
              />
            </div>

            {/* Japanese Name */}
            <div>
              <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1 uppercase tracking-wider">
                Tên tiếng Nhật
              </label>
              <input
                type="text"
                placeholder="VD: 初め, 標準, 上級..."
                value={japaneseName}
                onChange={(e) => setJapaneseName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#16212e] text-xs font-medium text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40"
              />
              <p className="text-[10px] text-slate-400 mt-1 leading-tight">
                Huy hiệu Kanji bên cạnh tên (VD: 初め).
              </p>
            </div>
          </div>

          {/* Price, Currency & Billing Cycle */}
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              {/* Price (7 cols) */}
              <div className="sm:col-span-7">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    Giá gói <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] font-semibold text-[#5B8267] dark:text-[#b5dec0] truncate">
                    {price === 0 ? "Gói miễn phí (0 VND)" : `Bằng chữ: ${formatPriceVND(price)}`}
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    required
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full pl-3 pr-14 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#16212e] text-sm font-mono font-black text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    {currency}
                  </span>
                </div>
              </div>

              {/* Currency (5 cols) */}
              <div className="sm:col-span-5">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1 uppercase tracking-wider">
                  Tiền tệ
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#16212e] text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40"
                >
                  <option value="VND">VND - Việt Nam Đồng</option>
                  <option value="USD">USD - Đô la Mỹ</option>
                  <option value="JPY">JPY - Yên Nhật</option>
                </select>
              </div>
            </div>

            {/* Billing Cycle Row */}
            <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800">
              <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1.5 uppercase tracking-wider">
                Chu kỳ thanh toán <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {BILLING_CYCLE_OPTIONS.map((opt) => {
                  const isSelected = billingCycle.toLowerCase() === opt.value.toLowerCase();
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setBillingCycle(opt.value)}
                      className={cn(
                        "px-3 py-2 rounded-xl border text-left transition-all",
                        isSelected
                          ? "border-[#5B8267] dark:border-[#7da78c] bg-[#5B8267]/10 dark:bg-[#5B8267]/25 ring-2 ring-[#5B8267]/20 dark:ring-[#7da78c]/30"
                          : "border-slate-200 dark:border-slate-700 bg-white dark:bg-[#16212e] hover:border-slate-300"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800 dark:text-white">
                          {opt.label}
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]" />}
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1 uppercase tracking-wider">
              Mô tả chi tiết gói
            </label>
            <RichTextEditor
              value={description}
              onChange={setDescription}
              placeholder="Mô tả mục tiêu người học, giá trị cốt lõi của gói..."
              compact
              minHeight="68px"
              maxHeight="130px"
            />
          </div>

          {/* IsActive Toggle */}
          <div>
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#111923]">
              <div className="flex items-center gap-2.5 min-w-0">
                <ShieldCheck
                  className={cn(
                    "w-4 h-4 shrink-0 transition-colors",
                    isActive ? "text-[#5B8267] dark:text-[#b5dec0]" : "text-slate-400"
                  )}
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Kích hoạt gói dịch vụ
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isActive
                      ? "Học viên có thể nhìn thấy và đăng ký gói dịch vụ này trên hệ thống"
                      : "Tạm ẩn gói dịch vụ này khỏi danh sách hiển thị cho học viên"}
                  </p>
                </div>
              </div>

              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#5B8267]"></div>
              </label>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100 dark:border-slate-800 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-[#5B8267] hover:bg-[#476852] text-white transition-all flex items-center gap-2 shadow-sm shadow-[#5B8267]/25 disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              <span>{tier ? "Lưu thay đổi" : "Tạo gói đăng ký"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
