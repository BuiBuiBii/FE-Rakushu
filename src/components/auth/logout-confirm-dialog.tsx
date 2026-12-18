"use client";

import { LogOut } from "lucide-react";

interface LogoutConfirmDialogProps {
  open: boolean;
  isLoggingOut?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function LogoutConfirmDialog({
  open,
  isLoggingOut = false,
  onCancel,
  onConfirm,
}: LogoutConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/55 backdrop-blur-[1px] animate-in fade-in duration-200"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isLoggingOut) onCancel();
      }}
    >
      <div
        className="w-full max-w-[480px] rounded-3xl bg-white dark:bg-[#151f28] border-2 border-slate-200 dark:border-slate-800 p-6 sm:p-7 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 text-center"
        role="dialog"
        aria-modal="true"
        aria-labelledby="logout-dialog-title"
        aria-describedby="logout-dialog-description"
      >
        <div className="w-14 h-14 rounded-2xl bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto shadow-xs">
          <LogOut className="w-7 h-7" />
        </div>

        <div className="space-y-1.5">
          <h2
            id="logout-dialog-title"
            className="text-lg font-black text-slate-900 dark:text-white"
          >
            Xác nhận đăng xuất?
          </h2>
          <p
            id="logout-dialog-description"
            className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed"
          >
            Bạn có chắc chắn muốn đăng xuất khỏi tài khoản của mình? Tiến độ học và chuỗi streak đã được lưu an toàn.
          </p>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoggingOut}
            className="flex-1 min-h-12 rounded-xl border-2 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-bold text-slate-700 dark:text-slate-200 cursor-pointer transition-all disabled:opacity-60"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoggingOut}
            className="flex-1 min-h-12 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold cursor-pointer shadow-md shadow-rose-600/25 transition-all active:scale-[0.98] disabled:opacity-60"
          >
            {isLoggingOut ? "Đang xử lý..." : "Đăng xuất ngay"}
          </button>
        </div>
      </div>
    </div>
  );
}
