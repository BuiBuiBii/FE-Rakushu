"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, AlertCircle, Loader2, ArrowRight } from "lucide-react";
import { AuthPreviewPanel } from "@/components/auth/auth-preview-panel";
import { authApi, profileApi, getAccessToken, clearAuthTokens } from "@/api";
import { LearnerProfileResponse } from "@/types/profile";
import { getApiErrorMessage, isEmailNotVerifiedError } from "@/lib/api-error";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { setStoredUserRole } from "@/lib/role-auth";

/**
 * Trích xuất an toàn payload từ JWT token
 */
function decodeJwtPayload(token: string): Record<string, any> | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

/**
 * Xác định trang đích dựa trên vai trò (Role) của người dùng:
 * - Admin -> /admin
 * - Curator -> /curator/videos
 * - Learner / Khác -> /video_library
 */
async function determineRedirectUrl(loginResponse?: any): Promise<string> {
  const token = getAccessToken();

  // 1. Kiểm tra role từ loginResponse (nếu có user object)
  const user = loginResponse?.user || loginResponse?.data?.user || loginResponse?.data;
  let role =
    user?.role?.code ||
    user?.role?.name ||
    (typeof user?.role === "string" ? user.role : "") ||
    loginResponse?.role ||
    "";

  // 2. Nếu chưa tìm thấy role trong response, giải mã claims từ token JWT
  if (!role && token) {
    const payload = decodeJwtPayload(token);
    if (payload) {
      role =
        payload.role ||
        payload.Role ||
        payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] ||
        (Array.isArray(payload.roles) ? payload.roles[0] : "") ||
        "";
    }
  }

  // 3. Nếu vẫn chưa có, gọi profileApi.getProfile() để lấy profile chính xác từ máy chủ
  if (!role && token) {
    try {
      const profile = await profileApi.getProfile<LearnerProfileResponse>();
      role = profile?.role?.code || profile?.role?.name || (profile as any)?.role || "";
    } catch {
      // Bỏ qua lỗi fallback
    }
  }

  const normalized = String(role).toLowerCase();
  if (normalized.includes("admin")) {
    setStoredUserRole("admin");
    return "/admin";
  }
  if (normalized.includes("curator")) {
    setStoredUserRole("curator");
    return "/curator/videos";
  }
  setStoredUserRole("learner");
  return "/video_library";
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isEmailNotVerified, setIsEmailNotVerified] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      // Đọc query param email nếu có (ví dụ chuyển từ trang đăng ký qua)
      const params = new URLSearchParams(window.location.search);
      const emailParam = params.get("email");
      if (emailParam) {
        setEmail(emailParam);
      }

      // Nếu người dùng đã đăng nhập trước đó -> kiểm tra hạn token trước khi điều hướng
      const token = getAccessToken();
      if (token) {
        const payload = decodeJwtPayload(token);
        const isExpired = payload?.exp ? Date.now() >= payload.exp * 1000 : false;
        if (isExpired) {
          clearAuthTokens();
        } else {
          determineRedirectUrl().then((targetUrl) => {
            router.replace(targetUrl);
          });
        }
      }
    }
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setErrorMessage(null);
    setIsEmailNotVerified(false);

    if (!email.trim()) {
      setErrorMessage("Vui lòng nhập địa chỉ email của bạn!");
      return;
    }

    if (!password) {
      setErrorMessage("Vui lòng nhập mật khẩu!");
      return;
    }

    setIsLoading(true);

    try {
      const loginRes = await authApi.login({
        email: email.trim(),
        password,
      });

      // Đăng nhập thành công -> giữ trạng thái loading trong lúc điều hướng sang phân hệ tương ứng
      const targetUrl = await determineRedirectUrl(loginRes);
      router.push(targetUrl);
    } catch (err: unknown) {
      const msg = getApiErrorMessage(
        err,
        "Email hoặc mật khẩu không chính xác. Vui lòng thử lại!"
      );
      if (isEmailNotVerifiedError(msg)) {
        setIsEmailNotVerified(true);
        setErrorMessage(msg);
      } else {
        setIsEmailNotVerified(false);
        setErrorMessage(msg);
      }
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-screen w-full bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Left Column: Login Experience */}
      <div className="w-full lg:w-1/2 bg-white dark:bg-slate-900 flex flex-col p-8 sm:p-12 lg:p-16 border-r border-slate-100 dark:border-slate-800/80 justify-center">
        <div className="max-w-[460px] w-full mx-auto py-6">
          {/* Brand Logo */}
          <div className="mb-10">
            <Logo href="/" size="lg" />
          </div>

          {/* Title & Subtitle */}
          <div className="mb-8">
            <h1 className="text-[28px] font-bold text-slate-900 dark:text-white tracking-tight mb-2">
              Chào mừng đến với Rakushu
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-normal">
              Đăng nhập bằng tài khoản của bạn
            </p>
          </div>

          {/* Account Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {isEmailNotVerified ? (
              <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-200 text-xs font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in duration-200">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>{errorMessage || "Tài khoản của bạn chưa được xác thực email."}</span>
                </div>
                <Link
                  href={`/verify-email?email=${encodeURIComponent(email.trim())}`}
                  className="px-3 py-1.5 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white text-xs font-bold transition-all text-center shrink-0 shadow-xs cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <span>Xác thực ngay</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              errorMessage && (
                <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in duration-200">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                  <span>{errorMessage}</span>
                </div>
              )
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                placeholder="Email"
                className="w-full px-4 py-3.5 rounded-2xl bg-slate-100/90 dark:bg-slate-800/90 border-0 text-slate-800 dark:text-slate-100 text-sm focus:ring-2 focus:ring-[#5B8267]/40 dark:focus:ring-emerald-500/40 focus:bg-white dark:focus:bg-slate-800 transition-all placeholder:text-slate-400 outline-none disabled:opacity-60 disabled:cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2" htmlFor="password">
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
                  className="w-full pl-4 pr-11 py-3.5 rounded-2xl bg-slate-100/90 dark:bg-slate-800/90 border-0 text-slate-800 dark:text-slate-100 text-sm focus:ring-2 focus:ring-[#5B8267]/40 dark:focus:ring-emerald-500/40 focus:bg-white dark:focus:bg-slate-800 transition-all placeholder:text-slate-400 outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                />
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-1 disabled:opacity-50"
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Link Row: Forgot & Register */}
            <div className="flex items-center justify-between pt-1 pb-1">
              <Link
                href={
                  email.trim()
                    ? `/forgot-password?email=${encodeURIComponent(email.trim())}`
                    : "/forgot-password"
                }
                className="text-xs font-semibold text-[#2E90D9] hover:underline"
              >
                Quên mật khẩu?
              </Link>
              <Link href="/register" className="text-xs font-semibold text-[#5B8267] dark:text-emerald-400 hover:underline">
                Đăng ký
              </Link>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              aria-busy={isLoading}
              className="w-full mt-2 py-3.5 px-6 rounded-2xl bg-[#5B8267] hover:bg-[#4a6b54] dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-75 disabled:cursor-not-allowed text-white font-medium text-sm transition-all shadow-sm active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Đang đăng nhập...</span>
                </>
              ) : (
                <span>Đăng nhập</span>
              )}
            </button>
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
