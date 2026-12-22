"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, ShieldAlert, CheckCircle2, AlertTriangle, Ban } from "lucide-react";
import { AdminUserAccount, AccountStatus } from "@/types/admin";
import { showTopToast } from "@/lib/toast-helper";
import { cn } from "@/lib/utils";

interface AccountStatusModalProps {
  isOpen: boolean;
  user: AdminUserAccount | null;
  onClose: () => void;
  onConfirm: (userId: string, newStatus: AccountStatus, reason?: string) => void;
}

export function AccountStatusModal({
  isOpen,
  user,
  onClose,
  onConfirm,
}: AccountStatusModalProps) {
  const [mounted, setMounted] = useState<boolean>(false);
  const [selectedStatus, setSelectedStatus] = useState<AccountStatus>("active");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (user) {
      setSelectedStatus(user.status);
    }
    setErrorMessage(null);
  }, [user, isOpen]);

  if (!isOpen || !user || !mounted) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (user.status === "banned" && selectedStatus === "active") {
      const msg = "Tài khoản này đã bị cấm, không thể đổi trạng thái";
      setErrorMessage(msg);
      showTopToast(msg, "error");
      return;
    }
    setErrorMessage(null);
    onConfirm(user.id, selectedStatus);
    onClose();
  };

  const statusOptions: {
    status: AccountStatus;
    title: string;
    description: string;
    icon: typeof CheckCircle2;
    activeBorder: string;
    activeBg: string;
    iconColor: string;
  }[] = [
      {
        status: "active",
        title: "Hoạt động",
        description: "Cho phép người dùng đăng nhập và sử dụng toàn bộ tính năng bình thường.",
        icon: CheckCircle2,
        activeBorder: "border-[#5B8267] dark:border-[#7da78c] ring-2 ring-[#5B8267]/25 dark:ring-[#7da78c]/35",
        activeBg: "bg-[#5B8267]/10 dark:bg-[#5B8267]/20",
        iconColor: "text-[#5B8267] dark:text-[#b5dec0]",
      },
      {
        status: "suspended",
        title: "Tạm khóa",
        description: "Tạm ngưng quyền truy cập của người dùng để xác minh hoặc cảnh cáo.",
        icon: AlertTriangle,
        activeBorder: "border-amber-500 ring-2 ring-amber-500/20",
        activeBg: "bg-amber-50/50 dark:bg-amber-950/20",
        iconColor: "text-amber-500",
      },
      {
        status: "banned",
        title: "Đã khóa",
        description: "Khóa tài khoản vĩnh viễn do vi phạm nghiêm trọng quy định nền tảng.",
        icon: Ban,
        activeBorder: "border-rose-500 ring-2 ring-rose-500/20",
        activeBg: "bg-rose-50/50 dark:bg-rose-950/20",
        iconColor: "text-rose-500",
      },
    ];

  return createPortal(
    <div className="fixed inset-0 z-[9999] w-screen h-screen bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
      <div className="relative w-full max-w-lg bg-white dark:bg-[#121c27] rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-scaleUp">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0]">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800 dark:text-white">
                Cập nhật trạng thái tài khoản
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {user.name} • {user.email}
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
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {errorMessage && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-xs font-semibold text-rose-700 dark:text-rose-300">
              <Ban className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
              <span>{errorMessage}</span>
            </div>
          )}
          {user.status === "unverified" && selectedStatus === "unverified" && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/60 text-xs font-medium text-sky-700 dark:text-sky-300">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-sky-500" />
              <span>Tài khoản này đang ở trạng thái <strong>Chưa xác thực</strong>. Vui lòng chọn trạng thái mới bên dưới nếu muốn thay đổi.</span>
            </div>
          )}
          {/* Status Selection */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Chọn trạng thái mới
            </label>
            <div className="space-y-2">
              {statusOptions.map((opt) => {
                const Icon = opt.icon;
                const isCurrent = selectedStatus === opt.status;

                return (
                  <label
                    key={opt.status}
                    onClick={() => {
                      setSelectedStatus(opt.status);
                      setErrorMessage(null);
                    }}
                    className={cn(
                      "flex items-start gap-3.5 p-3.5 rounded-2xl border cursor-pointer transition-all",
                      isCurrent
                        ? `${opt.activeBorder} ${opt.activeBg}`
                        : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-[#16212e]"
                    )}
                  >
                    <input
                      type="radio"
                      name="accountStatus"
                      value={opt.status}
                      checked={isCurrent}
                      onChange={() => {
                        setSelectedStatus(opt.status);
                        setErrorMessage(null);
                      }}
                      className="sr-only"
                    />
                    <div className={cn("p-1.5 rounded-lg shrink-0 mt-0.5", opt.iconColor)}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 dark:text-white">
                        {opt.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                        {opt.description}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={selectedStatus === "unverified"}
              className={cn(
                "px-5 py-2 text-sm font-semibold rounded-xl text-white shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed",
                selectedStatus === "active"
                  ? "bg-[#5B8267] hover:bg-[#4b6d55] dark:bg-[#5B8267] dark:hover:bg-[#6b9678] shadow-[#5B8267]/25"
                  : selectedStatus === "suspended"
                    ? "bg-amber-600 hover:bg-amber-700 shadow-amber-500/20"
                    : "bg-rose-600 hover:bg-rose-700 shadow-rose-500/20"
              )}
            >
              Lưu trạng thái
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

