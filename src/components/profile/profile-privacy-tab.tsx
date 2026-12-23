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
  Loader2,
  X,
  ShieldCheck,
} from "lucide-react";
import { UserProfile } from "@/types/profile";
import { cn } from "@/lib/utils";
import { authApi } from "@/api";
import { getApiErrorMessage } from "@/lib/api-error";

interface ProfilePrivacyTabProps {
  profile: UserProfile;
  isLoading?: boolean;
  isEditing?: boolean;
  currentPassword?: string;
  draftPassword?: string;
  draftConfirmPassword?: string;
  onDraftPasswordChange?: (val: string) => void;
  onDraftConfirmPasswordChange?: (val: string) => void;
  onToast?: (message: string) => void;
}

export const ProfilePrivacyTabSkeleton: React.FC = () => {
  return (
    <div className="w-full h-full">
      <div className="h-full bg-white dark:bg-[#151f28] rounded-3xl border-2 border-slate-300 dark:border-slate-800 p-6 md:p-7 shadow-xs flex flex-col justify-between gap-5 animate-pulse">
        <div className="space-y-5">
          {/* Header */}
          <div className="flex items-center justify-between pb-3.5 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-4 h-4 rounded bg-slate-200 dark:bg-slate-700" />
              <div className="h-4 w-52 rounded-md bg-slate-200 dark:bg-slate-700" />
            </div>
            <div className="h-5 w-24 rounded-full bg-slate-200/80 dark:bg-slate-700/80" />
          </div>

          <div className="space-y-4">
            {/* Email skeleton */}
            <div>
              <div className="h-3.5 w-32 rounded bg-slate-200 dark:bg-slate-700 mb-1.5" />
              <div className="h-11 w-full rounded-xl bg-slate-100 dark:bg-[#0e161e]/60" />
            </div>

            {/* Password skeleton */}
            <div>
              <div className="h-3.5 w-36 rounded bg-slate-200 dark:bg-slate-700 mb-1.5" />
              <div className="h-12 w-full rounded-xl bg-slate-100 dark:bg-[#0e161e]/60" />
            </div>
          </div>
        </div>

        {/* Logout row skeleton */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1.5">
            <div className="h-3.5 w-36 rounded bg-slate-200 dark:bg-slate-700" />
            <div className="h-3 w-64 max-w-full rounded bg-slate-100 dark:bg-slate-800" />
          </div>
          <div className="h-9 w-40 rounded-xl bg-slate-200/80 dark:bg-slate-700/80 shrink-0" />
        </div>
      </div>
    </div>
  );
};

export const ProfilePrivacyTab: React.FC<ProfilePrivacyTabProps> = ({
  profile,
  isLoading = false,
  isEditing = false,
  currentPassword = "••••••••••••",
  draftPassword = "",
  draftConfirmPassword = "",
  onDraftPasswordChange,
  onDraftConfirmPasswordChange,
  onToast,
}) => {
  const router = useRouter();

  // Trạng thái hiển thị modal đổi mật khẩu
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [currentPasswordInput, setCurrentPasswordInput] = useState("");
  const [newPasswordInput, setNewPasswordInput] = useState("");
  const [confirmPasswordInput, setConfirmPasswordInput] = useState("");

  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [changePasswordError, setChangePasswordError] = useState<string | null>(null);
  const [changePasswordSuccess, setChangePasswordSuccess] = useState(false);

  // Trạng thái hiển thị modal xác nhận đăng xuất
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleOpenChangePasswordModal = () => {
    setCurrentPasswordInput("");
    setNewPasswordInput("");
    setConfirmPasswordInput("");
    setChangePasswordError(null);
    setChangePasswordSuccess(false);
    setShowCurrentPass(false);
    setShowNewPass(false);
    setShowConfirmPass(false);
    setShowChangePasswordModal(true);
  };

  const handleCloseChangePasswordModal = () => {
    if (isChangingPassword) return;
    setShowChangePasswordModal(false);
    setChangePasswordError(null);
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangePasswordError(null);

    if (!currentPasswordInput.trim()) {
      setChangePasswordError("Vui lòng nhập mật khẩu hiện tại!");
      return;
    }

    if (!newPasswordInput) {
      setChangePasswordError("Vui lòng nhập mật khẩu mới!");
      return;
    }

    if (newPasswordInput.length < 6) {
      setChangePasswordError("Mật khẩu mới phải có tối thiểu 6 ký tự!");
      return;
    }

    if (newPasswordInput === currentPasswordInput) {
      setChangePasswordError("Mật khẩu mới không được trùng với mật khẩu hiện tại!");
      return;
    }

    if (newPasswordInput !== confirmPasswordInput) {
      setChangePasswordError("Mật khẩu xác nhận không khớp!");
      return;
    }

    setIsChangingPassword(true);

    try {
      await authApi.changePassword({
        currentPassword: currentPasswordInput,
        newPassword: newPasswordInput,
      });

      setChangePasswordSuccess(true);
      onToast?.("Đổi mật khẩu thành công!");

      setTimeout(() => {
        setShowChangePasswordModal(false);
        setCurrentPasswordInput("");
        setNewPasswordInput("");
        setConfirmPasswordInput("");
        setChangePasswordSuccess(false);
      }, 1200);
    } catch (err: unknown) {
      const msg = getApiErrorMessage(
        err,
        "Đổi mật khẩu thất bại. Vui lòng kiểm tra lại mật khẩu hiện tại!"
      );
      setChangePasswordError(msg);
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    onToast?.("Đang đăng xuất khỏi hệ thống...");
    try {
      await authApi.logout();
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      setShowLogoutConfirm(false);
      setIsLoggingOut(false);
      onToast?.("Đã đăng xuất thành công!");
      router.push("/login");
    }
  };

  if (isLoading) {
    return <ProfilePrivacyTabSkeleton />;
  }

  return (
    <div className="w-full h-full">
      {/* Card: THÔNG TIN ĐĂNG NHẬP & BẢO MẬT */}
      <div className="h-full bg-white dark:bg-[#151f28] rounded-3xl border-2 border-slate-300 dark:border-slate-800 p-6 md:p-7 shadow-xs flex flex-col justify-between gap-5 transition-all">
        <div className="space-y-5">
          {/* Header của bảng */}
          <div className="flex items-center justify-between pb-3.5 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <Lock className="w-4 h-4 text-[#5B8267]" />
              <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                Thông tin đăng nhập & Bảo mật
              </h3>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#f3f7f4] dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] border border-[#c7dccd] dark:border-[#7da78c]/50 flex items-center gap-1 shrink-0">
              <CheckCircle2 className="w-3 h-3" /> Đã xác thực
            </span>
          </div>

          <div className="space-y-4">
            {/* Hàng 1: Email */}
            <div>
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1.5">
                Địa chỉ Email liên kết
              </label>
              <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e]/80 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <span className="truncate">{profile.email || "minhhanh.nihon@rakushu.app"}</span>
                <span className="text-[11px] font-bold text-[#5B8267] dark:text-[#b5dec0] shrink-0">
                  Email chính
                </span>
              </div>
            </div>

            {/* Hàng 2: Placeholder Password & Reset Password */}
            <div>
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1.5">
                Mật khẩu tài khoản
              </label>

              <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e161e]/80 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono text-sm tracking-widest text-slate-700 dark:text-slate-300 select-none">
                    {currentPassword}
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium truncate">
                    (Đã mã hóa an toàn)
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleOpenChangePasswordModal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 hover:bg-slate-200/60 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors shadow-2xs shrink-0"
                >
                  <KeyRound className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]" />
                  Đặt lại mật khẩu
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Hàng 3: Tính năng Đăng xuất tài khoản */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border-2 border-rose-300 dark:border-rose-900/60 bg-rose-50/70 hover:bg-rose-100 dark:bg-rose-950/30 dark:hover:bg-rose-950/50 text-rose-600 dark:text-rose-400 font-bold text-xs transition-all active:scale-98 cursor-pointer shadow-2xs hover:shadow-xs self-start sm:self-auto shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>Đăng xuất tài khoản</span>
          </button>
        </div>
      </div>

      {/* Modal Popup: ĐỔI MẬT KHẨU TÀI KHOẢN (POST /api/auth/change-password) */}
      {showChangePasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#151f28] border-2 border-slate-200 dark:border-slate-800 p-6 sm:p-7 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            {/* Header Modal */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#5B8267]/15 dark:bg-[#5B8267]/20 border border-[#5B8267]/30 text-[#5B8267] dark:text-[#b5dec0] flex items-center justify-center shadow-xs">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    Đổi mật khẩu tài khoản
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Nhập mật khẩu hiện tại và mật khẩu mới
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseChangePasswordModal}
                disabled={isChangingPassword}
                className="w-8 h-8 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer transition-colors"
                title="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleChangePasswordSubmit} className="space-y-4">
              {/* Thông báo lỗi nếu có */}
              {changePasswordError && (
                <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-start gap-2.5 animate-in fade-in">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{changePasswordError}</span>
                </div>
              )}

              {/* Thông báo thành công */}
              {changePasswordSuccess && (
                <div className="p-3.5 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/30 text-[#3d654a] dark:text-[#b5dec0] text-xs font-semibold flex items-center gap-2.5 animate-in fade-in">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Đổi mật khẩu thành công!</span>
                </div>
              )}

              {/* Trường 1: Mật khẩu hiện tại */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                  Mật khẩu hiện tại <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPass ? "text" : "password"}
                    value={currentPasswordInput}
                    onChange={(e) => setCurrentPasswordInput(e.target.value)}
                    placeholder="Nhập mật khẩu đang sử dụng..."
                    disabled={isChangingPassword}
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 dark:border-slate-700 focus:border-[#5B8267] bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white font-medium text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#5B8267]/25 shadow-xs transition-all disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPass(!showCurrentPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer p-1"
                    title={showCurrentPass ? "Ẩn" : "Hiện"}
                  >
                    {showCurrentPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Trường 2: Mật khẩu mới */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                  Mật khẩu mới <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showNewPass ? "text" : "password"}
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự..."
                    disabled={isChangingPassword}
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 dark:border-slate-700 focus:border-[#5B8267] bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white font-medium text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#5B8267]/25 shadow-xs transition-all disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass(!showNewPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer p-1"
                    title={showNewPass ? "Ẩn" : "Hiện"}
                  >
                    {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Trường 3: Xác nhận mật khẩu mới */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                  Xác nhận mật khẩu mới <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPass ? "text" : "password"}
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    placeholder="Nhập lại mật khẩu mới..."
                    disabled={isChangingPassword}
                    className={cn(
                      "w-full px-3.5 py-2.5 pr-10 rounded-xl border bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white font-medium text-xs sm:text-sm focus:outline-none focus:ring-2 shadow-xs transition-all disabled:opacity-60",
                      confirmPasswordInput && newPasswordInput !== confirmPasswordInput
                        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-400/25"
                        : "border-slate-300 dark:border-slate-700 focus:border-[#5B8267] focus:ring-[#5B8267]/25"
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPass(!showConfirmPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer p-1"
                    title={showConfirmPass ? "Ẩn" : "Hiện"}
                  >
                    {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {confirmPasswordInput && newPasswordInput !== confirmPasswordInput && (
                  <span className="text-[11px] text-rose-500 font-semibold mt-1.5 block">
                    Mật khẩu xác nhận chưa khớp
                  </span>
                )}
                {confirmPasswordInput && newPasswordInput && newPasswordInput === confirmPasswordInput && (
                  <span className="text-[11px] text-[#5B8267] font-semibold mt-1.5 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Mật khẩu khớp
                  </span>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleCloseChangePasswordModal}
                  disabled={isChangingPassword}
                  className="flex-1 py-2.5 rounded-xl border-2 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer transition-all disabled:opacity-60"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isChangingPassword}
                  className="flex-1 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#496953] text-white text-xs font-bold cursor-pointer shadow-md shadow-[#5B8267]/25 transition-all active:scale-98 disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {isChangingPassword ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang cập nhật...</span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="w-4 h-4" />
                      <span>Cập nhật mật khẩu</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Popup xác nhận Đăng xuất */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#151f28] border-2 border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200 text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto shadow-xs">
              <LogOut className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                Xác nhận đăng xuất?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Bạn có chắc chắn muốn đăng xuất khỏi tài khoản của mình?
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
