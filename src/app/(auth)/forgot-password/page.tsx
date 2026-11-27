"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Send,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Loader2,
  KeyRound,
  Eye,
  EyeOff,
  RefreshCw,
  Mail,
  ArrowRight,
} from "lucide-react";
import { AuthPreviewPanel } from "@/components/auth/auth-preview-panel";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { authApi } from "@/api";
import { getApiErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/utils";

type ForgotStep = "request" | "reset" | "success";

function ForgotPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") || "";

  const [step, setStep] = useState<ForgotStep>("request");
  const [email, setEmail] = useState(initialEmail);

  // 6 ô nhập mã khôi phục
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Mật khẩu mới
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Trạng thái gọi API & phản hồi
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Đồng bộ email nếu user điều hướng từ /login kèm query ?email=
  useEffect(() => {
    if (initialEmail && !email) {
      setEmail(initialEmail);
    }
  }, [initialEmail]);

  // Đếm ngược gửi lại mã
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const focusFirstDigit = () => {
    setTimeout(() => {
      inputRefs.current[0]?.focus();
    }, 50);
  };

  // Bước 1: Gửi mã xác thực 6 chữ số tới email
  const handleSendResetCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSendingCode) return;

    const cleanEmail = email.trim();
    setErrorMessage(null);
    setInfoMessage(null);

    if (!cleanEmail || !cleanEmail.includes("@")) {
      setErrorMessage("Vui lòng nhập địa chỉ email hợp lệ!");
      return;
    }

    setIsSendingCode(true);
    try {
      await authApi.sendPasswordResetCode({ email: cleanEmail });
      setDigits(["", "", "", "", "", ""]);
      setResendCooldown(60);
      setInfoMessage(
        `Mã khôi phục 6 chữ số (hiệu lực 15 phút) đã được gửi tới ${cleanEmail}.`
      );
      setStep("reset");
      focusFirstDigit();
    } catch (err: unknown) {
      const msg = getApiErrorMessage(
        err,
        "Không thể gửi mã khôi phục. Vui lòng kiểm tra lại email hoặc thử lại sau!"
      );
      setErrorMessage(msg);
    } finally {
      setIsSendingCode(false);
    }
  };

  // Nhập từng chữ số của mã 6 số
  const handleDigitChange = (index: number, value: string) => {
    setErrorMessage(null);
    const cleanValue = value.replace(/\D/g, "");
    if (!cleanValue && value !== "") return;

    const nextDigits = [...digits];
    if (cleanValue.length > 0) {
      nextDigits[index] = cleanValue.slice(-1);
      setDigits(nextDigits);
      if (index < 5) {
        inputRefs.current[index + 1]?.focus();
      }
    } else {
      nextDigits[index] = "";
      setDigits(nextDigits);
    }
  };

  const handleDigitKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace") {
      if (!digits[index] && index > 0) {
        const nextDigits = [...digits];
        nextDigits[index - 1] = "";
        setDigits(nextDigits);
        inputRefs.current[index - 1]?.focus();
      } else {
        const nextDigits = [...digits];
        nextDigits[index] = "";
        setDigits(nextDigits);
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleDigitPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;

    const nextDigits = ["", "", "", "", "", ""];
    for (let i = 0; i < 6; i++) {
      nextDigits[i] = pasted[i] || "";
    }
    setDigits(nextDigits);
    inputRefs.current[Math.min(pasted.length, 5)]?.focus();
  };

  // Bước 2: Đặt lại mật khẩu mới bằng mã 6 số
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isResetting) return;

    const cleanEmail = email.trim();
    const fullCode = digits.join("").trim();
    setErrorMessage(null);

    if (fullCode.length < 6) {
      setErrorMessage("Vui lòng nhập đủ 6 chữ số mã khôi phục.");
      return;
    }

    if (!newPassword) {
      setErrorMessage("Vui lòng nhập mật khẩu mới!");
      return;
    }

    if (newPassword.length < 6) {
      setErrorMessage("Mật khẩu mới phải có tối thiểu 6 ký tự!");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage("Mật khẩu xác nhận không khớp!");
      return;
    }

    setIsResetting(true);
    try {
      await authApi.resetPassword({
        code: fullCode,
        email: cleanEmail,
        newPassword,
      });
      setStep("success");
    } catch (err: unknown) {
      const msg = getApiErrorMessage(
        err,
        "Mã khôi phục không hợp lệ hoặc đã hết hạn. Vui lòng kiểm tra lại!"
      );
      setErrorMessage(msg);
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-screen w-full bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Left Column: Password Recovery Experience */}
      <div className="w-full lg:w-1/2 bg-white dark:bg-slate-900 flex flex-col justify-between p-8 sm:p-12 lg:p-16 border-r border-slate-100 dark:border-slate-800/80">
        <div className="max-w-[460px] w-full mx-auto my-auto py-6">
          {/* Brand Logo */}
          <div className="mb-10">
            <Logo href="/" size="lg" />
          </div>

          {step === "request" && (
            <>
              <div className="mb-8">
                <h1 className="text-[28px] font-bold text-slate-900 dark:text-white tracking-tight mb-2">
                  Khôi phục mật khẩu
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 font-normal leading-relaxed">
                  Nhập địa chỉ email đã đăng ký. Chúng tôi sẽ gửi mã xác thực 6 chữ số (hiệu lực 15 phút) để bạn đặt lại mật khẩu.
                </p>
              </div>

              <form onSubmit={handleSendResetCode} className="space-y-5">
                {errorMessage && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in duration-200">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                    <span>{errorMessage}</span>
                  </div>
                )}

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
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setErrorMessage(null);
                    }}
                    disabled={isSendingCode}
                    placeholder="learner@rakushu.app"
                    className="w-full px-4 py-3.5 rounded-2xl bg-slate-100/90 dark:bg-slate-800/90 border-0 text-slate-800 dark:text-slate-100 text-sm focus:ring-2 focus:ring-[#5B8267]/40 dark:focus:ring-emerald-500/40 focus:bg-white dark:focus:bg-slate-800 transition-all placeholder:text-slate-400 outline-none disabled:opacity-60"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSendingCode}
                  className="w-full py-3.5 px-6 rounded-2xl bg-[#5B8267] hover:bg-[#4a6b54] dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-75 disabled:cursor-not-allowed text-white font-medium text-sm transition-all shadow-sm active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSendingCode ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang gửi mã...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Gửi mã khôi phục</span>
                    </>
                  )}
                </button>

                <div className="flex items-center justify-between pt-2 text-xs">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Quay lại đăng nhập</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      if (!email.trim() || !email.includes("@")) {
                        setErrorMessage("Vui lòng nhập email trước khi nhập mã!");
                        return;
                      }
                      setErrorMessage(null);
                      setInfoMessage(null);
                      setStep("reset");
                      focusFirstDigit();
                    }}
                    className="font-semibold text-[#5B8267] dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    Đã có mã khôi phục?
                  </button>
                </div>
              </form>
            </>
          )}

          {step === "reset" && (
            <>
              <div className="mb-6">
                <h1 className="text-[26px] font-bold text-slate-900 dark:text-white tracking-tight mb-2">
                  Nhập mã khôi phục
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  Nhập đoạn mã gồm 6 chữ số đã được gửi về email của bạn và thiết lập mật khẩu mới.
                </p>

                {/* Email hiển thị gọn + nút đổi email */}
                <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <Mail className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400 shrink-0" />
                  <span className="truncate max-w-[230px]">{email}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setStep("request");
                      setErrorMessage(null);
                      setInfoMessage(null);
                    }}
                    className="text-[11px] font-bold text-[#2E90D9] hover:underline ml-1 cursor-pointer"
                  >
                    Đổi email
                  </button>
                </div>
              </div>

              <form onSubmit={handleResetPassword} className="space-y-4">
                {infoMessage && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-start gap-2.5 animate-in fade-in duration-200">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                    <span>{infoMessage}</span>
                  </div>
                )}

                {errorMessage && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in duration-200">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* 6 ô nhập mã xác thực */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Mã xác thực (6 chữ số)
                    </label>
                    {resendCooldown > 0 ? (
                      <span className="text-[11px] text-slate-400 font-medium">
                        Gửi lại sau {resendCooldown}s
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSendResetCode()}
                        disabled={isSendingCode}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B8267] dark:text-emerald-400 hover:underline cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw
                          className={cn("w-3 h-3", isSendingCode && "animate-spin")}
                        />
                        <span>Gửi lại mã</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
                    {digits.map((digit, index) => (
                      <input
                        key={index}
                        ref={(el) => {
                          inputRefs.current[index] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleDigitChange(index, e.target.value)}
                        onKeyDown={(e) => handleDigitKeyDown(index, e)}
                        onPaste={handleDigitPaste}
                        disabled={isResetting}
                        aria-label={`Chữ số thứ ${index + 1}`}
                        className={cn(
                          "w-full h-12 sm:h-14 text-center text-lg sm:text-xl font-black font-mono rounded-2xl border-2 transition-all outline-none",
                          digit
                            ? "border-[#5B8267] bg-emerald-50/40 dark:bg-emerald-950/30 text-slate-900 dark:text-white"
                            : "border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100",
                          "focus:border-[#5B8267] focus:ring-2 focus:ring-[#5B8267]/25 dark:focus:ring-emerald-500/30 disabled:opacity-60"
                        )}
                      />
                    ))}
                  </div>
                </div>

                {/* Mật khẩu mới */}
                <div>
                  <label
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    htmlFor="newPassword"
                  >
                    Mật khẩu mới
                  </label>
                  <div className="relative">
                    <input
                      id="newPassword"
                      name="newPassword"
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        setErrorMessage(null);
                      }}
                      disabled={isResetting}
                      placeholder="Tối thiểu 6 ký tự..."
                      className="w-full pl-4 pr-11 py-3 rounded-2xl bg-slate-100/90 dark:bg-slate-800/90 border-0 text-slate-800 dark:text-slate-100 text-sm focus:ring-2 focus:ring-[#5B8267]/40 dark:focus:ring-emerald-500/40 focus:bg-white dark:focus:bg-slate-800 transition-all placeholder:text-slate-400 outline-none disabled:opacity-60"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 cursor-pointer"
                      aria-label={showNewPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    >
                      {showNewPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Xác nhận mật khẩu mới */}
                <div>
                  <label
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    htmlFor="confirmPassword"
                  >
                    Xác nhận mật khẩu mới
                  </label>
                  <div className="relative">
                    <input
                      id="confirmPassword"
                      name="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        setErrorMessage(null);
                      }}
                      disabled={isResetting}
                      placeholder="Nhập lại mật khẩu mới..."
                      className="w-full pl-4 pr-11 py-3 rounded-2xl bg-slate-100/90 dark:bg-slate-800/90 border-0 text-slate-800 dark:text-slate-100 text-sm focus:ring-2 focus:ring-[#5B8267]/40 dark:focus:ring-emerald-500/40 focus:bg-white dark:focus:bg-slate-800 transition-all placeholder:text-slate-400 outline-none disabled:opacity-60"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 cursor-pointer"
                      aria-label={showConfirmPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  {confirmPassword && newPassword !== confirmPassword && (
                    <span className="text-[11px] text-rose-500 font-semibold mt-1 block">
                      Mật khẩu xác nhận chưa khớp
                    </span>
                  )}
                  {confirmPassword && newPassword && newPassword === confirmPassword && (
                    <span className="text-[11px] text-[#5B8267] dark:text-emerald-400 font-semibold mt-1 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Mật khẩu khớp
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isResetting}
                  className="w-full mt-2 py-3.5 px-6 rounded-2xl bg-[#5B8267] hover:bg-[#4a6b54] dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-75 disabled:cursor-not-allowed text-white font-medium text-sm transition-all shadow-sm active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isResetting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang đặt lại mật khẩu...</span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="w-4 h-4" />
                      <span>Đặt lại mật khẩu</span>
                    </>
                  )}
                </button>

                <div className="text-center pt-2">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Quay lại đăng nhập</span>
                  </Link>
                </div>
              </form>
            </>
          )}

          {step === "success" && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center shadow-xs">
                <CheckCircle2 className="w-7 h-7" />
              </div>

              <div className="space-y-2">
                <h1 className="text-[26px] font-bold text-slate-900 dark:text-white tracking-tight">
                  Đặt lại mật khẩu thành công!
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  Mật khẩu mới cho tài khoản <span className="font-semibold text-slate-700 dark:text-slate-200">{email}</span> đã được cập nhật. Bạn có thể đăng nhập lại ngay bây giờ.
                </p>
              </div>

              <button
                type="button"
                onClick={() => router.push("/login")}
                className="w-full py-3.5 px-6 rounded-2xl bg-[#5B8267] hover:bg-[#4a6b54] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-medium text-sm transition-all shadow-sm active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Đăng nhập ngay</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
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
      <ThemeToggle />
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full flex items-center justify-center bg-white dark:bg-slate-950">
          <Loader2 className="w-6 h-6 animate-spin text-[#5B8267]" />
        </div>
      }
    >
      <ForgotPasswordContent />
    </Suspense>
  );
}
