"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Clock, Loader2, ShieldAlert, X } from "lucide-react";
import { SystemConfigurationDto } from "@/types/system-configuration";
import { formatConfigTitle, isSensitiveConfigKey } from "./config-helpers";

export interface PendingConfigUpdateAction {
  config: SystemConfigurationDto;
  groupName?: string | null;
  mode: "value" | "version";
  nextValue?: string;
  targetVersion?: number;
}

interface ConfigUpdateWarningModalProps {
  action: PendingConfigUpdateAction | null;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

const COUNTDOWN_SECONDS = 5;

export function ConfigUpdateWarningModal({
  action,
  isSubmitting,
  onCancel,
  onConfirm,
}: ConfigUpdateWarningModalProps) {
  const [countdown, setCountdown] = useState<number>(COUNTDOWN_SECONDS);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!action) {
      setCountdown(COUNTDOWN_SECONDS);
      return;
    }

    setCountdown(COUNTDOWN_SECONDS);
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [action]);

  if (!mounted || !action) return null;

  const { config, groupName, mode, nextValue, targetVersion } = action;
  const isSensitive = isSensitiveConfigKey(config.configKey);
  const currentValDisplay = isSensitive
    ? "••••••••••••••••••••"
    : config.configValue ?? "(rỗng)";
  const nextValDisplay = isSensitive
    ? "•••••••••••••••••••• (giá trị mới)"
    : nextValue ?? "(rỗng)";

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg rounded-2xl border border-amber-300/60 dark:border-amber-700/60 bg-white dark:bg-[#151f28] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
      >
        {/* Top Warning Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200/80 dark:border-amber-800/60">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Cảnh báo thay đổi cấu hình hệ thống
              </h3>
              <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
                Thao tác này sẽ cập nhật trực tiếp cấu hình đang vận hành của toàn hệ thống.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-amber-200/40 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 text-xs sm:text-sm">
          <div className="rounded-xl border border-rose-200/80 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 p-3.5 flex items-start gap-2.5 text-rose-800 dark:text-rose-200">
            <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed space-y-1">
              <p className="font-bold">Lưu ý quan trọng trước khi xác nhận:</p>
              <p>
                Việc thay đổi cấu hình hệ thống có thể ảnh hưởng ngay lập tức đến hoạt động của
                dịch vụ (AI Bedrock, lưu trữ S3, gửi Email SES, Azure Speech, xác thực JWT hoặc
                thanh toán VNPay). Vui lòng kiểm tra kỹ giá trị trước khi áp dụng.
              </p>
            </div>
          </div>

          {/* Target Config Summary */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0e161e] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-900 dark:text-white">
                {formatConfigTitle(config.configKey, groupName)}
              </span>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                Hiện tại: v{config.versionInUsed}
              </span>
            </div>

            {config.configKey && (
              <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 break-all">
                Key: {config.configKey}
              </p>
            )}

            {mode === "version" ? (
              <div className="pt-1 border-t border-slate-200 dark:border-slate-800 text-xs">
                <span className="text-slate-500 dark:text-slate-400">Hành động: </span>
                <span className="font-bold text-[#5B8267] dark:text-emerald-400">
                  Kích hoạt lại phiên bản v{targetVersion}
                </span>
              </div>
            ) : (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                <div>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">
                    Giá trị hiện tại (v{config.versionInUsed}):
                  </span>
                  <div className="rounded-lg bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 font-mono text-[11px] text-slate-600 dark:text-slate-300 max-h-20 overflow-y-auto whitespace-pre-wrap break-all">
                    {currentValDisplay}
                  </div>
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 block mb-0.5">
                    Giá trị mới (tạo phiên bản mới):
                  </span>
                  <div className="rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-300/70 dark:border-amber-700/60 px-2.5 py-1.5 font-mono text-[11px] text-slate-900 dark:text-slate-100 max-h-24 overflow-y-auto whitespace-pre-wrap break-all">
                    {nextValDisplay}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer with 5s countdown */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 px-5 py-3.5 bg-slate-50 dark:bg-[#0e161e] border-t border-slate-200 dark:border-slate-800">
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            {countdown > 0 ? (
              <span>
                Vui lòng chờ{" "}
                <strong className="font-mono text-amber-600 dark:text-amber-400">
                  {countdown}s
                </strong>{" "}
                để xác nhận thay đổi...
              </span>
            ) : (
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                Đã sẵn sàng xác nhận cập nhật.
              </span>
            )}
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
            >
              Hủy bỏ
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={countdown > 0 || isSubmitting}
              className="inline-flex items-center justify-center gap-1.5 min-w-[160px] px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-xs disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:text-slate-500 dark:disabled:text-slate-400 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang cập nhật...</span>
                </>
              ) : countdown > 0 ? (
                <span>Xác nhận ({countdown}s)</span>
              ) : (
                <span>Xác nhận cập nhật</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
