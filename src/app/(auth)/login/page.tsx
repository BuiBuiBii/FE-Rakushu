"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Moon, Sun, AlertCircle } from "lucide-react";
import { AuthPreviewPanel } from "@/components/auth/auth-preview-panel";
import { authApi, profileApi, getAccessToken } from "@/api";
import { LearnerProfileResponse } from "@/types/profile";
import { AxiosError } from "axios";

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
    return "/admin";
  }
  if (normalized.includes("curator")) {
    return "/curator/videos";
  }
  return "/video_library";
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    // Check initial dark mode state
    if (typeof window !== "undefined") {
      const isDarkMode = document.documentElement.classList.contains("dark");
      setIsDark(isDarkMode);

      // Nếu người dùng đã đăng nhập trước đó -> điều hướng đến đúng phân hệ theo vai trò
      const token = getAccessToken();
      if (token) {
        determineRedirectUrl().then((targetUrl) => {
          router.replace(targetUrl);
        });
      }
    }
  }, [router]);

  const toggleDarkMode = () => {
    if (typeof window !== "undefined") {
      const root = document.documentElement;
      if (root.classList.contains("dark")) {
        root.classList.remove("dark");
        root.classList.add("light");
        setIsDark(false);
      } else {
        root.classList.remove("light");
        root.classList.add("dark");
        setIsDark(true);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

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

      // Đăng nhập thành công -> chuyển sang phân hệ tương ứng với vai trò của tài khoản
      const targetUrl = await determineRedirectUrl(loginRes);
      router.push(targetUrl);
    } catch (err: unknown) {
      const axiosError = err as AxiosError<{ message?: string; title?: string; error?: string }>;
      const msg =
        axiosError.response?.data?.message ||
        axiosError.response?.data?.title ||
        axiosError.response?.data?.error ||
        "Email hoặc mật khẩu không chính xác. Vui lòng thử lại!";
      setErrorMessage(msg);
    } finally {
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
            <Link href="/" className="inline-flex items-center gap-2.5 group">
              <div className="w-10 h-10 rounded-2xl bg-[#5B8267] flex items-center justify-center text-white text-xl font-bold shadow-sm ring-4 ring-[#E8A33D]/20 transition-transform group-hover:scale-105">
                <span className="font-bold tracking-tight text-lg">e楽</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[#5B8267] font-extrabold text-2xl tracking-tight leading-tight">
                  Rakushu
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-slate-400 font-medium tracking-wide uppercase">
                    Shadowing & Japanese
                  </span>
                  <span className="px-1.5 py-0.5 rounded-full bg-[#E8A33D]/15 text-[#E8A33D] font-bold text-[9px]">
                    PRO
                  </span>
                </div>
              </div>
            </Link>
          </div>

          {/* Title & Subtitle */}
          <div className="mb-8">
            <h1 className="text-[28px] font-bold text-slate-900 dark:text-white tracking-tight mb-2">
              Chào mừng đến với Rakushu
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-normal">
              Vui lòng chọn phương thức đăng nhập
            </p>
          </div>

          {/* Social Buttons Group */}
          <div className="space-y-3 mb-8">
            {/* Google Button */}
            <button
              type="button"
              onClick={() => alert("[Xem trước UI] Đăng nhập bằng Google")}
              className="w-full py-3.5 px-5 rounded-2xl bg-[#2E90D9] hover:bg-[#257bbb] text-white font-medium text-sm transition-all flex items-center justify-center gap-3 shadow-sm hover:shadow active:scale-[0.99]"
            >
              <svg className="w-5 h-5 bg-white rounded-full p-0.5 flex-shrink-0" viewBox="0 0 24 24">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              <span>Đăng nhập bằng Google</span>
            </button>
          </div>

          {/* Divider Note */}
          <div className="mb-6">
            <p className="text-xs text-slate-500 dark:text-slate-400 font-normal">
              Đăng nhập bằng tài khoản của bạn
            </p>
          </div>

          {/* Account Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMessage && (
              <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in duration-200">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{errorMessage}</span>
              </div>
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
                placeholder="Email"
                className="w-full px-4 py-3.5 rounded-2xl bg-slate-100/90 dark:bg-slate-800/90 border-0 text-slate-800 dark:text-slate-100 text-sm focus:ring-2 focus:ring-[#1DBBB4]/30 focus:bg-white dark:focus:bg-slate-800 transition-all placeholder:text-slate-400 outline-none"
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
                  placeholder="Mật khẩu"
                  className="w-full pl-4 pr-11 py-3.5 rounded-2xl bg-slate-100/90 dark:bg-slate-800/90 border-0 text-slate-800 dark:text-slate-100 text-sm focus:ring-2 focus:ring-[#1DBBB4]/30 focus:bg-white dark:focus:bg-slate-800 transition-all placeholder:text-slate-400 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-1"
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Link Row: Forgot & Register */}
            <div className="flex items-center justify-between pt-1 pb-1">
              <Link href="/forgot-password" className="text-xs font-semibold text-[#2E90D9] hover:underline">
                Quên mật khẩu?
              </Link>
              <Link href="/register" className="text-xs font-semibold text-[#5B8267] hover:underline">
                Đăng ký
              </Link>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-3.5 px-6 rounded-2xl bg-[#5B8267] hover:bg-[#4a6b54] disabled:opacity-60 disabled:cursor-not-allowed text-white font-medium text-sm transition-all shadow-sm active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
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
      <button
        type="button"
        aria-label="Chuyển đổi giao diện sáng tối"
        onClick={toggleDarkMode}
        className="fixed bottom-6 right-6 p-3 bg-white dark:bg-slate-800 rounded-full shadow-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:scale-105 active:scale-95 transition-all z-50 flex items-center justify-center"
      >
        {isDark ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-slate-600" />}
      </button>
    </div>
  );
}
