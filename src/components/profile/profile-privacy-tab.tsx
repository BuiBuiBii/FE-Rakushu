"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  CheckCircle2,
  Lock,
  LogOut,
  AlertTriangle,
  KeyRound,
} from "lucide-react";
import { UserProfile } from "@/types/profile";
import { cn } from "@/lib/utils";

interface ProfilePrivacyTabProps {
  profile: UserProfile;
  isEditing?: boolean;
  currentPassword?: string;
  draftPassword?: string;
  draftConfirmPassword?: string;
  onDraftPasswordChange?: (val: string) => void;
  onDraftConfirmPasswordChange?: (val: string) => void;
  onToast?: (message: string) => void;
}

export const ProfilePrivacyTab: React.FC<ProfilePrivacyTabProps> = ({
  profile,
  isEditing = false,
  currentPassword = "Rakushu@2026#",
  draftPassword = "",
  draftConfirmPassword = "",
  onDraftPasswordChange,
  onDraftConfirmPasswordChange,
  onToast,
}) => {
  const router = useRouter();

  // Trạng thái ẩn/hiện mật khẩu chế độ xem
  const [showPassword, setShowPassword] = useState(false);

  // Trạng thái ẩn/hiện mật khẩu chế độ chỉnh sửa
  const [showDraftPass, setShowDraftPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  // Trạng thái hiển thị modal xác nhận đăng xuất
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = () => {
    setIsLoggingOut(true);
    onToast?.("Đang đăng xuất khỏi hệ thống...");
    setTimeout(() => {
      setShowLogoutConfirm(false);
      setIsLoggingOut(false);
      onToast?.("Đã đăng xuất thành công!");
      router.push("/login");
    }, 600);
  };

  return (
    <div className="w-full">
      {/* Card: THÔNG TIN ĐĂNG NHẬP & BẢO MẬT */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-300 dark:border-slate-800 p-6 md:p-7 shadow-xs space-y-5 transition-all">
        {/* Header của bảng */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-[#5B8267]" />
            <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
              Thông tin đăng nhập
            </h3>
          </div>
          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> Đã xác thực
          </span>
        </div>

        <div className="space-y-4">
          {/* Hàng 1: Địa chỉ Email liên kết */}
          <div>
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1.5">
              Địa chỉ Email liên kết
            </label>
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <span>{profile.email || "minhhanh.nihon@rakushu.app"}</span>
              <span className="text-[11px] font-bold text-[#5B8267]">Email chính</span>
            </div>
          </div>

          {/* Hàng 2: Mật khẩu (Khi ấn Chỉnh sửa hồ sơ -> Đổi sang Mật khẩu và Xác nhận mật khẩu) */}
          {isEditing ? (
            <div className="space-y-3 p-4 sm:p-5 rounded-2xl bg-slate-50/90 dark:bg-slate-800/50 border-2 border-[#5B8267]/30 transition-all">
              <div className="flex items-center gap-2 mb-1">
                <KeyRound className="w-4 h-4 text-[#5B8267]" />
                <span className="text-xs font-bold text-[#5B8267] dark:text-[#7ba989]">
                  Chỉnh sửa mật khẩu tài khoản
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Ô 1: Mật khẩu mới */}
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                    Mật khẩu mới
                  </label>
                  <div className="relative">
                    <input
                      type={showDraftPass ? "text" : "password"}
                      value={draftPassword}
                      onChange={(e) => onDraftPasswordChange?.(e.target.value)}
                      placeholder="Nhập mật khẩu mới..."
                      className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 dark:border-slate-700 focus:border-[#5B8267] bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#5B8267]/25 shadow-xs transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowDraftPass(!showDraftPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer p-1"
                      title={showDraftPass ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    >
                      {showDraftPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Ô 2: Xác nhận mật khẩu */}
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                    Xác nhận mật khẩu
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPass ? "text" : "password"}
                      value={draftConfirmPassword}
                      onChange={(e) => onDraftConfirmPasswordChange?.(e.target.value)}
                      placeholder="Nhập lại mật khẩu..."
                      className={cn(
                        "w-full px-3.5 py-2.5 pr-10 rounded-xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium text-xs sm:text-sm focus:outline-none focus:ring-2 shadow-xs transition-all",
                        draftConfirmPassword && draftPassword !== draftConfirmPassword
                          ? "border-rose-400 focus:border-rose-500 focus:ring-rose-400/25"
                          : "border-slate-300 dark:border-slate-700 focus:border-[#5B8267] focus:ring-[#5B8267]/25"
                      )}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPass(!showConfirmPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer p-1"
                      title={showConfirmPass ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    >
                      {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {draftConfirmPassword && draftPassword !== draftConfirmPassword && (
                    <span className="text-[11px] text-rose-500 font-semibold mt-1.5 block">
                      Mật khẩu xác nhận chưa khớp
                    </span>
                  )}
                  {draftConfirmPassword && draftPassword && draftPassword === draftConfirmPassword && (
                    <span className="text-[11px] text-[#5B8267] font-semibold mt-1.5 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Mật khẩu khớp
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div>
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1.5">
                Mật khẩu
              </label>
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <span className="font-mono text-sm tracking-widest text-slate-700 dark:text-slate-300 select-none">
                  {showPassword ? currentPassword : "••••••••••••"}
                </span>

                {/* Nút bấm để ẩn / hiện mật khẩu */}
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg hover:bg-slate-200/50 dark:hover:bg-slate-700 transition-colors cursor-pointer flex items-center gap-1.5"
                  title={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {showPassword ? "Ẩn" : "Hiện"}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Hàng 3: Tính năng Đăng xuất tài khoản */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-black text-slate-800 dark:text-slate-200 block">
                Phiên đăng nhập tài khoản
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Đăng xuất để đảm bảo an toàn nếu bạn đang sử dụng thiết bị công cộng.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border-2 border-rose-300 dark:border-rose-900/60 bg-rose-50/70 hover:bg-rose-100 dark:bg-rose-950/30 dark:hover:bg-rose-950/50 text-rose-600 dark:text-rose-400 font-bold text-xs transition-all active:scale-98 cursor-pointer shadow-2xs hover:shadow-xs self-start sm:self-auto"
            >
              <LogOut className="w-4 h-4" />
              <span>Đăng xuất tài khoản</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modal Popup xác nhận Đăng xuất */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200 text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto shadow-xs">
              <LogOut className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                Xác nhận đăng xuất?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Bạn có chắc chắn muốn đăng xuất khỏi tài khoản của mình? Tiến độ học và chuỗi streak đã được lưu an toàn.
              </p>
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                disabled={isLoggingOut}
                className="flex-1 py-2.5 rounded-xl border-2 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer transition-all"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer shadow-md shadow-rose-600/25 transition-all active:scale-98 disabled:opacity-60"
              >
                {isLoggingOut ? "Đang xử lý..." : "Đăng xuất ngay"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
