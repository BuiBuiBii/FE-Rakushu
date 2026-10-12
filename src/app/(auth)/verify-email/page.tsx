"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Mail,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Moon,
  Sun,
  ShieldCheck,
  KeyRound,
  ArrowRight,
  Edit2,
  Check,
} from "lucide-react";
import { AuthPreviewPanel } from "@/components/auth/auth-preview-panel";
import { cn } from "@/lib/utils";
import { authApi } from "@/api";
import { AxiosError } from "axios";

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Email được truyền qua URL query param
  const initialEmail = searchParams.get("email") || "";
  const [email, setEmail] = useState(initialEmail);
  const [isEditingEmail, setIsEditingEmail] = useState(false);
  const [tempEmail, setTempEmail] = useState(initialEmail);

  // 6 ô nhập mã OTP
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Trạng thái xử lý & thông báo
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Đánh dấu đã gửi mã khởi tạo để tránh duplicate trong StrictMode
  const hasSentInitialCode = useRef(false);

  // Dark mode toggle
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const isDarkMode = document.documentElement.classList.contains("dark");
      setIsDark(isDarkMode);
    }
  }, []);

  // Tự động focus vào ô đầu tiên khi trang mở
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  // Tự động gửi mã xác thực ngay lập tức khi vừa vào trang
  useEffect(() => {
    if (!email || !email.includes("@")) return;
    if (hasSentInitialCode.current) return;
    hasSentInitialCode.current = true;

    const sendInitialCode = async () => {
      try {
        await authApi.sendEmailVerificationCode({
          email: email.trim(),
        });
        showToast(`Mã xác thực đã được gửi tới: ${email}`);
        setResendCooldown(60);
        setCanResend(false);
      } catch (err: unknown) {
        console.error("Lỗi khi tự động gửi mã xác thực khởi tạo:", err);
        const axiosError = err as AxiosError<{ message?: string; title?: string; error?: string }>;
        const msg =
          axiosError.response?.data?.message ||
          axiosError.response?.data?.title ||
          axiosError.response?.data?.error ||
          "Không thể gửi mã xác thực. Vui lòng bấm Gửi lại mã.";
        showToast(msg);
        setCanResend(true);
        setResendCooldown(0);
      }
    };

    sendInitialCode();
  }, [email]);

  // Đếm ngược 60s cho nút gửi lại mã
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => {
        setResendCooldown((prev) => prev - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [resendCooldown]);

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

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Xử lý thay đổi từng ô số
  const handleDigitChange = (index: number, value: string) => {
    setErrorMessage(null);

    // Chỉ cho phép nhập chữ số
    const cleanValue = value.replace(/\D/g, "");
    if (!cleanValue && value !== "") return;

    const newDigits = [...digits];

    if (cleanValue.length > 0) {
      // Lấy ký tự cuối cùng vừa gõ
      newDigits[index] = cleanValue.slice(-1);
      setDigits(newDigits);

      // Tự động nhảy sang ô tiếp theo
      if (index < 5) {
        inputRefs.current[index + 1]?.focus();
      } else {
        // Nếu đã đủ 6 số, tự động kích hoạt xác thực
        if (newDigits.every((d) => d !== "")) {
          handleVerifyCode(newDigits.join(""));
        }
      }
    } else {
      newDigits[index] = "";
      setDigits(newDigits);
    }
  };

  // Xử lý phím Backspace, ArrowLeft, ArrowRight
  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (!digits[index] && index > 0) {
        // Nếu ô hiện tại rỗng, lùi về ô trước và xóa
        const newDigits = [...digits];
        newDigits[index - 1] = "";
        setDigits(newDigits);
        inputRefs.current[index - 1]?.focus();
      } else {
        const newDigits = [...digits];
        newDigits[index] = "";
        setDigits(newDigits);
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  // Xử lý Paste (dán mã 6 số từ clipboard)
  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    const pastedData = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);

    if (pastedData.length > 0) {
      const newDigits = [...digits];
      for (let i = 0; i < 6; i++) {
        newDigits[i] = pastedData[i] || "";
      }
      setDigits(newDigits);

      const nextFocusIndex = Math.min(pastedData.length, 5);
      inputRefs.current[nextFocusIndex]?.focus();

      if (pastedData.length === 6) {
        handleVerifyCode(pastedData);
      }
    }
  };

  // Kích hoạt xác thực mã 6 số
  const handleVerifyCode = async (codeToVerify?: string) => {
    const fullCode = codeToVerify || digits.join("");

    if (fullCode.length < 6) {
      setErrorMessage("Vui lòng nhập đủ 6 chữ số mã xác thực.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await authApi.verify({
        email: email.trim(),
        code: fullCode.trim(),
      });

      // Tự động đăng nhập ngầm để cấp JWT Token cho tài khoản vừa xác thực
      if (typeof window !== "undefined") {
        const rawTempAuth = sessionStorage.getItem("rakushu_temp_auth");
        if (rawTempAuth) {
          try {
            const parsed = JSON.parse(rawTempAuth);
            if (parsed.email === email.trim() && parsed.password) {
              await authApi.login({
                email: parsed.email,
                password: parsed.password,
              });
            }
          } catch (loginErr) {
            console.warn("Không thể tự động đăng nhập ngầm:", loginErr);
          } finally {
            // Xóa ngay lập tức khỏi sessionStorage để đảm bảo an toàn tuyệt đối
            sessionStorage.removeItem("rakushu_temp_auth");
          }
        }
      }

      setIsSuccess(true);
      showToast("Xác thực email thành công! Đang chuyển đến trang tạo hồ sơ...");

      // Tự động chuyển hướng sang trang tạo profile sau 1.2s
      const userName = searchParams.get("name") || "";
      setTimeout(() => {
        const nameParam = userName ? `&name=${encodeURIComponent(userName)}` : "";
        router.push(`/create-profile?email=${encodeURIComponent(email)}${nameParam}`);
      }, 1200);
    } catch (err: unknown) {
      const axiosError = err as AxiosError<{ message?: string; title?: string; error?: string }>;
      const msg =
        axiosError.response?.data?.message ||
        axiosError.response?.data?.title ||
        axiosError.response?.data?.error ||
        "Mã xác thực không chính xác hoặc đã hết hạn. Vui lòng thử lại.";
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Gửi lại mã OTP
  const handleResendCode = async () => {
    if (!canResend) return;

    setCanResend(false);
    setDigits(["", "", "", "", "", ""]);
    setErrorMessage(null);
    inputRefs.current[0]?.focus();

    try {
      await authApi.sendEmailVerificationCode({
        email: email.trim(),
      });
      setResendCooldown(60);
      showToast(`Mã xác thực mới đã được gửi tới: ${email}`);
    } catch (err: unknown) {
      setCanResend(true);
      const axiosError = err as AxiosError<{ message?: string; title?: string; error?: string }>;
      const msg =
        axiosError.response?.data?.message ||
        axiosError.response?.data?.title ||
        axiosError.response?.data?.error ||
        "Không thể gửi lại mã xác thực. Vui lòng thử lại sau!";
      showToast(msg);
    }
  };

  // Lưu email mới khi bấm Thay đổi
  const handleSaveEmail = async () => {
    if (!tempEmail || !tempEmail.includes("@")) {
      showToast("Vui lòng nhập định dạng email hợp lệ!");
      return;
    }
    const newEmail = tempEmail.trim();
    setEmail(newEmail);
    setIsEditingEmail(false);
    setResendCooldown(60);
    setCanResend(false);
    setDigits(["", "", "", "", "", ""]);
    inputRefs.current[0]?.focus();

    try {
      await authApi.sendEmailVerificationCode({
        email: newEmail,
      });
      showToast(`Đã gửi mã xác thực mới đến: ${newEmail}`);
    } catch (err: unknown) {
      setCanResend(true);
      const axiosError = err as AxiosError<{ message?: string; title?: string; error?: string }>;
      const msg =
        axiosError.response?.data?.message ||
        axiosError.response?.data?.title ||
        axiosError.response?.data?.error ||
        "Không thể gửi mã xác thực tới email mới.";
      showToast(msg);
    }
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-screen w-full bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Cột trái: Giao diện Nhập mã OTP 6 số */}
      <div className="w-full lg:w-1/2 bg-white dark:bg-slate-900 flex flex-col p-8 sm:p-12 lg:p-16 border-r border-slate-100 dark:border-slate-800/80 justify-center">
        <div className="max-w-[460px] w-full mx-auto py-4">
          {/* Logo Rakushu */}
          <div className="mb-8">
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
                    Shadowing &amp; Japanese
                  </span>
                  <span className="px-1.5 py-0.5 rounded-full bg-[#E8A33D]/15 text-[#E8A33D] font-bold text-[9px]">
                    PRO
                  </span>
                </div>
              </div>
            </Link>
          </div>

          {/* Icon Hộp thư & Xác thực */}
          <div className="text-center sm:text-left space-y-3 mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#5B8267]/15 dark:bg-[#5B8267]/20 border border-[#5B8267]/30 text-[#5B8267] dark:text-emerald-400 shadow-sm mb-2">
              <Mail className="w-7 h-7 stroke-[2]" />
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Xác thực địa chỉ email
            </h1>

            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-normal leading-relaxed">
              Chúng tôi vừa gửi mã xác thực gồm 6 chữ số đến địa chỉ email của bạn. Vui lòng kiểm tra hộp thư đến (hoặc thư mục Spam).
            </p>

            {/* Email Pill Badge & Cho phép đổi email */}
            <div className="pt-1">
              {isEditingEmail ? (
                <div className="flex items-center gap-2 animate-in fade-in duration-200">
                  <input
                    type="email"
                    value={tempEmail}
                    onChange={(e) => setTempEmail(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-xl border-2 border-[#5B8267] bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:outline-none"
                    placeholder="Nhập email mới..."
                  />
                  <button
                    type="button"
                    onClick={handleSaveEmail}
                    className="px-3 py-1.5 rounded-xl bg-[#5B8267] text-white text-xs font-bold hover:bg-[#4a6b54] transition-all flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Lưu</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTempEmail(email);
                      setIsEditingEmail(false);
                    }}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs text-slate-500"
                  >
                    Hủy
                  </button>
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 shadow-2xs">
                  <span className="font-bold">{email}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setTempEmail(email);
                      setIsEditingEmail(true);
                    }}
                    className="p-0.5 text-slate-400 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors cursor-pointer"
                    title="Chỉnh sửa email"
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Khung Nhập Mã OTP 6 Ô (6-Digit Code Input) */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleVerifyCode();
            }}
            className="space-y-6"
          >
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-3 text-center sm:text-left">
                Nhập mã 6 chữ số
              </label>

              {/* 6 Ô Vuông Nhập Số, có dấu phân tách ở giữa (3 - 3) */}
              <div className="flex items-center justify-between gap-2 sm:gap-2.5">
                {digits.map((digit, index) => (
                  <React.Fragment key={index}>
                    <input
                      ref={(el) => {
                        inputRefs.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleDigitChange(index, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(index, e)}
                      onPaste={handlePaste}
                      disabled={isSubmitting || isSuccess}
                      className={cn(
                        "w-12 h-14 sm:w-14 sm:h-16 text-center text-xl sm:text-2xl font-black font-mono rounded-2xl border-2 transition-all outline-none",
                        digit
                          ? "border-[#5B8267] bg-[#5B8267]/5 text-slate-900 dark:text-white ring-2 ring-[#5B8267]/20 shadow-xs"
                          : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 hover:border-slate-300 focus:border-[#5B8267] focus:ring-4 focus:ring-[#5B8267]/20 focus:bg-white dark:focus:bg-slate-800",
                        errorMessage && "border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/50 dark:bg-rose-950/20"
                      )}
                    />

                    {/* Dấu gạch nối giữa chữ số thứ 3 và thứ 4 */}
                    {index === 2 && (
                      <span className="text-slate-300 dark:text-slate-600 font-bold select-none text-lg">
                        —
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>

              {/* Thông báo lỗi nếu mã sai */}
              {errorMessage && (
                <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-500 mt-3 animate-in fade-in duration-200">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Thông báo thành công */}
              {isSuccess && (
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#5B8267] dark:text-emerald-400 mt-3 animate-in fade-in duration-200">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Xác thực thành công! Đang chuyển hướng vào Rakushu...</span>
                </div>
              )}
            </div>

            {/* Nút Xác thực */}
            <button
              type="submit"
              disabled={isSubmitting || isSuccess || digits.some((d) => d === "")}
              className={cn(
                "w-full py-3.5 px-6 rounded-2xl font-bold text-sm transition-all shadow-sm flex items-center justify-center gap-2",
                isSuccess
                  ? "bg-emerald-600 text-white cursor-default"
                  : digits.every((d) => d !== "")
                    ? "bg-[#5B8267] hover:bg-[#4a6b54] text-white active:scale-[0.99] cursor-pointer shadow-md shadow-[#5B8267]/20"
                    : "bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed"
              )}
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Đang kiểm tra mã...</span>
                </>
              ) : isSuccess ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Đã xác thực thành công</span>
                </>
              ) : (
                <>
                  <span>Xác thực tài khoản</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {/* Đếm ngược Gửi lại mã & Trợ giúp */}
            <div className="space-y-4 pt-1 text-center">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                <span>Chưa nhận được mã xác thực? </span>
                {canResend ? (
                  <button
                    type="button"
                    onClick={handleResendCode}
                    className="font-bold text-[#5B8267] dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    Gửi lại mã ngay
                  </button>
                ) : (
                  <span className="font-semibold text-slate-400 dark:text-slate-500">
                    Gửi lại sau{" "}
                    <span className="font-mono text-[#5B8267] font-bold">
                      {resendCooldown < 10 ? `0${resendCooldown}` : resendCooldown}s
                    </span>
                  </span>
                )}
              </div>

              {/* Gợi ý chế độ xem trước */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed text-left flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#5B8267] shrink-0 mt-0.5" />
                <span>
                  <strong>Gợi ý thử nghiệm:</strong> Bạn có thể gõ bất kỳ 6 chữ số nào (ví dụ <code className="font-mono font-bold text-[#5B8267]">123456</code>) hoặc dán mã trực tiếp từ clipboard để hoàn tất xác thực ngay lập tức.
                </span>
              </div>

              {/* Liên kết điều hướng phụ */}
              <div className="pt-2 flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1 hover:text-[#5B8267] transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Đăng ký tài khoản khác</span>
                </Link>

                <Link
                  href="/login"
                  className="hover:text-[#5B8267] transition-colors"
                >
                  <span>Đăng nhập ngay</span>
                </Link>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Cột phải: Split-Screen Preview Mockup (Thừa hưởng giao diện chuẩn của Auth) */}
      <AuthPreviewPanel />

      {/* Nút chuyển đổi Dark/Light Mode nổi góc dưới */}
      <button
        type="button"
        aria-label="Chuyển đổi giao diện sáng tối"
        onClick={toggleDarkMode}
        className="fixed bottom-6 right-6 p-3 bg-white dark:bg-slate-800 rounded-full shadow-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:scale-105 active:scale-95 transition-all z-50 flex items-center justify-center cursor-pointer"
      >
        {isDark ? (
          <Sun className="w-5 h-5 text-amber-400" />
        ) : (
          <Moon className="w-5 h-5 text-slate-600" />
        )}
      </button>

      {/* Toast thông báo nổi */}
      {toastMessage && (
        <div className="fixed bottom-6 left-6 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl border border-slate-700 animate-in fade-in slide-in-from-bottom-2 duration-200 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full flex items-center justify-center bg-white dark:bg-slate-950 text-xs text-slate-400">
          Đang tải trang xác thực email...
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
