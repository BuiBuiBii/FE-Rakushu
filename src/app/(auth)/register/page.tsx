"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Eye, EyeOff, Moon, Sun, Sparkles, BookOpen, Volume2, CheckCircle2 } from "lucide-react";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
    alert(`[Xem trước UI] Đăng ký tài khoản: ${name} (${email})`);
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-screen w-full bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Left Column: Register Experience */}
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
              Tạo tài khoản mới
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-normal">
              Bắt đầu hành trình thụ đắc tiếng Nhật chủ động
            </p>
          </div>

          {/* Social Buttons Group */}
          <div className="space-y-3 mb-8">
            <button
              type="button"
              onClick={() => alert("[Xem trước UI] Đăng ký bằng Google")}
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
              <span>Đăng ký nhanh bằng Google</span>
            </button>
          </div>

          <div className="mb-6">
            <p className="text-xs text-slate-500 dark:text-slate-400 font-normal">
              Hoặc đăng ký bằng email
            </p>
          </div>

          {/* Account Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2" htmlFor="name">
                Họ và tên
              </label>
              <input
                id="name"
                name="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nguyễn Văn A"
                className="w-full px-4 py-3.5 rounded-2xl bg-slate-100/90 dark:bg-slate-800/90 border-0 text-slate-800 dark:text-slate-100 text-sm focus:ring-2 focus:ring-[#1DBBB4]/30 focus:bg-white dark:focus:bg-slate-800 transition-all placeholder:text-slate-400 outline-none"
              />
            </div>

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
                placeholder="Email của bạn"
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
                  placeholder="Tối thiểu 8 ký tự"
                  className="w-full pl-4 pr-11 py-3.5 rounded-2xl bg-slate-100/90 dark:bg-slate-800/90 border-0 text-slate-800 dark:text-slate-100 text-sm focus:ring-2 focus:ring-[#1DBBB4]/30 focus:bg-white dark:focus:bg-slate-800 transition-all placeholder:text-slate-400 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end pt-1 pb-1">
              <span className="text-xs text-slate-500 mr-1.5">Đã có tài khoản?</span>
              <Link href="/login" className="text-xs font-semibold text-[#5B8267] hover:underline">
                Đăng nhập
              </Link>
            </div>

            <button
              type="submit"
              className="w-full mt-2 py-3.5 px-6 rounded-2xl bg-[#5B8267] hover:bg-[#4a6b54] text-white font-medium text-sm transition-all shadow-sm active:scale-[0.99] flex items-center justify-center gap-2"
            >
              <span>Đăng ký tài khoản</span>
            </button>
          </form>
        </div>
      </div>

      {/* Right Column: Product Showcase */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-slate-50 to-slate-100/70 dark:from-slate-950 dark:to-slate-900 flex-col items-center justify-center p-12 relative overflow-hidden">
        <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-[#5B8267]/10 dark:bg-[#5B8267]/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 left-1/4 w-80 h-80 bg-[#E8A33D]/10 dark:bg-[#E8A33D]/15 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-md w-full relative z-10 space-y-8 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-slate-800 shadow-sm border border-slate-200/60 dark:border-slate-700/60 text-xs font-medium text-slate-700 dark:text-slate-300">
            <Sparkles className="w-3.5 h-3.5 text-[#E8A33D]" />
            <span>Nền tảng Thụ đắc Tiếng Nhật Thế hệ Mới</span>
          </div>

          <div className="space-y-3">
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
              Biến từng thước phim thành bài học chủ động
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Tương tác trực tiếp trên từng từ của phụ đề, ngắt cụm Bunsetsu thông minh, trợ lý AI giải thích sắc thái văn hóa và hệ thống ôn tập ngắt quãng SM-2.
            </p>
          </div>

          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md p-5 rounded-2xl border border-slate-200/70 dark:border-slate-800 shadow-xl shadow-slate-200/50 dark:shadow-none space-y-3.5 text-left">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center flex-shrink-0 mt-0.5">
                <Volume2 className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Luyện Shadowing & Tự động ngắt câu
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Phím tắt lặp câu, tua nhanh và chế độ dừng sau mỗi phân đoạn hội thoại.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#2E90D9]/15 text-[#2E90D9] flex items-center justify-center flex-shrink-0 mt-0.5">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Tra từ tức thì kèm Furigana
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Chỉ cần click vào bất kỳ từ Kanji nào để tra nghĩa, từ gốc và nghe phát âm.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#E8A33D]/15 text-[#E8A33D] flex items-center justify-center flex-shrink-0 mt-0.5">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Tạo Flashcard kèm Video Frame
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Lưu từ vựng trực tiếp vào bộ thẻ SRS kèm ngữ cảnh hình ảnh và đoạn audio 3s.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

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
