"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Send, Moon, Sun, ArrowLeft } from "lucide-react";
import { AuthPreviewPanel } from "@/components/auth/auth-preview-panel";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const isDarkMode = document.documentElement.classList.contains("dark");
      setIsDark(isDarkMode);
    }
  }, []);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setIsSubmitted(true);
    alert(`[Xem trước UI] Liên kết đặt lại mật khẩu đã được gửi tới: ${email}`);
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-screen w-full bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Left Column: Password Recovery Experience */}
      <div className="w-full lg:w-1/2 bg-white dark:bg-slate-900 flex flex-col justify-between p-8 sm:p-12 lg:p-16">
        <div className="max-w-[460px] w-full mx-auto my-auto py-6">
          {/* Brand Logo */}
          <div className="mb-12">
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
              Khôi phục mật khẩu
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-normal leading-relaxed">
              Vui lòng nhập địa chỉ email đã đăng ký. Chúng tôi sẽ gửi cho bạn một liên kết để đặt lại mật khẩu.
            </p>
          </div>

          {/* Reset Password Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2"
                htmlFor="email"
              >
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="learner@rakushu.app"
                className="w-full px-4 py-3.5 rounded-2xl bg-slate-100/90 dark:bg-slate-800/90 border-0 text-slate-800 dark:text-slate-100 text-sm focus:ring-2 focus:ring-[#5B8267]/40 focus:bg-white dark:focus:bg-slate-800 transition-all placeholder:text-slate-400 outline-none"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full py-3.5 px-6 rounded-2xl bg-[#5B8267] hover:bg-[#4a6b54] text-white font-medium text-sm transition-all shadow-sm active:scale-[0.99] flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>Gửi liên kết khôi phục</span>
            </button>

            {/* Back to Login Link */}
            <div className="text-center pt-3">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Quay lại đăng nhập</span>
              </Link>
            </div>
          </form>
        </div>

        {/* Bottom Legal Footer */}
        <div className="max-w-[460px] w-full mx-auto pt-6 flex flex-wrap items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 gap-2">
          <span>&copy; 2024 Rakushu</span>
          <div className="flex items-center gap-4">
            <Link href="#" className="hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
              Điều khoản
            </Link>
            <Link href="#" className="hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
              Chính sách bảo mật
            </Link>
            <Link href="#" className="hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
              Hỗ trợ
            </Link>
          </div>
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
        {isDark ? (
          <Sun className="w-5 h-5 text-amber-400" />
        ) : (
          <Moon className="w-5 h-5 text-slate-600" />
        )}
      </button>
    </div>
  );
}
