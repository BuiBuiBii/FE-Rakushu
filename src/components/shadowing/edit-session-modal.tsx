"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Pencil,
  X,
  Globe,
  Lock,
  Loader2,
  AlertCircle,
  Clock,
} from "lucide-react";
import toast from "react-hot-toast";
import { ShadowingSessionDto } from "@/types/shadowing-session";
import { cn } from "@/lib/utils";
import { getApiErrorMessage } from "@/lib/api-error";

export interface EditSessionSubmitData {
  title: string;
  visibility: "Public" | "Private";
  scheduledStartAt: string;
}

interface EditSessionModalProps {
  session: ShadowingSessionDto | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (sessionId: string, data: EditSessionSubmitData) => Promise<void>;
}

function toLocalDateTimeInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function resolveInitialDateTimeValue(iso?: string | null): string {
  if (iso) {
    const parsed = new Date(iso);
    if (!Number.isNaN(parsed.getTime())) {
      return toLocalDateTimeInputValue(parsed);
    }
  }
  return toLocalDateTimeInputValue(new Date(Date.now() + 10 * 60 * 1000));
}

export function EditSessionModal({
  session,
  isOpen,
  onClose,
  onSubmit,
}: EditSessionModalProps) {
  const [title, setTitle] = useState("");
  const [visibility, setVisibility] = useState<"Public" | "Private">("Public");
  const [scheduledTime, setScheduledTime] = useState("");
  const [initialScheduledTime, setInitialScheduledTime] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    title?: string;
    scheduledTime?: string;
  }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen || !session) return;
    const initialTime = resolveInitialDateTimeValue(session.scheduledStartAt);
    const normalizedVis =
      String(session.visibility || "").toLowerCase().trim() === "private"
        ? "Private"
        : "Public";

    setTitle(session.title || "");
    setVisibility(normalizedVis);
    setScheduledTime(initialTime);
    setInitialScheduledTime(initialTime);
    setFieldErrors({});
    setSubmitError(null);
  }, [isOpen, session]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || !session || typeof document === "undefined") {
    return null;
  }

  const handleQuickTime = (minutesFromNow: number) => {
    setScheduledTime(
      toLocalDateTimeInputValue(new Date(Date.now() + minutesFromNow * 60 * 1000))
    );
    setFieldErrors((prev) => ({ ...prev, scheduledTime: undefined }));
    if (submitError) setSubmitError(null);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;

    const nextErrors: { title?: string; scheduledTime?: string } = {};
    const cleanTitle = title.trim();

    if (!cleanTitle) {
      nextErrors.title = "Vui lòng nhập tiêu đề cho phòng luyện nói.";
    } else if (cleanTitle.length < 3) {
      nextErrors.title = "Tiêu đề phòng cần có ít nhất 3 ký tự.";
    } else if (cleanTitle.length > 100) {
      nextErrors.title = "Tiêu đề phòng không được vượt quá 100 ký tự.";
    }

    if (!scheduledTime) {
      nextErrors.scheduledTime = "Vui lòng chọn thời gian bắt đầu dự kiến.";
    } else {
      const parsedDate = new Date(scheduledTime);
      if (Number.isNaN(parsedDate.getTime())) {
        nextErrors.scheduledTime = "Thời gian bắt đầu không hợp lệ.";
      } else if (
        scheduledTime !== initialScheduledTime &&
        parsedDate.getTime() <= Date.now() + 30 * 1000
      ) {
        nextErrors.scheduledTime =
          "Thời gian bắt đầu dự kiến phải lớn hơn thời điểm hiện tại.";
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      toast.error(
        nextErrors.title ||
          nextErrors.scheduledTime ||
          "Vui lòng kiểm tra lại thông tin."
      );
      return;
    }

    try {
      setIsSubmitting(true);
      setSubmitError(null);
      await onSubmit(session.id, {
        title: cleanTitle,
        visibility,
        scheduledStartAt: new Date(scheduledTime).toISOString(),
      });
    } catch (err: unknown) {
      const msg = getApiErrorMessage(
        err,
        "Không thể cập nhật thông tin phòng. Vui lòng thử lại."
      );
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      onClick={() => !isSubmitting && onClose()}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-900/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Pencil className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                Cập nhật thông tin phòng
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Chỉ chỉnh sửa được khi phòng đang ở trạng thái Sắp diễn ra
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleFormSubmit} noValidate className="p-6 space-y-4">
          {/* Title */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Tiêu đề phòng luyện nói <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              disabled={isSubmitting}
              onChange={(e) => {
                setTitle(e.target.value);
                if (fieldErrors.title) {
                  setFieldErrors((prev) => ({ ...prev, title: undefined }));
                }
                if (submitError) setSubmitError(null);
              }}
              placeholder="Nhập tên phòng..."
              maxLength={120}
              className={cn(
                "w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2",
                fieldErrors.title
                  ? "border-rose-400 focus:ring-rose-400/50"
                  : "border-slate-200 dark:border-slate-700 focus:ring-[#5B8267]"
              )}
            />
            {fieldErrors.title && (
              <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                {fieldErrors.title}
              </p>
            )}
          </div>

          {/* Scheduled Start Time */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  Thời gian bắt đầu dự kiến <span className="text-rose-500">*</span>
                </span>
              </label>
              <div className="flex items-center gap-1">
                {[5, 15, 30].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleQuickTime(mins)}
                    className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors"
                  >
                    +{mins} phút
                  </button>
                ))}
              </div>
            </div>

            <input
              type="datetime-local"
              value={scheduledTime}
              disabled={isSubmitting}
              onChange={(e) => {
                setScheduledTime(e.target.value);
                if (fieldErrors.scheduledTime) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    scheduledTime: undefined,
                  }));
                }
                if (submitError) setSubmitError(null);
              }}
              className={cn(
                "w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2",
                fieldErrors.scheduledTime
                  ? "border-rose-400 focus:ring-rose-400/50"
                  : "border-slate-200 dark:border-slate-700 focus:ring-[#5B8267]"
              )}
            />
            {fieldErrors.scheduledTime && (
              <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                {fieldErrors.scheduledTime}
              </p>
            )}
          </div>

          {/* Visibility */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Chế độ hiển thị
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setVisibility("Public")}
                className={cn(
                  "flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all",
                  visibility === "Public"
                    ? "border-[#5B8267] bg-[#5B8267]/10 ring-1 ring-[#5B8267]/30"
                    : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                )}
              >
                <div
                  className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                    visibility === "Public"
                      ? "bg-[#5B8267] text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                  )}
                >
                  <Globe className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    Công khai
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    Mọi học viên có thể tham gia
                  </p>
                </div>
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setVisibility("Private")}
                className={cn(
                  "flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all",
                  visibility === "Private"
                    ? "border-[#5B8267] bg-[#5B8267]/10 ring-1 ring-[#5B8267]/30"
                    : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                )}
              >
                <div
                  className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                    visibility === "Private"
                      ? "bg-[#5B8267] text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                  )}
                >
                  <Lock className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    Riêng tư
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    Chỉ người được mời mới thấy
                  </p>
                </div>
              </button>
            </div>
          </div>

          {submitError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#5B8267] hover:bg-[#476952] disabled:opacity-50 transition-colors shadow-xs"
            >
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isSubmitting ? "Đang lưu..." : "Lưu thay đổi"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
