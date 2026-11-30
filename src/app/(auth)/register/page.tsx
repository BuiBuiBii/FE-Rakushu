"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, AlertCircle, Loader2 } from "lucide-react";
import { AuthPreviewPanel } from "@/components/auth/auth-preview-panel";
import { authApi } from "@/api";
import { getApiErrorMessage, isDuplicateEmailError } from "@/lib/api-error";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isEmailDuplicate, setIsEmailDuplicate] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setErrorMessage(null);
    setIsEmailDuplicate(false);

    if (!name.trim()) {
      setErrorMessage("Vui lòng nhập họ và tên của bạn!");
      return;
    }

    const emailTrimmed = email.trim();
    if (!emailTrimmed) {
      setErrorMessage("Vui lòng nhập địa chỉ email của bạn!");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailTrimmed)) {
      setErrorMessage("Vui lòng nhập địa chỉ email hợp lệ!");
      return;
    }

    if (!password) {
      setErrorMessage("Vui lòng nhập mật khẩu!");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Mật khẩu xác nhận không khớp!");
      return;
    }

    setIsLoading(true);

    try {
      await authApi.register({
        fullName: name.trim(),
        email: emailTrimmed,
        password,
      });

      // Lưu tạm thời thông tin trong sessionStorage để tự động đăng nhập ngầm sau khi xác thực OTP
      if (typeof window !== "undefined") {
        sessionStorage.setItem(
          "rakushu_temp_auth",
          JSON.stringify({ email: emailTrimmed, password, fullName: name.trim() })
        );
      }

      // Đăng ký thành công -> giữ trạng thái loading trong lúc chuyển sang trang xác thực mã email
      router.push(
        `/verify-email?email=${encodeURIComponent(emailTrimmed)}&name=${encodeURIComponent(name.trim())}`
      );
    } catch (err: unknown) {
      const msg = getApiErrorMessage(
        err,
        "Đăng ký không thành công. Vui lòng kiểm tra lại thông tin hoặc thử lại sau!"
      );
      if (isDuplicateEmailError(msg)) {
        setIsEmailDuplicate(true);
        setErrorMessage(null);
      } else {
        setErrorMessage(msg);
        setIsEmailDuplicate(false);
      }
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-screen w-full bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Left Column: Register Form */}
      <div className="w-full lg:w-1/2 bg-white dark:bg-slate-900 flex flex-col p-8 sm:p-12 lg:p-16 border-r border-slate-100 dark:border-slate-800/80 justify-center">
        <div className="max-w-[460px] w-full mx-auto py-6">
          {/* Brand Logo */}
          <div className="mb-10">
            <Logo href="/" size="lg" />
          </div>

          {/* Title & Subtitle */}
          <div className="mb-8">
            <h1 className="text-[28px] font-bold text-slate-900 dark:text-white tracking-tight mb-1.5">
              Tạo tài khoản mới
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-normal">
              Đăng ký để trải nghiệm thụ đắc tiếng Nhật
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMessage && (
              <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in duration-200">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div>
              <label
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                htmlFor="name"
              >
                Họ và tên
              </label>
              <input
                id="name"
                name="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isLoading}
                placeholder="Nguyễn Văn A"
                className="w-full px-4 py-3 rounded-2xl bg-slate-100/90 dark:bg-slate-800/90 border-0 text-slate-800 dark:text-slate-100 text-sm focus:ring-2 focus:ring-[#5B8267]/40 dark:focus:ring-emerald-500/40 focus:bg-white dark:focus:bg-slate-800 transition-all placeholder:text-slate-400 outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                required
              />
            </div>

            <div>
              <label
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                htmlFor="email"
              >
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (isEmailDuplicate) setIsEmailDuplicate(false);
                  if (errorMessage) setErrorMessage(null);
                }}
                disabled={isLoading}
                placeholder="Email"
                className={`w-full px-4 py-3 rounded-2xl bg-slate-100/90 dark:bg-slate-800/90 border text-slate-800 dark:text-slate-100 text-sm transition-all placeholder:text-slate-400 outline-none disabled:opacity-60 disabled:cursor-not-allowed ${
                  isEmailDuplicate
                    ? "border-rose-400 dark:border-rose-500 ring-2 ring-rose-400/20 bg-rose-50/20 dark:bg-rose-950/20"
                    : "border-transparent focus:ring-2 focus:ring-[#5B8267]/40 dark:focus:ring-emerald-500/40 focus:bg-white dark:focus:bg-slate-800"
                }`}
                required
              />
              {isEmailDuplicate && (
                <div className="mt-1.5 text-xs text-rose-600 dark:text-rose-400 flex flex-wrap items-center gap-1 font-medium animate-in fade-in duration-200">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-500" />
                  <span>Email này đã được sử dụng.</span>
                  <Link
                    href={`/login?email=${encodeURIComponent(email.trim())}`}
                    className="text-[#5B8267] dark:text-emerald-400 font-semibold hover:underline inline-flex items-center gap-0.5 ml-1"
                  >
                    Đăng nhập ngay →
                  </Link>
                </div>
              )}
            </div>

            <div>
              <label
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                htmlFor="password"
              >
                Mật khẩu
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  placeholder="Mật khẩu"
                  className="w-full pl-4 pr-11 py-3 rounded-2xl bg-slate-100/90 dark:bg-slate-800/90 border-0 text-slate-800 dark:text-slate-100 text-sm focus:ring-2 focus:ring-[#5B8267]/40 dark:focus:ring-emerald-500/40 focus:bg-white dark:focus:bg-slate-800 transition-all placeholder:text-slate-400 outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                  required
                />
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-1 disabled:opacity-50"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                htmlFor="confirmPassword"
              >
                Xác nhận mật khẩu
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={isLoading}
                  placeholder="Nhập lại mật khẩu"
                  className="w-full pl-4 pr-11 py-3 rounded-2xl bg-slate-100/90 dark:bg-slate-800/90 border-0 text-slate-800 dark:text-slate-100 text-sm focus:ring-2 focus:ring-[#5B8267]/40 dark:focus:ring-emerald-500/40 focus:bg-white dark:focus:bg-slate-800 transition-all placeholder:text-slate-400 outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                  required
                />
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-1 disabled:opacity-50"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              aria-busy={isLoading}
              className="w-full mt-2 py-3.5 px-6 rounded-2xl bg-[#5B8267] hover:bg-[#4a6b54] dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-75 disabled:cursor-not-allowed text-white font-medium text-sm transition-all shadow-sm active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Đang đăng ký tài khoản...</span>
                </>
              ) : (
                <span>Đăng ký tài khoản</span>
              )}
            </button>

            <div className="text-center pt-2">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Đã có tài khoản?{" "}
              </span>
              <Link
                href="/login"
                className="text-xs font-semibold text-slate-800 dark:text-slate-200 hover:underline"
              >
                Đăng nhập
              </Link>
            </div>
          </form>
        </div>
      </div>

      {/* Right Column: Split-Screen Preview Mockup */}
      <AuthPreviewPanel />

      {/* Floating Dark/Light Mode Switcher */}
      <ThemeToggle />
    </div>
  );
}
