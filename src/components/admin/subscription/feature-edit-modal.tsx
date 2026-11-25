"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Check,
  AlertCircle,
  Loader2,
  Sparkles,
  ShieldCheck,
  Code2,
} from "lucide-react";
import {
  PlanFeature,
  CreateFeatureRequest,
  UpdateFeatureRequest,
} from "@/types/plan";
import { cn } from "@/lib/utils";

interface FeatureEditModalProps {
  isOpen: boolean;
  feature: PlanFeature | null; // null = Tạo mới, != null = Sửa
  onClose: () => void;
  onSave: (
    payload: CreateFeatureRequest | UpdateFeatureRequest,
    featureId?: string
  ) => Promise<void>;
}

export function FeatureEditModal({
  isOpen,
  feature,
  onClose,
  onSave,
}: FeatureEditModalProps) {
  const [mounted, setMounted] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form states matching POST /api/features & PUT /api/features/{id}
  const [code, setCode] = useState<string>("");
  const [name, setName] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [isActive, setIsActive] = useState<boolean>(true);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setErrorMessage(null);
      setIsSubmitting(false);

      if (feature) {
        // Edit mode: Code cannot be changed
        setCode(feature.code || "");
        setName(feature.name || "");
        setDescription(feature.description || "");
        setIsActive(feature.isActive ?? true);
      } else {
        // Create mode
        setCode("");
        setName("");
        setDescription("");
        setIsActive(true);
      }
    }
  }, [feature, isOpen]);

  if (!isOpen || !mounted) return null;

  const isEditMode = !!feature;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isEditMode && !code.trim()) {
      setErrorMessage("Vui lòng nhập Mã tính năng (Code).");
      return;
    }

    if (!name.trim()) {
      setErrorMessage("Vui lòng nhập Tên tính năng (Name).");
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);

      if (isEditMode) {
        const payload: UpdateFeatureRequest = {
          name: name.trim(),
          isActive,
          description: description.trim() || undefined,
        };
        await onSave(payload, feature.id);
      } else {
        const payload: CreateFeatureRequest = {
          code: code.trim().toUpperCase().replace(/\s+/g, "_"),
          name: name.trim(),
          isActive,
          description: description.trim() || undefined,
        };
        await onSave(payload);
      }

      onClose();
    } catch (err: any) {
      console.error("Lỗi khi lưu tính năng:", err);
      const errMsg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        err?.message ||
        "Đã xảy ra lỗi khi lưu tính năng. Vui lòng thử lại.";
      setErrorMessage(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="w-full max-w-md bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-[#111923]/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#5B8267]/15 dark:bg-[#5B8267]/20 flex items-center justify-center text-[#5B8267] dark:text-emerald-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {isEditMode ? "Chỉnh sửa tính năng" : "Tạo tính năng mới"}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isEditMode ? `Cập nhật tính năng "${feature.name}"` : "Định nghĩa tính năng mới trong hệ thống"}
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4.5">
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 flex items-start gap-2.5 text-rose-700 dark:text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Code */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Mã tính năng (Code) <span className="text-rose-500">*</span>
              </label>
              {isEditMode && (
                <span className="text-[10px] font-medium text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                  Không thể thay đổi mã
                </span>
              )}
            </div>

            <div className="relative">
              <Code2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                disabled={isEditMode}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="VD: VIDEO, CHAT, QUIZ, CHARACTER..."
                className={cn(
                  "w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111923] text-sm text-slate-900 dark:text-white font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:border-[#5B8267]",
                  isEditMode && "bg-slate-100 dark:bg-slate-800/60 text-slate-500 cursor-not-allowed"
                )}
              />
            </div>
            <p className="text-[11px] text-slate-400">
              Mã định danh duy nhất dùng cho logic kiểm tra quyền trong hệ thống.
            </p>
          </div>

          {/* Name */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Tên tính năng (Name) <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Xem video bài học tương tác, Trợ lý AI..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111923] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:border-[#5B8267]"
            />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Mô tả chi tiết (Description)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả quyền lợi hoặc chức năng mà tính năng này cung cấp cho học viên..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111923] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:border-[#5B8267] resize-none"
            />
          </div>

          {/* Active status */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className={cn("w-5 h-5", isActive ? "text-[#5B8267] dark:text-[#b5dec0]" : "text-slate-400")} />
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Kích hoạt tính năng
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isActive ? "Tính năng đang khả dụng để gán vào các gói" : "Tạm vô hiệu hóa tính năng này"}
                  </div>
                </div>
              </div>

              <label className="relative inline-flex items-center cursor-pointer">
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
        </form>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-[#111923]/60 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-[#5B8267] hover:bg-[#476852] rounded-xl transition-colors shadow-sm disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Đang lưu...</span>
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>{isEditMode ? "Cập nhật tính năng" : "Tạo tính năng"}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
